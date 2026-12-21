import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { QuantumFleetEngine, gridToWorld } from './engine';
import { ModelFactory, createModelFactory } from './models';
import { ProceduralTextureSet, createProceduralTextures } from './textures';
import {
  CameraPreset,
  ENEMY_BOARD_Z,
  GRID_SIZE,
  GameSettings,
  LEVEL_HEIGHT,
  PLAYER_BOARD_Z,
  SectorConfig,
  SectorId,
  TILE_SIZE,
  TILE_STEP,
  VisualEffectEvent,
  getSectorConfig,
} from './types';

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|software/i.test(name);
  } catch {
    return true;
  }
}

interface ActiveParticle {
  alive: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

interface ActiveBeam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  coronaMesh: THREE.Mesh;
  coronaMat: THREE.MeshBasicMaterial;
  from: THREE.Vector3;
  to: THREE.Vector3;
  arc: number;
  color: number;
  splash: boolean;
  crit: boolean;
  t: number;
  duration: number;
}

interface ActiveShockwave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxRadius: number;
  oriented?: boolean;
}

interface ActiveDebris {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface ActiveFireball {
  outerMesh: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  innerMesh: THREE.Mesh;
  innerMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface FlashLightSlot {
  light: THREE.PointLight;
  life: number;
  maxLife: number;
  peakIntensity: number;
}

const CAMERA_PRESETS: Record<Exclude<CameraPreset, 'auto'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0, 21.8, 21.6], target: [0, 0.35, 1.8] },
  trench: { pos: [15.5, 12.2, 16.5], target: [0, 0.65, 2.0] },
  top: { pos: [0, 29.5, 5.2], target: [0, 0, 1.2] },
  tactical: { pos: [-14.2, 16.4, 18.2], target: [0, 0.4, 1.5] },
  cinematic: { pos: [13.2, 16.8, 20.6], target: [0, 0.5, 1.4] },
};

const MAX_PARTICLES = 900;
const BOARD_SPAN = GRID_SIZE * TILE_STEP;

export class QuantumSceneController {
  private container: HTMLElement;
  private engine: QuantumFleetEngine;
  private settings: GameSettings;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private textures: ProceduralTextureSet;
  private models: ModelFactory;

  // Dynamic Sector Environment rigs
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private glowLightA!: THREE.PointLight;
  private glowLightB!: THREE.PointLight;
  private subGrid: THREE.GridHelper | null = null;
  private nebulaMeshA!: THREE.Mesh;
  private nebulaMeshB!: THREE.Mesh;
  private nebulaTex: THREE.CanvasTexture | null = null;
  private landmarkGroup = new THREE.Group();
  private activeSectorId: SectorId | null = null;

  private playerTileMeshes: THREE.Mesh[][] = [];
  private playerTileMats: THREE.MeshStandardMaterial[][] = [];
  private playerCurrentHeights: number[][] = [];

  private enemyTileMeshes: THREE.Mesh[][] = [];
  private enemyTileMats: THREE.MeshStandardMaterial[][] = [];
  private enemyHitMarkers: THREE.Mesh[][] = [];

  private hitPlanePlayer: THREE.Mesh;
  private hitPlaneEnemy: THREE.Mesh;

  private shipGroups = new Map<string, THREE.Group>();
  private creepGroups = new Map<string, THREE.Group>();
  private obstacleGroups = new Map<string, THREE.Group>();
  private warningLinesGroup = new THREE.Group();
  private carrierLinksGroup = new THREE.Group();

  private ghostGroup = new THREE.Group();
  private ghostBlocks: THREE.Mesh[] = [];
  private hoverReticle: THREE.Mesh;
  private blastReticle: THREE.Mesh;
  private rangePreviewRing: THREE.Mesh;
  private selectedRing: THREE.Mesh;
  private legalMovePool: THREE.Mesh[] = [];
  private threatBracketPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private laneBeaconMats: THREE.MeshStandardMaterial[] = [];
  private reactorCoreMesh: THREE.Mesh | null = null;
  private riftCurtain: THREE.Mesh;
  private starField: THREE.Points;

  // Ultra VFX pools
  private particles: ActiveParticle[] = [];
  private particlePositions: Float32Array;
  private particleColors: Float32Array;
  private particleGeo: THREE.BufferGeometry;
  private particlePoints: THREE.Points;
  private beams: ActiveBeam[] = [];
  private projectiles: ActiveProjectile[] = [];
  private shockwaves: ActiveShockwave[] = [];
  private debris: ActiveDebris[] = [];
  private fireballs: ActiveFireball[] = [];
  private flashLights: FlashLightSlot[] = [];
  private beamGeo: THREE.CylinderGeometry;
  private projGeo: THREE.SphereGeometry;
  private ringGeo: THREE.TorusGeometry;
  private debrisGeo: THREE.OctahedronGeometry;
  private fireballGeo: THREE.IcosahedronGeometry;

  // Auto-Director & OrbitControls harmony
  private desiredCamPos = new THREE.Vector3(0, 21.8, 21.6);
  private desiredCamTarget = new THREE.Vector3(0, 0.35, 1.8);
  private isTransitioningCam = false;
  private manualOverrideTimer = 0;
  private lastPreset: CameraPreset = 'auto';
  private dockOpen = true;

  private _raycaster = new THREE.Raycaster();
  private _pointerNdc = new THREE.Vector2();
  private _vecA = new THREE.Vector3();
  private _vecB = new THREE.Vector3();
  private _vecMid = new THREE.Vector3();
  private _quat = new THREE.Quaternion();
  private _up = new THREE.Vector3(0, 1, 0);
  private _color = new THREE.Color();

  private pointerDownPos = { x: 0, y: 0 };
  private isDisposed = false;
  private rafId = 0;
  private lastFrameTime = performance.now();
  private calloutLayer: HTMLElement | null = null;
  private calloutEls = new Map<number, HTMLDivElement>();
  private hpBarEls = new Map<string, HTMLDivElement>();

  private handleResizeBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handleContextLostBound: (e: Event) => void;

  constructor(
    container: HTMLElement,
    engine: QuantumFleetEngine,
    settings: GameSettings,
    calloutLayer: HTMLElement | null
  ) {
    this.container = container;
    this.engine = engine;
    this.settings = settings;
    this.calloutLayer = calloutLayer;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.computePixelRatio());
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040711);
    this.scene.fog = new THREE.FogExp2(0x040711, 0.012);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 240);
    this.camera.position.set(0, 21.8, 21.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.maxPolarAngle = Math.PI * 0.45;
    this.controls.minPolarAngle = 0.14;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 58;
    this.controls.target.set(0, 0.35, 1.4);
    this.controls.addEventListener('start', () => {
      this.isTransitioningCam = false;
      this.manualOverrideTimer = 6.5;
    });

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.56, 0.45, 0.8);
      this.bloomPass.enabled = settings.quality === 'high';
      this.composer.addPass(this.bloomPass);
    }

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.models = createModelFactory(this.textures.hullMetal, this.textures.asteroidRock);

    this.setupLighting();
    this.starField = this.createStarField();
    this.scene.add(this.starField);
    this.setupNebulaBackdrop();
    this.scene.add(this.landmarkGroup);
    this.riftCurtain = this.createRiftCurtain();
    this.scene.add(this.riftCurtain);
    this.createArenaDeck();
    this.createBoards();

    // Dynamic impact point-light pool
    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight(0x22d3ee, 0, 15, 1.7);
      light.position.set(0, -50, 0);
      this.scene.add(light);
      this.flashLights.push({ light, life: 0, maxLife: 0.3, peakIntensity: 0 });
    }

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const planeGeo = new THREE.PlaneGeometry(BOARD_SPAN + 0.6, BOARD_SPAN + 0.6);
    planeGeo.rotateX(-Math.PI / 2);
    this.hitPlanePlayer = new THREE.Mesh(planeGeo, hitMat);
    this.hitPlanePlayer.position.set(0, 0.05, PLAYER_BOARD_Z);
    this.hitPlanePlayer.userData.board = 'player';
    this.scene.add(this.hitPlanePlayer);

    this.hitPlaneEnemy = new THREE.Mesh(planeGeo, hitMat);
    this.hitPlaneEnemy.position.set(0, 0.05, ENEMY_BOARD_Z);
    this.hitPlaneEnemy.userData.board = 'enemy';
    this.scene.add(this.hitPlaneEnemy);

    this.setupGhostPiece();
    this.hoverReticle = this.createReticleMesh(TILE_SIZE * 1.04, 0x22d3ee);
    this.blastReticle = this.createReticleMesh(TILE_STEP * 3.02, 0xe879f9);
    const rangeGeo = new THREE.RingGeometry(0.95, 1.02, 48);
    rangeGeo.rotateX(-Math.PI / 2);
    this.rangePreviewRing = new THREE.Mesh(
      rangeGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.rangePreviewRing.visible = false;
    this.selectedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.055, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.selectedRing.rotation.x = Math.PI / 2;
    this.selectedRing.visible = false;
    this.scene.add(
      this.hoverReticle,
      this.blastReticle,
      this.rangePreviewRing,
      this.selectedRing,
      this.warningLinesGroup,
      this.carrierLinksGroup
    );

    const moveGeo = new THREE.RingGeometry(0.24, 0.44, 6);
    moveGeo.rotateX(-Math.PI / 2);
    const moveMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(moveGeo, moveMat);
      m.visible = false;
      this.scene.add(m);
      this.legalMovePool.push(m);
    }

    // Pooled 3D Approaching Enemy Target-Block Alert Brackets!
    const bracketGeo = new THREE.RingGeometry(TILE_SIZE * 0.48, TILE_SIZE * 0.62, 4);
    bracketGeo.rotateX(-Math.PI / 2);
    bracketGeo.rotateY(Math.PI / 4);
    for (let i = 0; i < 8; i++) {
      const bMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(bracketGeo, bMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.threatBracketPool.push({ mesh, mat: bMat });
    }

    this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    this.projGeo = new THREE.SphereGeometry(0.24, 10, 10);
    this.ringGeo = new THREE.TorusGeometry(1, 0.08, 8, 32);
    this.ringGeo.rotateX(Math.PI / 2);
    this.debrisGeo = new THREE.OctahedronGeometry(0.15, 0);
    this.fireballGeo = new THREE.IcosahedronGeometry(0.58, 1);

    this.particlePositions = new Float32Array(MAX_PARTICLES * 3);
    this.particleColors = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        alive: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 1,
        b: 1,
      });
      this.particlePositions[i * 3 + 1] = -999;
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particleGeo.setAttribute('color', new THREE.BufferAttribute(this.particleColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.62,
      map: this.textures.sparkSprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, pMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // Apply initial sector visuals
    this.applySectorEnvironment(this.engine.sectorId);

    this.handleResizeBound = () => this.onResize();
    this.handlePointerMoveBound = (e) => this.onPointerMove(e);
    this.handlePointerDownBound = (e) => this.onPointerDown(e);
    this.handlePointerUpBound = (e) => this.onPointerUp(e);
    this.handleContextMenuBound = (e) => {
      e.preventDefault();
      if (this.engine.screen === 'playing') {
        const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
        if (dist <= 6) {
          this.engine.cancelActiveModes();
        }
      }
    };
    this.handleContextLostBound = (e) => e.preventDefault();

    window.addEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMoveBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUpBound);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenuBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);

    this.startLoop();
  }

  public setDockOpen(open: boolean): void {
    this.dockOpen = open;
  }

  public resetCameraView(): void {
    this.manualOverrideTimer = 0;
    this.engine.setCameraPreset('auto');
    this.lastPreset = 'auto';
    this.isTransitioningCam = false;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.renderer.setPixelRatio(this.computePixelRatio());
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.isSoftwareGl && settings.quality === 'high';
    }
  }

  private computePixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    return Math.min(window.devicePixelRatio || 1, this.settings.quality === 'high' ? 2 : 1.35);
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x160a24, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    this.keyLight.position.set(14, 26, 16);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 4;
      this.keyLight.shadow.camera.far = 65;
      this.keyLight.shadow.camera.left = -18;
      this.keyLight.shadow.camera.right = 18;
      this.keyLight.shadow.camera.top = 18;
      this.keyLight.shadow.camera.bottom = -18;
      this.keyLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    this.rimLight.position.set(-16, 14, -18);
    this.scene.add(this.rimLight);

    this.glowLightA = new THREE.PointLight(0x22d3ee, 16, 28, 1.55);
    this.glowLightA.position.set(-8, 3.6, 2.5);
    this.scene.add(this.glowLightA);

    this.glowLightB = new THREE.PointLight(0xe879f9, 16, 28, 1.55);
    this.glowLightB.position.set(8, 3.6, -2.5);
    this.scene.add(this.glowLightB);
  }

  private setupNebulaBackdrop(): void {
    const geo = new THREE.PlaneGeometry(115, 62);
    const matA = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.nebulaMeshA = new THREE.Mesh(geo, matA);
    this.nebulaMeshA.position.set(0, 12, -46);
    this.scene.add(this.nebulaMeshA);

    const matB = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.nebulaMeshB = new THREE.Mesh(geo, matB);
    this.nebulaMeshB.position.set(0, 9, -38);
    this.nebulaMeshB.rotation.z = 0.25;
    this.scene.add(this.nebulaMeshB);
  }

  private createNebulaTexture(primary: string, secondary: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 256);

    const blobs: Array<[number, number, number, string]> = [
      [140, 128, 165, primary],
      [350, 118, 175, secondary],
      [255, 145, 155, primary],
      [195, 92, 120, secondary],
      [390, 165, 115, primary],
    ];

    for (const [cx, cy, r, col] of blobs) {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, col);
      grad.addColorStop(0.55, col.replace(/0\.\d+\)/, '0.12)'));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
    }

    // Subtle cosmic dust filaments
    ctx.strokeStyle = primary;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const y0 = 40 + i * 14;
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(170, y0 - 26, 340, y0 + 26, 512, y0 - 8);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private applySectorEnvironment(sectorId: SectorId): void {
    if (this.activeSectorId === sectorId) return;
    this.activeSectorId = sectorId;
    const sector: SectorConfig = getSectorConfig(sectorId);
    const th = sector.theme;

    this.scene.background = new THREE.Color(th.bgHex);
    this.scene.fog = new THREE.FogExp2(th.fogHex, th.fogDensity);

    this.hemiLight.color.setHex(th.hemiSky);
    this.hemiLight.groundColor.setHex(th.hemiGround);
    this.keyLight.color.setHex(th.keyHex);
    this.rimLight.color.setHex(th.rimHex);
    this.glowLightA.color.setHex(th.glowA);
    this.glowLightB.color.setHex(th.glowB);

    // Replace sub-grid with sector palette
    if (this.subGrid) {
      this.scene.remove(this.subGrid);
      this.subGrid.geometry.dispose();
      const mats = Array.isArray(this.subGrid.material) ? this.subGrid.material : [this.subGrid.material];
      mats.forEach((m) => m.dispose());
    }
    this.subGrid = new THREE.GridHelper(72, 36, th.gridMajor, th.gridMinor);
    this.subGrid.position.y = -2.2;
    this.scene.add(this.subGrid);

    // Rebuild procedural nebula texture
    if (this.nebulaTex) this.nebulaTex.dispose();
    this.nebulaTex = this.createNebulaTexture(th.nebulaPrimary, th.nebulaSecondary);
    (this.nebulaMeshA.material as THREE.MeshBasicMaterial).map = this.nebulaTex;
    (this.nebulaMeshA.material as THREE.MeshBasicMaterial).needsUpdate = true;
    (this.nebulaMeshB.material as THREE.MeshBasicMaterial).map = this.nebulaTex;
    (this.nebulaMeshB.material as THREE.MeshBasicMaterial).needsUpdate = true;

    this.rebuildSectorLandmark(sector);
  }

  private rebuildSectorLandmark(sector: SectorConfig): void {
    while (this.landmarkGroup.children.length > 0) {
      const child = this.landmarkGroup.children.pop()!;
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
    }

    const kind = sector.theme.landmarkKind;
    const anchor = new THREE.Group();
    anchor.position.set(0, 6.5, -26);
    anchor.name = 'sectorAnchor';

    if (kind === 'jumpgate') {
      // Cobalt Nebula: Monumental rotating Orbital Jump-Gate rings
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(9.2, 0.35, 12, 48),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.25 })
      );
      outer.name = 'spinSlow';
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(7.2, 0.18, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75 })
      );
      inner.name = 'spinFast';
      const portal = new THREE.Mesh(
        new THREE.CircleGeometry(6.8, 36),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.12, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      anchor.add(outer, inner, portal);
    } else if (kind === 'solar_corona') {
      // Helios Forge: Blazing molten star sphere & orbiting plasma flare rings
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(5.6, 28, 28),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      const corona = new THREE.Mesh(
        new THREE.SphereGeometry(6.8, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const flareRing = new THREE.Mesh(
        new THREE.TorusGeometry(10.5, 0.24, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.55 })
      );
      flareRing.rotation.set(Math.PI * 0.38, 0.3, 0);
      flareRing.name = 'spinSlow';
      const flareRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(13.2, 0.14, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.4 })
      );
      flareRing2.rotation.set(-Math.PI * 0.34, -0.4, 0.2);
      flareRing2.name = 'spinFast';
      anchor.add(sun, corona, flareRing, flareRing2);
    } else if (kind === 'crystal_spires') {
      // Emerald Rift: Floating bioluminescent emerald crystal monolith spires
      const spireCoords: Array<[number, number, number, number]> = [
        [-14, 1, 2, 1.3],
        [-7.5, 3.2, -2, 1.65],
        [0, 4.4, -4, 2.0],
        [7.5, 2.8, -2, 1.55],
        [14, 0.8, 2, 1.25],
      ];
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x064e3b,
        emissive: 0x10b981,
        emissiveIntensity: 1.15,
        roughness: 0.18,
        metalness: 0.5,
      });
      const haloMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5 });
      spireCoords.forEach(([sx, sy, sz, sc], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, sy - 2, sz);
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.4 * sc, 0), crystalMat);
        spire.scale.set(0.65, 2.6, 0.65);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(1.8 * sc, 0.08, 8, 28), haloMat);
        halo.rotation.x = Math.PI / 2;
        g.add(spire, halo);
        g.name = idx % 2 === 0 ? 'spinSlow' : 'spinFast';
        anchor.add(g);
      });
    } else if (kind === 'black_hole') {
      // Crimson Singularity: Event Horizon + Relativistic Accretion Disk
      const voidCore = new THREE.Mesh(
        new THREE.SphereGeometry(4.4, 28, 28),
        new THREE.MeshBasicMaterial({ color: 0x020105 })
      );
      const photonRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.75, 0.24, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      const diskInner = new THREE.Mesh(
        new THREE.RingGeometry(5.2, 10.6, 48),
        new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.52, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      diskInner.rotation.set(Math.PI * 0.42, 0.18, 0);
      diskInner.name = 'spinFast';
      const diskOuter = new THREE.Mesh(
        new THREE.TorusGeometry(11.8, 0.22, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.48 })
      );
      diskOuter.rotation.set(Math.PI * 0.42, 0.18, 0);
      diskOuter.name = 'spinSlow';
      anchor.add(voidCore, photonRing, diskInner, diskOuter);
    } else {
      // Sovereign Apex: Golden-Prismatic Quantum Pulsar with intersecting astral gyroscopes
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.2, 1),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      core.name = 'spinFast';
      const ring1 = new THREE.Mesh(
        new THREE.TorusGeometry(7.6, 0.22, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
      );
      ring1.rotation.set(Math.PI * 0.35, 0.25, 0);
      ring1.name = 'spinSlow';
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(9.8, 0.18, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.65 })
      );
      ring2.rotation.set(-Math.PI * 0.32, 0.5, 0.3);
      ring2.name = 'spinFast';
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 34, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      anchor.add(core, ring1, ring2, beam);
    }

    this.landmarkGroup.add(anchor);
  }

  private createStarField(): THREE.Points {
    const count = 1050;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const palette = [0xbae6fd, 0x38bdf8, 0xf0abfc, 0xfde68a, 0xffffff];

    for (let i = 0; i < count; i++) {
      const r = 36 + Math.random() * 72;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.65 + 4;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = this._color.setHex(palette[i % palette.length]);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.45,
      map: this.textures.sparkSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Points(geo, mat);
  }

  private createRiftCurtain(): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(BOARD_SPAN + 4.5, 3.2, 24, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const curtain = new THREE.Mesh(geo, mat);
    curtain.position.set(0, 1.35, 0);

    const pylonGeo = new THREE.CylinderGeometry(0.24, 0.36, 3.4, 8);
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.95,
      roughness: 0.3,
      metalness: 0.75,
    });
    const leftPylon = new THREE.Mesh(pylonGeo, pylonMat);
    leftPylon.position.set(-(BOARD_SPAN * 0.5 + 1.8), 1.4, 0);
    const rightPylon = new THREE.Mesh(pylonGeo, pylonMat);
    rightPylon.position.set(BOARD_SPAN * 0.5 + 1.8, 1.4, 0);
    this.scene.add(leftPylon, rightPylon);

    return curtain;
  }

  private createArenaDeck(): void {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x091326,
      roughness: 0.38,
      metalness: 0.78,
    });
    const subHullMat = new THREE.MeshStandardMaterial({
      color: 0x040914,
      roughness: 0.5,
      metalness: 0.82,
    });

    const buildPlatform = (centerZ: number, accentHex: number, isAllied: boolean) => {
      const grp = new THREE.Group();
      grp.position.set(0, 0, centerZ);

      // Upper armored deck slab
      const deck = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SPAN + 1.0, 0.44, BOARD_SPAN + 1.0), frameMat);
      deck.position.y = -0.3;
      deck.receiveShadow = true;
      grp.add(deck);

      // Tapered lower capital-ship substructure keel
      const keel = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SPAN - 0.6, 0.52, BOARD_SPAN - 0.6), subHullMat);
      keel.position.y = -0.78;
      grp.add(keel);

      // Glowing perimeter plasma rails
      const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(BOARD_SPAN + 1.06, 0.48, BOARD_SPAN + 1.06));
      const border = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: accentHex }));
      border.position.y = -0.3;
      grp.add(border);

      const railMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.65,
      });
      const sideRailGeo = new THREE.BoxGeometry(0.08, 0.08, BOARD_SPAN + 0.4);
      const frontRailGeo = new THREE.BoxGeometry(BOARD_SPAN + 0.4, 0.08, 0.08);
      for (const s of [-1, 1]) {
        const sr = new THREE.Mesh(sideRailGeo, railMat);
        sr.position.set(s * (BOARD_SPAN * 0.5 + 0.52), -0.1, 0);
        grp.add(sr);
        const fr = new THREE.Mesh(frontRailGeo, railMat);
        fr.position.set(0, -0.1, s * (BOARD_SPAN * 0.5 + 0.52));
        grp.add(fr);
      }

      // 4 Armored Corner Emitter Pylons with luminous crystal heads
      const pylonMat = new THREE.MeshStandardMaterial({
        color: 0x0f1c33,
        roughness: 0.35,
        metalness: 0.85,
      });
      const crystalMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.6,
        roughness: 0.15,
        metalness: 0.2,
      });
      const offset = BOARD_SPAN * 0.5 + 0.66;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.15, 6), pylonMat);
          pylon.position.set(sx * offset, -0.02, sz * offset);
          grp.add(pylon);
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
          crystal.position.set(sx * offset, 0.72, sz * offset);
          grp.add(crystal);
        }
      }

      // Pulsing Sovereign Reactor Conduit beneath Allied Platform
      if (isAllied) {
        const reactor = new THREE.Mesh(
          new THREE.TorusGeometry(2.6, 0.12, 10, 36),
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        reactor.rotation.x = Math.PI / 2;
        reactor.position.y = -1.06;
        this.reactorCoreMesh = reactor;
        grp.add(reactor);
      }

      this.scene.add(grp);
    };

    buildPlatform(PLAYER_BOARD_Z, 0x22d3ee, true);
    buildPlatform(ENEMY_BOARD_Z, 0xf43f5e, false);

    // Quantum Rift Trench Holographic Lane Waveguides + Front-Edge Dynamic Lane Threat Beacons
    const trenchZStart = ENEMY_BOARD_Z + BOARD_SPAN * 0.5 + 0.55;
    const trenchZEnd = PLAYER_BOARD_Z - BOARD_SPAN * 0.5 - 0.55;
    const trenchLen = Math.max(0.5, trenchZEnd - trenchZStart);
    const trenchMidZ = (trenchZStart + trenchZEnd) * 0.5;

    const waveguideGeo = new THREE.PlaneGeometry(0.11, trenchLen);
    waveguideGeo.rotateX(-Math.PI / 2);
    const beaconGeo = new THREE.BoxGeometry(TILE_SIZE * 0.68, 0.12, 0.22);

    this.laneBeaconMats = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const [wx] = gridToWorld('player', x, 0, 0);
      const wgMat = new THREE.MeshBasicMaterial({
        color: x % 2 === 0 ? 0x38bdf8 : 0xa855f7,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wg = new THREE.Mesh(waveguideGeo, wgMat);
      wg.position.set(wx, -0.06, trenchMidZ);
      this.scene.add(wg);

      // Front-edge Allied Lane Threat Beacon
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x164e63,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.6,
      });
      const beacon = new THREE.Mesh(beaconGeo, bMat);
      beacon.position.set(wx, 0.02, trenchZEnd);
      this.scene.add(beacon);
      this.laneBeaconMats.push(bMat);
    }
  }

  private createBoards(): void {
    const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 1, TILE_SIZE);
    const markerGeo = new THREE.OctahedronGeometry(0.38, 0);

    this.playerTileMeshes = [];
    this.playerTileMats = [];
    this.playerCurrentHeights = [];

    for (let z = 0; z < GRID_SIZE; z++) {
      this.playerTileMeshes[z] = [];
      this.playerTileMats[z] = [];
      this.playerCurrentHeights[z] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x172a45,
          map: this.textures.deckPlayer,
          roughness: 0.45,
          metalness: 0.55,
          emissive: 0x061529,
          emissiveIntensity: 0.4,
        });
        const mesh = new THREE.Mesh(tileGeo, mat);
        const [wx, , wz] = gridToWorld('player', x, z, 0);
        mesh.position.set(wx, -0.05, wz);
        mesh.scale.set(1, 0.16, 1);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.scene.add(mesh);
        this.playerTileMeshes[z][x] = mesh;
        this.playerTileMats[z][x] = mat;
        this.playerCurrentHeights[z][x] = 0.16;
      }
    }

    this.enemyTileMeshes = [];
    this.enemyTileMats = [];
    this.enemyHitMarkers = [];

    for (let z = 0; z < GRID_SIZE; z++) {
      this.enemyTileMeshes[z] = [];
      this.enemyTileMats[z] = [];
      this.enemyHitMarkers[z] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x221024,
          map: this.textures.deckEnemy,
          roughness: 0.48,
          metalness: 0.52,
          emissive: 0x14071c,
          emissiveIntensity: 0.35,
        });
        const mesh = new THREE.Mesh(tileGeo, mat);
        const [wx, , wz] = gridToWorld('enemy', x, z, 0);
        mesh.position.set(wx, -0.04, wz);
        mesh.scale.set(1, 0.16, 1);
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.enemyTileMeshes[z][x] = mesh;
        this.enemyTileMats[z][x] = mat;

        const markerMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xf43f5e,
          emissiveIntensity: 1.85,
          roughness: 0.2,
          metalness: 0.4,
        });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.set(wx, 0.46, wz);
        marker.visible = false;
        this.scene.add(marker);
        this.enemyHitMarkers[z][x] = marker;
      }
    }
  }

  private setupGhostPiece(): void {
    const geo = new THREE.BoxGeometry(TILE_SIZE * 0.96, LEVEL_HEIGHT * 0.92, TILE_SIZE * 0.96);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc });

    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, mat);
      const edges = new THREE.LineSegments(edgeGeo, edgeMat);
      m.add(edges);
      this.ghostGroup.add(m);
      this.ghostBlocks.push(m);
    }
    this.scene.add(this.ghostGroup);
  }

  private createReticleMesh(size: number, color: number): THREE.Mesh {
    const geo = new THREE.RingGeometry(size * 0.46, size * 0.54, 4);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(Math.PI / 4);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return mesh;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.isDisposed) return;

      const now = performance.now();
      const rawDt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.engine.update(rawDt);
      this.syncScene(rawDt);
      this.renderFrame();

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.rafId = requestAnimationFrame(tick);
    };

    if (this.isSoftwareGl) this.afterDraw(tick);
    else this.rafId = requestAnimationFrame(tick);
  }

  private afterDraw(fn: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      setTimeout(() => {
        if (!this.isDisposed) fn();
      }, 90);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      setTimeout(() => {
        if (!this.isDisposed) fn();
      }, 90);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        gl.deleteSync(sync);
        return;
      }
      if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) {
        setTimeout(poll, 24);
      } else {
        gl.deleteSync(sync);
        setTimeout(() => {
          if (!this.isDisposed) fn();
        }, 80);
      }
    };
    setTimeout(poll, 24);
  }

  private renderFrame(): void {
    if (this.composer && this.bloomPass && this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private syncScene(dt: number): void {
    const t = this.engine.elapsedTime;
    if (this.manualOverrideTimer > 0) this.manualOverrideTimer = Math.max(0, this.manualOverrideTimer - dt);

    // Live-morph 3D Sector Environment whenever the player switches Sector in Briefing or Match!
    if (this.activeSectorId !== this.engine.sectorId) {
      this.applySectorEnvironment(this.engine.sectorId);
    }

    // Animate deep-space nebula & sector landmarks
    this.starField.rotation.y = t * 0.012;
    this.nebulaMeshA.position.x = Math.sin(t * 0.06) * 4.5;
    this.nebulaMeshB.position.x = -Math.cos(t * 0.05) * 5.2;
    this.landmarkGroup.traverse((obj) => {
      if (obj.name === 'spinSlow') obj.rotation.z = t * 0.16;
      else if (obj.name === 'spinFast') obj.rotation.z = -t * 0.34;
    });

    // Dynamic combat atmosphere intensity boost during LOCKDOWN or Boss
    const lockdownBoost = this.engine.phase === 'LOCKDOWN' ? 1.28 : 1.0;
    this.glowLightB.intensity = 15 * lockdownBoost + Math.sin(t * 3.2) * 2.2;

    // 1. AUTO-DIRECTOR TACTICAL CAMERA + PRESET CHOREOGRAPHY
    if (this.engine.cameraPreset !== this.lastPreset) {
      this.lastPreset = this.engine.cameraPreset;
      this.manualOverrideTimer = 0;
      if (this.lastPreset !== 'auto') {
        const preset = CAMERA_PRESETS[this.lastPreset];
        this.desiredCamPos.set(...preset.pos);
        this.desiredCamTarget.set(...preset.target);
        this.isTransitioningCam = true;
      }
    }

    if ((this.engine.screen === 'title' || this.engine.screen === 'briefing') && this.settings.cinematicTitle) {
      const radius = this.engine.screen === 'briefing' ? 21.5 : 23.5;
      const angle = t * (this.engine.screen === 'briefing' ? 0.11 : 0.14);
      this.camera.position.x = Math.sin(angle) * radius;
      this.camera.position.z = Math.cos(angle) * radius + 1.8;
      this.camera.position.y = 14.2 + Math.sin(t * 0.25) * 1.4;
      this.controls.target.set(0, 1.2, this.engine.screen === 'briefing' ? -3.2 : 1.5);
      this.isTransitioningCam = false;
    } else if (this.engine.cameraPreset === 'auto' && this.engine.screen === 'playing' && this.manualOverrideTimer <= 0) {
      const aspect = Math.max(0.42, this.camera.aspect);
      const isPortrait = aspect < 0.88;
      // Fit BOTH 8x8 grids edge-to-edge on portrait phones, tablets, and desktop widescreens
      const aspectScale = isPortrait
        ? Math.min(1.92, 0.96 / aspect)
        : aspect < 1.38
          ? Math.min(1.38, 1.38 / aspect)
          : aspect > 2.05
            ? 1.06
            : 1.0;
      const dockShiftZ = this.dockOpen ? (isPortrait ? 1.15 : 1.05) : 0.35;
      const dockLiftY = this.dockOpen ? (isPortrait ? 0.9 : 0.85) : 0;
      const hint = this.engine.directorHint;
      const punch = hint.zoomPunch * 1.25;

      let baseY = (isPortrait ? 22.8 : 19.6 + dockLiftY) * aspectScale - punch * 0.5;
      let baseZ = (isPortrait ? 17.4 : 19.6 + dockLiftY * 0.4) * aspectScale - punch * 0.65;
      let baseX = hint.focusX * (isPortrait ? 0.4 : 0.8) + Math.sin(t * 0.18) * 0.32;
      let targetZ = (isPortrait ? 0.55 : 0.25) + dockShiftZ + hint.focusZ * 0.24;

      if (hint.boardBias === 'enemy') {
        baseY = (isPortrait ? 22.0 : 19.0 + dockLiftY * 0.6) * aspectScale - punch * 0.45;
        baseZ = (isPortrait ? 15.6 : 17.4 + dockLiftY * 0.3) * aspectScale - punch * 0.55;
        targetZ = (isPortrait ? -0.45 : -0.7) + dockShiftZ * 0.45;
      } else if (hint.boardBias === 'player') {
        baseY = (isPortrait ? 21.8 : 18.8 + dockLiftY) * aspectScale - punch * 0.45;
        baseZ = (isPortrait ? 18.4 : 20.4 + dockLiftY * 0.4) * aspectScale - punch * 0.55;
        targetZ = (isPortrait ? 1.65 : 1.75) + dockShiftZ * 0.55;
      }

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, baseX, 3.8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, baseY, 3.8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, baseZ, 3.8, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, hint.focusX * (isPortrait ? 0.22 : 0.4), 4.4, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, 0.35, 4.4, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, targetZ, 4.4, dt);
    } else if (this.engine.cameraPreset === 'cinematic' && this.engine.screen === 'playing' && !this.isTransitioningCam) {
      const targetX = Math.sin(t * 0.24) * 8.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 1.4, dt);
    } else if (this.isTransitioningCam) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, 5.5, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredCamTarget.x, 5.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredCamTarget.y, 5.5, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredCamTarget.z, 5.5, dt);
      if (this.camera.position.distanceTo(this.desiredCamPos) < 0.08) {
        this.isTransitioningCam = false;
      }
    }

    this.controls.update();

    if (this.engine.shakeImpulse > 0.005) {
      const s = this.engine.shakeImpulse * 0.36;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s * 0.65;
    }

    // Dynamic cinematic FOV: slightly wider on portrait mobile so both grids fill the battle view
    const baseFov = this.camera.aspect < 0.88 ? 48 : 44;
    const targetFov =
      this.engine.screen === 'playing'
        ? this.engine.timeScale < 1
          ? baseFov - 2.6
          : this.engine.novaFlashPulse > 0.2 || this.engine.directorHint.zoomPunch > 0.45
            ? baseFov + 3.2
            : baseFov
        : baseFov;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5.5, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const riftMat = this.riftCurtain.material as THREE.MeshBasicMaterial;
    riftMat.opacity = 0.11 + Math.sin(t * 2.4) * 0.04 + (this.engine.phase === 'RIFT_SHIFT' ? 0.12 : 0);
    riftMat.color.setHex(
      this.engine.phase === 'LOCKDOWN' ? 0xf43f5e : this.engine.phase === 'RIFT_SHIFT' ? 0xfbbf24 : 0xa855f7
    );

    const vfxDt = dt * (this.engine.screen === 'playing' ? this.engine.timeScale : 1);
    this.syncTiles(vfxDt, t);
    this.syncGhostPiece(t);
    this.syncShips(t);
    this.syncCarrierLinks();
    this.syncCreeps(t);
    this.syncObstacles(t);
    this.syncIndicators(t);
    this.consumeVisualQueue();
    this.updateVfx(vfxDt);
    this.syncOverlayElements();
  }

  private syncTiles(dt: number, t: number): void {
    const threatenedBlocks: Array<{ x: number; z: number; urgency: number; isAmber: boolean }> = [];

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const pt = this.engine.playerGrid[z][x];
        const targetH = 0.16 + pt.level * LEVEL_HEIGHT;
        const currH = THREE.MathUtils.damp(this.playerCurrentHeights[z][x], targetH, 14, dt);
        this.playerCurrentHeights[z][x] = currH;

        const mesh = this.playerTileMeshes[z][x];
        mesh.scale.y = currH;
        mesh.position.y = currH * 0.5 - 0.12;

        const mat = this.playerTileMats[z][x];
        if (pt.damageFlash > 0.05) {
          mat.emissive.setHex(0xf43f5e);
          mat.emissiveIntensity = 0.7 + pt.damageFlash * 1.45;
        } else if (pt.threatLevel > 0.12 && this.engine.screen === 'playing') {
          // ENEMY APPROACH / TARGETED BLOCK GLOW: pulses brighter & faster as attacker approaches!
          const pulseFreq = 6 + pt.threatLevel * 14;
          const pulse = 0.5 + 0.5 * Math.sin(t * pulseFreq);
          const isAmber = pt.threatKind === 'asteroid';
          const hex = isAmber ? 0xf59e0b : pt.threatKind === 'lockon' ? 0xff1e4d : 0xf43f5e;
          mat.emissive.setHex(hex);
          mat.emissiveIntensity = 0.42 + pt.threatLevel * (0.95 + pulse * 0.95);
          if (pt.threatLevel >= 0.48) {
            threatenedBlocks.push({ x, z, urgency: pt.threatLevel, isAmber });
          }
        } else if (pt.barrierUntil > t) {
          mat.emissive.setHex(0x14b8a6);
          mat.emissiveIntensity = 0.95;
        } else if (pt.stasisUntil > t) {
          mat.emissive.setHex(0x38bdf8);
          mat.emissiveIntensity = 0.9 + Math.sin(t * 10) * 0.18;
        } else if (pt.empUntil > t) {
          mat.emissive.setHex(0x9333ea);
          mat.emissiveIntensity = 0.85 + Math.sin(t * 14) * 0.25;
        } else if (pt.shieldedUntil > t) {
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.72;
        } else if (pt.modifier === 'thermal') {
          mat.emissive.setHex(0xea580c);
          mat.emissiveIntensity = 0.45 + pt.level * 0.12;
        } else if (pt.modifier === 'overcharge') {
          mat.emissive.setHex(0x0284c7);
          mat.emissiveIntensity = 0.5 + pt.level * 0.14;
        } else if (pt.modifier === 'gravity') {
          mat.emissive.setHex(0x7e22ce);
          mat.emissiveIntensity = 0.42 + pt.level * 0.1;
        } else if (pt.modifier === 'relay') {
          mat.emissive.setHex(0x06b6d4);
          mat.emissiveIntensity = 0.55 + Math.sin(t * 4 + x) * 0.12 + pt.level * 0.1;
        } else if (pt.modifier === 'repair') {
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.5 + Math.sin(t * 3.5 + z) * 0.12 + pt.level * 0.1;
        } else {
          mat.emissive.setHex(pt.level >= 3 ? 0x0ea5e9 : 0x071a34);
          mat.emissiveIntensity = 0.25 + pt.level * 0.18;
        }

        const et = this.engine.enemyGrid[z][x];
        const emat = this.enemyTileMats[z][x];
        const marker = this.enemyHitMarkers[z][x];
        const markerMat = marker.material as THREE.MeshStandardMaterial;

        if (et.state === 'hit') {
          emat.emissive.setHex(0xe11d48);
          emat.emissiveIntensity = 0.95 + et.hitFlash * 1.2;
          marker.visible = true;
          marker.rotation.y = t * 2.2;
          marker.position.y = 0.48 + Math.sin(t * 4 + x) * 0.06;
          markerMat.color.setHex(0xf43f5e);
          markerMat.emissive.setHex(0xf43f5e);
        } else if (et.state === 'sonar') {
          emat.emissive.setHex(0x06b6d4);
          emat.emissiveIntensity = 0.88 + Math.sin(t * 8) * 0.22;
          marker.visible = true;
          marker.rotation.y = -t * 3.0;
          marker.position.y = 0.46;
          markerMat.color.setHex(0x22d3ee);
          markerMat.emissive.setHex(0x22d3ee);
        } else if (et.state === 'miss') {
          emat.emissive.setHex(0x0f172a);
          emat.emissiveIntensity = 0.12;
          emat.color.setHex(0x111827);
          marker.visible = false;
        } else {
          emat.color.setHex(0x221024);
          emat.emissive.setHex(0x160720);
          emat.emissiveIntensity = 0.35;
          marker.visible = false;
        }
      }
    }

    // Snap 3D holographic Threat Alert Brackets onto the top targeted blocks!
    threatenedBlocks.sort((a, b) => b.urgency - a.urgency);
    for (let i = 0; i < this.threatBracketPool.length; i++) {
      const slot = this.threatBracketPool[i];
      const tb = threatenedBlocks[i];
      if (tb && this.engine.screen === 'playing') {
        const [wx, , wz] = gridToWorld('player', tb.x, tb.z, 0);
        const h = this.playerCurrentHeights[tb.z][tb.x];
        const pulse = 0.5 + 0.5 * Math.sin(t * (8 + tb.urgency * 12));
        slot.mesh.visible = true;
        slot.mesh.position.set(wx, h + 0.05, wz);
        slot.mesh.scale.setScalar(0.95 + pulse * 0.16);
        slot.mat.color.setHex(tb.isAmber ? 0xf59e0b : 0xf43f5e);
        slot.mat.opacity = 0.45 + tb.urgency * 0.5;
      } else {
        slot.mesh.visible = false;
      }
    }

    // Pulse front-edge Lane Threat Beacons whenever an enemy or sweep pressures that exact lane!
    if (this.laneBeaconMats.length === GRID_SIZE) {
      for (let x = 0; x < GRID_SIZE; x++) {
        let maxLaneThreat = 0;
        for (let z = 0; z < GRID_SIZE; z++) {
          const tl = this.engine.playerGrid[z][x].threatLevel;
          if (tl > maxLaneThreat) maxLaneThreat = tl;
        }
        const bMat = this.laneBeaconMats[x];
        if (maxLaneThreat >= 0.35 && this.engine.screen === 'playing') {
          const p = 0.5 + 0.5 * Math.sin(t * (9 + maxLaneThreat * 10));
          bMat.emissive.setHex(0xf43f5e);
          bMat.emissiveIntensity = 1.0 + p * 1.4;
        } else {
          bMat.emissive.setHex(0x22d3ee);
          bMat.emissiveIntensity = 0.55 + Math.sin(t * 2.2 + x * 0.7) * 0.15;
        }
      }
    }

    if (this.reactorCoreMesh) {
      this.reactorCoreMesh.rotation.z = t * 0.55;
      const rScale = 1 + Math.sin(t * 3.0) * 0.04 + (this.engine.novaCharge >= 100 ? 0.14 : 0);
      this.reactorCoreMesh.scale.setScalar(rScale);
      (this.reactorCoreMesh.material as THREE.MeshBasicMaterial).color.setHex(
        this.engine.novaCharge >= 100 ? 0xfbbf24 : 0x22d3ee
      );
    }
  }

  private syncGhostPiece(t: number): void {
    const showGhost =
      this.engine.screen === 'playing' &&
      !this.engine.deployMode &&
      !this.engine.ordnanceMode &&
      !this.engine.selectedShipId;
    this.ghostGroup.visible = showGhost;
    if (!showGhost) return;

    const p = this.engine.activePiece;
    const bob = Math.sin(t * 5) * 0.06;
    p.cells.forEach(([dx, dz], idx) => {
      const block = this.ghostBlocks[idx];
      if (!block) return;
      const gx = p.x + dx;
      const gz = p.z + dz;
      const lv = this.engine.playerGrid[gz]?.[gx]?.level ?? 0;
      const [wx, wy, wz] = gridToWorld('player', gx, gz, lv);
      block.position.set(wx, wy + LEVEL_HEIGHT * 0.6 + 0.18 + bob, wz);
    });
  }

  private syncShips(t: number): void {
    const activeIds = new Set<string>();
    for (const ship of this.engine.ships) {
      activeIds.add(ship.id);
      let grp = this.shipGroups.get(ship.id);
      if (!grp) {
        grp = this.models.createAlliedShip(ship.type);
        this.scene.add(grp);
        this.shipGroups.set(ship.id, grp);
      }

      const currH = this.playerCurrentHeights[ship.z][ship.x];
      const [wx, , wz] = gridToWorld('player', ship.x, ship.z, 0);
      grp.position.x = THREE.MathUtils.lerp(grp.position.x || wx, wx, 0.24);
      grp.position.z = THREE.MathUtils.lerp(grp.position.z || wz, wz, 0.24);
      grp.position.y = currH - 0.12;
      const tierScale = 1 + (ship.tier - 1) * 0.08;
      grp.scale.setScalar(tierScale);

      const hpRatio = ship.maxHp > 0 ? ship.hp / ship.maxHp : 1;
      const body = grp.getObjectByName('shipBody');
      if (body) {
        body.rotation.y = ship.yaw;
        // Progressive hull tilt & tremor when heavily damaged
        if (hpRatio < 0.58 && this.engine.screen === 'playing') {
          const dmgSeverity = 1 - hpRatio / 0.58;
          body.rotation.z = Math.sin(t * 24 + ship.x * 3) * 0.065 * dmgSeverity + 0.08 * dmgSeverity;
          body.rotation.x = Math.cos(t * 19 + ship.z * 2) * 0.05 * dmgSeverity;
        } else {
          body.rotation.z = 0;
          body.rotation.x = 0;
        }
        body.position.y = Math.sin(t * 3 + ship.x + ship.z) * 0.045;
        body.position.z = -ship.recoil * 0.16;

        const spinRing = body.getObjectByName('spinRing');
        if (spinRing) {
          spinRing.rotation.z = t * 1.4;
          spinRing.rotation.y = t * 0.8;
        }

        // Articulated dorsal Auto-Flak Turret on Dreadnought
        const flakTurret = body.getObjectByName('flakTurret');
        if (flakTurret) {
          flakTurret.rotation.y = t * 2.6 + ship.x;
        }

        // Live blazing Muzzle Flash core synced to weapon recoil
        const muzzleFlash = body.getObjectByName('muzzleFlash');
        if (muzzleFlash) {
          const flashActive = ship.recoil > 0.42;
          muzzleFlash.visible = flashActive;
          if (flashActive) {
            const mScale = 0.65 + ship.recoil * 1.15;
            muzzleFlash.scale.set(mScale, mScale, mScale * 1.25);
            muzzleFlash.rotation.z = t * 38;
          }
        }

        // Pulsing Aft Thruster Plumes (intensified in Overclock stance)
        const thruster = body.getObjectByName('thruster');
        if (thruster) {
          const isOverclock = this.engine.stance === 'assault' || this.engine.overdriveTimer > 0;
          const pulse = isOverclock
            ? 1.25 + Math.sin(t * 34 + ship.x) * 0.25
            : 0.92 + Math.sin(t * 20 + ship.z) * 0.14;
          thruster.scale.set(1, 1, pulse);
        }

        // Progressive 3D Battle-Damage Fire & Hull Breach Sparks
        const damageFire = body.getObjectByName('damageFire');
        if (damageFire) {
          const burning = hpRatio < 0.45 && this.engine.screen === 'playing';
          damageFire.visible = burning;
          if (burning) {
            const flick = 0.72 + Math.sin(t * 28 + ship.x * 5) * 0.34;
            damageFire.scale.set(flick, flick * 1.3, flick);
            damageFire.rotation.y = t * 7;
          }
        }
        if (hpRatio < 0.6 && this.engine.screen === 'playing' && Math.random() < (hpRatio < 0.4 ? 0.34 : 0.14)) {
          this.spawnParticles(
            [grp.position.x + (Math.random() - 0.5) * 0.35, grp.position.y + 0.52, grp.position.z + (Math.random() - 0.5) * 0.35],
            Math.random() < 0.55 ? 0xf97316 : 0xfef08a,
            1,
            2.1
          );
        }
      }

      const shield = grp.getObjectByName('shieldDome');
      if (shield) {
        shield.visible = ship.shieldTimer > 0;
        if (shield.visible) shield.rotation.y = t * 1.8;
      }

      // Dynamic Mk II / Mk III Veteran Promotion Halo Ring
      let tierHalo = grp.getObjectByName('tierHalo') as THREE.Mesh | undefined;
      if (ship.tier >= 2) {
        if (!tierHalo) {
          const haloGeo = new THREE.TorusGeometry(0.56, 0.032, 6, 24);
          haloGeo.rotateX(Math.PI / 2);
          const haloMat = new THREE.MeshBasicMaterial({
            color: ship.tier >= 3 ? 0xfbbf24 : 0x38bdf8,
            transparent: true,
            opacity: 0.78,
          });
          tierHalo = new THREE.Mesh(haloGeo, haloMat);
          tierHalo.name = 'tierHalo';
          tierHalo.position.y = 0.16;
          grp.add(tierHalo);
        } else {
          (tierHalo.material as THREE.MeshBasicMaterial).color.setHex(ship.tier >= 3 ? 0xfbbf24 : 0x38bdf8);
        }
        tierHalo.visible = true;
        tierHalo.rotation.z = t * (ship.tier >= 3 ? 2.4 : 1.3);
      } else if (tierHalo) {
        tierHalo.visible = false;
      }
    }

    for (const [id, grp] of this.shipGroups.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(grp);
        this.shipGroups.delete(id);
      }
    }
  }

  private syncCarrierLinks(): void {
    while (this.carrierLinksGroup.children.length > 0) {
      const child = this.carrierLinksGroup.children.pop() as THREE.Line;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }

    const core = this.engine.ships.find((s) => s.type === 'core');
    if (!core) return;
    const coreGrp = this.shipGroups.get(core.id);
    if (!coreGrp) return;

    for (const s of this.engine.ships) {
      if (!s.carrierLinked) continue;
      const targetGrp = this.shipGroups.get(s.id);
      if (!targetGrp) continue;
      const pts = [
        new THREE.Vector3(coreGrp.position.x, coreGrp.position.y + 0.55, coreGrp.position.z),
        new THREE.Vector3(targetGrp.position.x, targetGrp.position.y + 0.45, targetGrp.position.z),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const isRelay = this.engine.playerGrid[s.z]?.[s.x]?.modifier === 'relay';
      const mat = new THREE.LineBasicMaterial({ color: isRelay ? 0xfbbf24 : 0x22d3ee, transparent: true, opacity: 0.58 });
      this.carrierLinksGroup.add(new THREE.Line(geo, mat));
    }
  }

  private syncCreeps(t: number): void {
    const activeIds = new Set<string>();
    for (const c of this.engine.creeps) {
      activeIds.add(c.id);
      let grp = this.creepGroups.get(c.id);
      if (!grp) {
        grp = this.models.createEnemyCreep(c.type);
        this.scene.add(grp);
        this.creepGroups.set(c.id, grp);
      }

      const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.x)));
      const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(c.z)));
      const tileH = c.z >= 0 ? this.playerCurrentHeights[gz][gx] : 0.25;
      const [wx, , wz] = gridToWorld('player', c.x, c.z, 0);
      grp.position.set(wx, tileH + 0.08 + Math.sin(t * 6 + c.lane) * 0.05, wz);
      grp.rotation.y = c.type === 'boss' ? Math.sin(t * 1.2) * 0.15 : 0;
      const flashScale = 1 + c.hitFlash * 0.22;
      grp.scale.setScalar(flashScale);

      const eShield = grp.getObjectByName('enemyShield');
      if (eShield) {
        eShield.visible = c.shield > 0;
        if (eShield.visible) eShield.rotation.y = -t * 2.2;
      }

      const spinRing = grp.getObjectByName('spinRing');
      if (spinRing) {
        spinRing.rotation.z = t * (c.type === 'boss' ? 1.8 : 2.5);
        spinRing.rotation.y = -t * 1.2;
      }

      const thruster = grp.getObjectByName('thruster');
      if (thruster) {
        const pulse = 0.9 + Math.sin(t * 26 + c.lane * 2) * 0.22;
        thruster.scale.set(1, 1, pulse);
      }

      // Progressive Enemy Battle Damage & Elemental Status VFX
      const cHpRatio = c.maxHp > 0 ? c.hp / c.maxHp : 1;
      const damageFire = grp.getObjectByName('damageFire');
      if (damageFire) {
        const showFire = (cHpRatio < 0.48 || c.burnTimer > 0) && this.engine.screen === 'playing';
        damageFire.visible = showFire;
        if (showFire) {
          const flick = 0.78 + Math.sin(t * 32 + c.lane * 4) * 0.32;
          damageFire.scale.set(flick, flick * 1.25, flick);
          damageFire.rotation.y = -t * 8;
        }
      }

      if (this.engine.screen === 'playing') {
        if (c.burnTimer > 0 && Math.random() < 0.38) {
          this.spawnParticles(
            [wx + (Math.random() - 0.5) * 0.4, tileH + 0.55, wz + (Math.random() - 0.5) * 0.4],
            Math.random() < 0.5 ? 0xe879f9 : 0xf97316,
            1,
            2.4
          );
        }
        if ((c.vulnTimer > 0 || c.slowTimer > 0) && Math.random() < 0.26) {
          this.spawnParticles(
            [wx + (Math.random() - 0.5) * 0.45, tileH + 0.5, wz + (Math.random() - 0.5) * 0.45],
            c.vulnTimer > 0 ? 0xfbbf24 : 0x38bdf8,
            1,
            1.6
          );
        }
        if (cHpRatio < 0.45 && Math.random() < (c.type === 'boss' ? 0.45 : 0.2)) {
          this.spawnParticles(
            [wx + (Math.random() - 0.5) * 0.5, tileH + 0.5, wz + (Math.random() - 0.5) * 0.5],
            Math.random() < 0.5 ? 0xf43f5e : 0xfef08a,
            1,
            2.6
          );
        }
      }
    }

    for (const [id, grp] of this.creepGroups.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(grp);
        this.creepGroups.delete(id);
      }
    }
  }

  private syncObstacles(t: number): void {
    const activeIds = new Set<string>();

    while (this.warningLinesGroup.children.length > 0) {
      const child = this.warningLinesGroup.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      if ((child as THREE.Mesh).material) ((child as THREE.Mesh).material as THREE.Material).dispose();
    }

    for (const obs of this.engine.obstacles) {
      activeIds.add(obs.id);
      let grp = this.obstacleGroups.get(obs.id);
      if (!grp) {
        grp = this.models.createObstacleMesh(obs.kind);
        this.scene.add(grp);
        this.obstacleGroups.set(obs.id, grp);
      }

      if (obs.kind === 'asteroid') {
        const [wx, , wz] = gridToWorld('player', obs.x, obs.z, 0);
        grp.visible = obs.telegraph <= 0;
        grp.position.set(wx, 1.35 + Math.sin(t * 4) * 0.12, wz);
        const rock = grp.getObjectByName('spinRock');
        if (rock) {
          rock.rotation.x = t * 1.9;
          rock.rotation.y = t * 1.4;
        }
        const ring = grp.getObjectByName('spinRing');
        if (ring) ring.rotation.z = -t * 3.0;
        grp.scale.setScalar(1 + obs.hitFlash * 0.28);

        if (obs.telegraph > 0) {
          const [, , rowZ] = gridToWorld('player', 3.5, obs.lane, 0);
          const warnGeo = new THREE.BoxGeometry(BOARD_SPAN + 0.6, 0.08, 0.18);
          const warnMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.45 + Math.sin(t * 18) * 0.3,
          });
          const warnMesh = new THREE.Mesh(warnGeo, warnMat);
          warnMesh.position.set(0, 1.2, rowZ);
          this.warningLinesGroup.add(warnMesh);
        }
      } else if (obs.kind === 'salvage_beacon' || obs.kind === 'shield_pylon' || obs.kind === 'warp_mine') {
        const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.x)));
        const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.z)));
        const h = this.playerCurrentHeights[gz][gx];
        const [wx, , wz] = gridToWorld('player', obs.x, obs.z, 0);
        grp.position.set(wx, h - 0.08, wz);
        const rock = grp.getObjectByName('spinRock');
        if (rock) {
          rock.rotation.y = t * (obs.kind === 'warp_mine' ? 3.5 : 2.4);
          if (obs.kind !== 'warp_mine') rock.position.y = (obs.kind === 'shield_pylon' ? 0.92 : 0.72) + Math.sin(t * 4.5) * 0.1;
        }
        const ring = grp.getObjectByName('spinRing');
        if (ring) {
          ring.rotation.z = t * (obs.kind === 'warp_mine' ? -3.2 : 2.0);
          if (obs.kind === 'warp_mine') {
            ring.scale.setScalar(0.9 + Math.sin(t * 9) * 0.12);
          }
        }
      } else if (obs.kind === 'enemy_lock') {
        const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.x)));
        const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.z)));
        const h = this.playerCurrentHeights[gz][gx];
        const [wx, , wz] = gridToWorld('player', gx, gz, 0);
        grp.position.set(wx, h - 0.06, wz);
        const progress = 1 - Math.max(0, obs.telegraph) / Math.max(0.1, obs.maxTimer);
        const ring = grp.getObjectByName('spinRing');
        if (ring) {
          ring.rotation.z = t * (3.5 + progress * 9);
          const shrink = 1.4 - progress * 0.55;
          ring.scale.set(shrink, shrink, shrink);
        }
        const core = grp.getObjectByName('spinRock');
        if (core) {
          core.rotation.y = -t * 6;
          core.position.y = 0.55 + Math.sin(t * 16) * 0.14;
        }
      } else if (obs.kind === 'emp_storm' || obs.kind === 'stasis_field' || obs.kind === 'barrier_dome' || obs.kind === 'vortex_field') {
        const gx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.x)));
        const gz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round(obs.z)));
        const h = this.playerCurrentHeights[gz][gx];
        const [wx, , wz] = gridToWorld('player', obs.x, obs.z, 0);
        grp.position.set(wx, obs.kind === 'emp_storm' ? 0.2 : h - 0.06, wz);
        const speedMult = obs.kind === 'vortex_field' ? 3.2 : 1.0;
        const ring = grp.getObjectByName('spinRing');
        if (ring) {
          ring.rotation.y = t * 2.0 * speedMult;
          if (obs.kind === 'vortex_field') {
            const pulse = 1 + Math.sin(t * 11) * 0.12;
            ring.scale.set(3.0 * pulse, 3.0 * pulse, 3.0 * pulse);
          }
        }
        const ring2 = grp.getObjectByName('spinRock');
        if (ring2) {
          ring2.rotation.y = -t * 2.6 * speedMult;
          if (obs.kind === 'vortex_field') {
            ring2.rotation.x = t * 4.2;
          }
        }
      } else if (obs.kind === 'rift_sweep') {
        const [wx] = gridToWorld('player', obs.lane, 3.5, 0);
        grp.position.set(wx, 0.55, PLAYER_BOARD_Z);
        grp.visible = obs.telegraph > 0;
        const pulse = 0.5 + Math.sin(t * 22) * 0.4;
        grp.scale.set(1 + pulse * 0.5, 1, 1);
      }
    }

    for (const [id, grp] of this.obstacleGroups.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(grp);
        this.obstacleGroups.delete(id);
      }
    }
  }

  private syncIndicators(t: number): void {
    const hover = this.engine.hoveredTile;
    if (hover && this.engine.screen === 'playing') {
      const lv = hover.board === 'player' ? this.playerCurrentHeights[hover.z][hover.x] - 0.1 : 0.14;
      const [wx, , wz] = gridToWorld(hover.board, hover.x, hover.z, 0);
      this.hoverReticle.visible = true;
      this.hoverReticle.position.set(wx, lv + 0.05, wz);
      const rMat = this.hoverReticle.material as THREE.MeshBasicMaterial;
      rMat.color.setHex(
        this.engine.ordnanceMode === 'strike'
          ? 0xf43f5e
          : this.engine.ordnanceMode === 'barrage'
            ? 0xe879f9
            : this.engine.ordnanceMode === 'stasis'
              ? 0x60a5fa
              : this.engine.ordnanceMode === 'barrier'
                ? 0x2dd4bf
                : this.engine.ordnanceMode === 'vortex'
                  ? 0xc084fc
                  : this.engine.ordnanceMode === 'ion_lance'
                    ? 0x38bdf8
                    : this.engine.deployMode
                      ? 0x34d399
                      : 0x22d3ee
      );

      const showArea =
        this.engine.ordnanceMode === 'sonar' ||
        this.engine.ordnanceMode === 'barrage' ||
        this.engine.ordnanceMode === 'stasis' ||
        this.engine.ordnanceMode === 'vortex';
      this.blastReticle.visible = showArea;
      if (showArea) {
        this.blastReticle.position.set(wx, lv + 0.08, wz);
        (this.blastReticle.material as THREE.MeshBasicMaterial).color.setHex(
          this.engine.ordnanceMode === 'sonar'
            ? 0x22d3ee
            : this.engine.ordnanceMode === 'stasis'
              ? 0x60a5fa
              : this.engine.ordnanceMode === 'vortex'
                ? 0xc084fc
                : 0xe879f9
        );
      }
    } else {
      this.hoverReticle.visible = false;
      this.blastReticle.visible = false;
    }

    const sel = this.engine.selectedShipId
      ? this.engine.ships.find((s) => s.id === this.engine.selectedShipId)
      : null;
    if (sel) {
      const [wx, , wz] = gridToWorld('player', sel.x, sel.z, 0);
      const h = this.playerCurrentHeights[sel.z][sel.x];
      this.selectedRing.visible = true;
      this.selectedRing.position.set(wx, h + 0.02, wz);
      this.selectedRing.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
    } else {
      this.selectedRing.visible = false;
    }

    // Live Weapon Range Preview Ring when deploying a ship or selecting an allied vessel!
    if (this.engine.screen === 'playing' && this.engine.deployMode && hover && hover.board === 'player') {
      const [wx, , wz] = gridToWorld('player', hover.x, hover.z, 0);
      const h = this.playerCurrentHeights[hover.z][hover.x];
      const baseRange =
        this.engine.deployMode === 'interceptor'
          ? 4.5
          : this.engine.deployMode === 'frigate'
            ? 7.8
            : this.engine.deployMode === 'cruiser'
              ? 6.6
              : this.engine.deployMode === 'corsair'
                ? 5.6
                : this.engine.deployMode === 'arc_weaver'
                  ? 6.0
                  : 8.2;
      this.rangePreviewRing.visible = true;
      this.rangePreviewRing.position.set(wx, h + 0.06, wz);
      this.rangePreviewRing.scale.setScalar(baseRange * TILE_STEP);
      (this.rangePreviewRing.material as THREE.MeshBasicMaterial).color.setHex(0x34d399);
    } else if (this.engine.screen === 'playing' && sel) {
      const [wx, , wz] = gridToWorld('player', sel.x, sel.z, 0);
      const h = this.playerCurrentHeights[sel.z][sel.x];
      const tile = this.engine.playerGrid[sel.z]?.[sel.x];
      const relayBonus = tile?.modifier === 'relay' ? 1.6 : 0;
      this.rangePreviewRing.visible = true;
      this.rangePreviewRing.position.set(wx, h + 0.05, wz);
      this.rangePreviewRing.scale.setScalar((sel.range + relayBonus) * TILE_STEP);
      (this.rangePreviewRing.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
    } else {
      this.rangePreviewRing.visible = false;
    }

    for (let i = 0; i < this.legalMovePool.length; i++) {
      const m = this.legalMovePool[i];
      const move = this.engine.legalMoves[i];
      if (move && this.engine.screen === 'playing') {
        const [wx, , wz] = gridToWorld('player', move.x, move.z, 0);
        const h = this.playerCurrentHeights[move.z][move.x];
        m.visible = true;
        m.position.set(wx, h + 0.02, wz);
      } else {
        m.visible = false;
      }
    }
  }

  private consumeVisualQueue(): void {
    while (this.engine.visualQueue.length > 0) {
      const ev = this.engine.visualQueue.shift()!;
      this.spawnVisualEffect(ev);
    }
  }

  private triggerFlashLight(pos: [number, number, number], colorHex: number, intensity: number, duration: number): void {
    const slot = this.flashLights.find((f) => f.life <= 0) || this.flashLights[0];
    slot.light.position.set(pos[0], pos[1] + 1.2, pos[2]);
    slot.light.color.setHex(colorHex);
    slot.light.intensity = intensity;
    slot.peakIntensity = intensity;
    slot.life = duration;
    slot.maxLife = duration;
  }

  private spawnVisualEffect(ev: VisualEffectEvent): void {
    if (ev.kind === 'laser') {
      const dur = ev.weapon === 'heavy' || ev.weapon === 'enemy' ? 0.2 : ev.weapon === 'cryo' ? 0.18 : 0.14;
      const outerW = ev.width * (ev.crit ? 1.5 : 1.15);
      // Blazing white inner plasma filament + colored outer energy sheath
      this.spawnBeam(ev.from, ev.to, 0xffffff, Math.max(0.035, outerW * 0.42), dur * 0.85);
      this.spawnBeam(ev.from, ev.to, ev.color, outerW, dur);
      // Muzzle discharge sparks & impact burst
      this.spawnParticles(ev.from, ev.color, ev.weapon === 'heavy' ? 6 : 3, 2.2);
      this.spawnParticles(ev.to, ev.color, ev.crit ? 14 : ev.weapon === 'heavy' ? 11 : 7, ev.crit ? 4.4 : 3.2);
      this.spawnParticles(ev.to, 0xffffff, ev.crit ? 6 : 3, 2.6);

      if (ev.weapon === 'cryo') {
        this.spawnShockwave(ev.to, 0x38bdf8, 0.95, 0.28);
        this.spawnParticles(ev.to, 0x7dd3fc, 7, 3.0);
      } else if (ev.weapon === 'heavy') {
        this.spawnShockwave(ev.to, ev.color, 1.25, 0.3);
        this.triggerFlashLight(ev.from, ev.color, 14, 0.16);
        this.triggerFlashLight(ev.to, ev.color, 18, 0.2);
      } else if (ev.weapon === 'flak') {
        this.spawnShockwave(ev.to, 0xfde047, 0.72, 0.18);
      } else if (ev.weapon === 'enemy') {
        this.spawnShockwave(ev.to, 0xf43f5e, 1.4, 0.34);
        this.triggerFlashLight(ev.to, 0xf43f5e, 22, 0.26);
      }

      if (ev.crit) {
        this.spawnShockwave(ev.to, 0xfbbf24, 1.5, 0.32);
        this.triggerFlashLight(ev.to, 0xfbbf24, 20, 0.22);
      }
    } else if (ev.kind === 'railgun') {
      const wMult = ev.crit ? 1.35 : 1.0;
      this.spawnBeam(ev.from, ev.to, 0xffffff, 0.085 * wMult, 0.26);
      this.spawnBeam(ev.from, ev.to, ev.color, 0.26 * wMult, 0.32);
      // 4 perpendicular Mach Shockwave Rings along the hyper-velocity rail trajectory!
      this.spawnRailgunMachRings(ev.from, ev.to, ev.color, ev.crit ? 1.35 : 1.0);
      this.spawnParticles(ev.from, 0xffffff, 8, 3.4);
      this.spawnParticles(ev.from, ev.color, 12, 4.2);
      this.spawnParticles(ev.to, ev.color, 18, 5.4);
      this.triggerFlashLight(ev.from, ev.color, 24, 0.26);
      this.triggerFlashLight(ev.to, ev.color, 20, 0.24);
    } else if (ev.kind === 'projectile') {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(this.projGeo, mat);
      mesh.scale.setScalar(ev.crit ? 1.15 : 0.9);
      mesh.position.set(...ev.from);
      const coronaMat = new THREE.MeshBasicMaterial({
        color: ev.color,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coronaMesh = new THREE.Mesh(this.projGeo, coronaMat);
      coronaMesh.scale.setScalar(ev.crit ? 2.15 : 1.75);
      coronaMesh.position.set(...ev.from);
      this.scene.add(mesh, coronaMesh);
      this.spawnParticles(ev.from, ev.color, 6, 2.4);
      this.projectiles.push({
        mesh,
        mat,
        coronaMesh,
        coronaMat,
        from: new THREE.Vector3(...ev.from),
        to: new THREE.Vector3(...ev.to),
        arc: ev.arc,
        color: ev.color,
        splash: ev.splash,
        crit: Boolean(ev.crit),
        t: 0,
        duration: 0.3,
      });
    } else if (ev.kind === 'shield_hit') {
      this.spawnShockwave(ev.pos, ev.color, 1.15, 0.24);
      this.spawnParticles(ev.pos, ev.color, 9, 3.4);
      this.spawnParticles(ev.pos, 0xffffff, 4, 2.6);
      this.triggerFlashLight(ev.pos, ev.color, 13, 0.16);
    } else if (ev.kind === 'explosion') {
      this.spawnParticles(ev.pos, ev.color, ev.count, 5.8 * ev.scale);
      this.spawnParticles(ev.pos, 0xfef08a, Math.ceil(ev.count * 0.4), 4.6 * ev.scale);
      this.spawnShockwave(ev.pos, ev.color, 1.65 * ev.scale, 0.48);
      if (ev.scale >= 1.1) {
        this.spawnFireball(ev.pos, ev.color, 1.15 * ev.scale, 0.42);
        this.spawnShockwave(ev.pos, 0xfef08a, 1.15 * ev.scale, 0.32);
      }
      if (ev.debris || ev.scale >= 1.2) {
        this.spawnDebris(ev.pos, ev.color, Math.min(14, Math.round(5 + ev.scale * 4)), 5.8 * Math.min(1.6, ev.scale));
      }
      this.triggerFlashLight(ev.pos, ev.color, 26 * ev.scale, 0.36);
    } else if (ev.kind === 'mine_blast') {
      this.spawnFireball(ev.pos, 0xf59e0b, 2.1, 0.5);
      this.spawnDebris(ev.pos, 0xf97316, 12, 7.2);
      this.spawnParticles(ev.pos, 0xf59e0b, 40, 7.6);
      this.spawnParticles(ev.pos, 0xf43f5e, 22, 5.8);
      this.spawnShockwave(ev.pos, 0xf59e0b, 3.8, 0.62);
      this.spawnShockwave(ev.pos, 0xf43f5e, 2.4, 0.45);
      this.triggerFlashLight(ev.pos, 0xf59e0b, 38, 0.5);
    } else if (ev.kind === 'shockwave') {
      this.spawnShockwave(ev.pos, ev.color, ev.radius, 0.65);
    } else if (ev.kind === 'sonar') {
      this.spawnShockwave(ev.pos, 0x22d3ee, ev.radius * 1.45, 0.78);
      this.spawnShockwave(ev.pos, 0xffffff, ev.radius * 0.9, 0.48);
      this.spawnParticles(ev.pos, 0x22d3ee, 18, 3.6);
      this.triggerFlashLight(ev.pos, 0x22d3ee, 18, 0.35);
    } else if (ev.kind === 'strike') {
      const sky: [number, number, number] = [ev.pos[0], ev.pos[1] + 17, ev.pos[2]];
      this.spawnBeam(sky, ev.pos, 0xffffff, ev.hit ? 0.14 : 0.06, 0.34);
      this.spawnBeam(sky, ev.pos, ev.hit ? 0xf43f5e : 0x38bdf8, ev.hit ? 0.4 : 0.18, 0.42);
      this.spawnParticles(ev.pos, ev.hit ? 0xf43f5e : 0x64748b, ev.hit ? 42 : 14, ev.hit ? 7.2 : 3.2);
      this.spawnShockwave(ev.pos, ev.hit ? 0xf43f5e : 0x38bdf8, ev.hit ? 2.9 : 1.25, 0.54);
      if (ev.hit) {
        this.spawnFireball(ev.pos, 0xf43f5e, 1.95, 0.48);
        this.spawnShockwave(ev.pos, 0xfbbf24, 1.9, 0.36);
        this.spawnDebris(ev.pos, 0xf97316, 11, 7.0);
      }
      this.triggerFlashLight(ev.pos, ev.hit ? 0xf43f5e : 0x38bdf8, ev.hit ? 38 : 14, 0.44);
    } else if (ev.kind === 'barrage') {
      for (const p of ev.positions) {
        const sky: [number, number, number] = [p[0] + (Math.random() - 0.5) * 1.2, p[1] + 16, p[2]];
        this.spawnBeam(sky, p, 0xffffff, 0.08, 0.26);
        this.spawnBeam(sky, p, 0xe879f9, 0.24, 0.34);
        this.spawnParticles(p, 0xe879f9, 14, 5.4);
      }
      if (ev.positions[4]) {
        this.spawnFireball(ev.positions[4], 0xe879f9, 2.2, 0.52);
        this.spawnDebris(ev.positions[4], 0xe879f9, 10, 6.5);
        this.spawnShockwave(ev.positions[4], 0xe879f9, 4.1, 0.65);
        this.triggerFlashLight(ev.positions[4], 0xe879f9, 36, 0.48);
      }
    } else if (ev.kind === 'slam') {
      const col = ev.perfect ? 0xfbbf24 : 0x38bdf8;
      this.spawnShockwave(ev.pos, col, 2.5 * ev.intensity, 0.46);
      this.spawnParticles(ev.pos, col, ev.perfect ? 36 : 20, ev.perfect ? 6.2 : 4.4);
      if (ev.perfect) {
        this.spawnFireball(ev.pos, 0xfbbf24, 1.25, 0.35);
      }
      this.triggerFlashLight(ev.pos, col, ev.perfect ? 30 : 16, 0.34);
    } else if (ev.kind === 'rift_sweep') {
      this.spawnBeam([ev.laneX, 0.7, ev.zStart], [ev.laneX, 0.7, ev.zEnd], 0xffffff, 0.14, 0.5);
      this.spawnBeam([ev.laneX, 0.7, ev.zStart], [ev.laneX, 0.7, ev.zEnd], 0xf43f5e, 0.42, 0.56);
      this.spawnFireball([ev.laneX, 0.7, ev.zEnd], 0xf43f5e, 1.65, 0.42);
      this.spawnDebris([ev.laneX, 0.7, ev.zEnd], 0xf43f5e, 8, 6.0);
      this.spawnParticles([ev.laneX, 0.8, ev.zEnd], 0xf43f5e, 32, 6.2);
      this.triggerFlashLight([ev.laneX, 1.0, ev.zEnd], 0xf43f5e, 32, 0.48);
    } else if (ev.kind === 'shield_pulse') {
      this.spawnShockwave(ev.pos, 0x34d399, 7.6, 0.85);
      this.spawnShockwave(ev.pos, 0x22d3ee, 5.2, 0.6);
      this.spawnParticles(ev.pos, 0x34d399, 36, 6.2);
      this.triggerFlashLight(ev.pos, 0x34d399, 28, 0.5);
    } else if (ev.kind === 'beacon_collect') {
      this.spawnShockwave(ev.pos, 0x34d399, 2.2, 0.5);
      this.spawnParticles(ev.pos, 0xfde047, 24, 5.0);
    } else if (ev.kind === 'stasis_cast') {
      this.spawnShockwave(ev.pos, 0x38bdf8, 3.8, 0.65);
      this.spawnParticles(ev.pos, 0x7dd3fc, 28, 4.6);
      this.triggerFlashLight(ev.pos, 0x38bdf8, 24, 0.45);
    } else if (ev.kind === 'barrier_cast') {
      this.spawnShockwave(ev.pos, 0x2dd4bf, 2.4, 0.55);
      this.spawnParticles(ev.pos, 0x2dd4bf, 24, 4.4);
      this.triggerFlashLight(ev.pos, 0x2dd4bf, 24, 0.4);
    } else if (ev.kind === 'sovereign_nova') {
      // Triple cascading supernova shockwaves + volumetric plasma dome + orbital zenith pillar + debris fountain!
      const sky: [number, number, number] = [ev.pos[0], ev.pos[1] + 24, ev.pos[2]];
      this.spawnBeam(ev.pos, sky, 0xffffff, 0.42, 0.66);
      this.spawnBeam(ev.pos, sky, 0xfbbf24, 0.95, 0.8);
      this.spawnFireball(ev.pos, 0xfbbf24, 4.2, 0.72);
      this.spawnDebris(ev.pos, 0xfbbf24, 16, 9.2);
      this.spawnShockwave(ev.pos, 0xfbbf24, 14.0, 0.96);
      this.spawnShockwave(ev.pos, 0x22d3ee, 10.8, 0.8);
      this.spawnShockwave(ev.pos, 0xe879f9, 7.5, 0.64);
      this.spawnParticles(ev.pos, 0xfbbf24, 68, 9.5);
      this.spawnParticles(ev.pos, 0x22d3ee, 48, 7.8);
      this.triggerFlashLight(ev.pos, 0xfbbf24, 60, 0.9);
    } else if (ev.kind === 'chain_arc') {
      // Jagged multi-segment Tesla chain-lightning arcs jumping across targets!
      const pts = ev.points;
      const wCore = ev.crit ? 0.07 : 0.048;
      const wOuter = ev.crit ? 0.19 : 0.13;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const mid1: [number, number, number] = [
          a[0] + (b[0] - a[0]) * 0.34 + (Math.random() - 0.5) * 0.45,
          a[1] + (b[1] - a[1]) * 0.34 + 0.25 + (Math.random() - 0.5) * 0.25,
          a[2] + (b[2] - a[2]) * 0.34 + (Math.random() - 0.5) * 0.45,
        ];
        const mid2: [number, number, number] = [
          a[0] + (b[0] - a[0]) * 0.68 + (Math.random() - 0.5) * 0.45,
          a[1] + (b[1] - a[1]) * 0.68 + 0.22 + (Math.random() - 0.5) * 0.25,
          a[2] + (b[2] - a[2]) * 0.68 + (Math.random() - 0.5) * 0.45,
        ];
        const segs: Array<[[number, number, number], [number, number, number]]> = [
          [a, mid1],
          [mid1, mid2],
          [mid2, b],
        ];
        for (const [s0, s1] of segs) {
          this.spawnBeam(s0, s1, 0xffffff, wCore, 0.19);
          this.spawnBeam(s0, s1, ev.color, wOuter, 0.25);
        }
        this.spawnParticles(b, ev.color, ev.crit ? 14 : 9, 4.2);
        this.spawnParticles(b, 0xffffff, 4, 3.0);
        this.spawnShockwave(b, ev.color, ev.crit ? 1.35 : 0.95, 0.24);
      }
      if (pts.length > 1) {
        this.triggerFlashLight(pts[1], ev.color, ev.crit ? 26 : 18, 0.22);
      }
    } else if (ev.kind === 'ion_column') {
      // Towering Orbital Ion Lance slicing an entire battlefield column!
      const midZ = (ev.zStart + ev.zEnd) * 0.5;
      const skyTop: [number, number, number] = [ev.laneX, 18.5, midZ];
      const groundMid: [number, number, number] = [ev.laneX, 0.7, midZ];
      this.spawnBeam(skyTop, groundMid, 0xffffff, 0.22, 0.44);
      this.spawnBeam(skyTop, groundMid, ev.color, 0.56, 0.54);
      this.spawnBeam([ev.laneX, 0.85, ev.zStart], [ev.laneX, 0.85, ev.zEnd], 0xffffff, 0.18, 0.48);
      this.spawnBeam([ev.laneX, 0.85, ev.zStart], [ev.laneX, 0.85, ev.zEnd], ev.color, 0.48, 0.58);
      for (let i = 0; i < 4; i++) {
        const z = ev.zStart + ((ev.zEnd - ev.zStart) * i) / 3;
        this.spawnShockwave([ev.laneX, 0.6, z], ev.color, 2.2, 0.48);
        this.spawnParticles([ev.laneX, 0.8, z], ev.color, 16, 5.6);
      }
      this.spawnFireball(groundMid, ev.color, 2.3, 0.48);
      this.triggerFlashLight([ev.laneX, 2.0, midZ], ev.color, 44, 0.55);
    }
  }

  private spawnBeam(
    from: [number, number, number],
    to: [number, number, number],
    color: number,
    radius: number,
    duration: number
  ): void {
    this._vecA.set(from[0], from[1], from[2]);
    this._vecB.set(to[0], to[1], to[2]);
    const dist = Math.max(0.05, this._vecA.distanceTo(this._vecB));
    this._vecMid.addVectors(this._vecA, this._vecB).multiplyScalar(0.5);

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.beamGeo, mat);
    mesh.position.copy(this._vecMid);
    mesh.scale.set(radius, dist, radius);
    this._vecB.sub(this._vecA).normalize();
    this._quat.setFromUnitVectors(this._up, this._vecB);
    mesh.quaternion.copy(this._quat);
    this.scene.add(mesh);
    this.beams.push({ mesh, mat, life: duration, maxLife: duration });
  }

  private spawnRailgunMachRings(
    from: [number, number, number],
    to: [number, number, number],
    color: number,
    scaleMult: number
  ): void {
    this._vecA.set(from[0], from[1], from[2]);
    this._vecB.set(to[0], to[1], to[2]);
    const dir = this._vecMid.subVectors(this._vecB, this._vecA).normalize();
    this._quat.setFromUnitVectors(this._up, dir);

    const fracs = [0.12, 0.34, 0.58, 0.82];
    for (let i = 0; i < fracs.length; i++) {
      const f = fracs[i];
      const mat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xffffff : color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.position.set(
        from[0] + (to[0] - from[0]) * f,
        from[1] + (to[1] - from[1]) * f,
        from[2] + (to[2] - from[2]) * f
      );
      mesh.quaternion.copy(this._quat);
      mesh.scale.setScalar(0.18);
      this.scene.add(mesh);
      this.shockwaves.push({
        mesh,
        mat,
        life: 0.28 + i * 0.03,
        maxLife: 0.28 + i * 0.03,
        maxRadius: (0.72 + (1 - f) * 0.32) * scaleMult,
        oriented: true,
      });
    }
  }

  private spawnFireball(pos: [number, number, number], colorHex: number, maxScale: number, duration: number): void {
    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMesh = new THREE.Mesh(this.fireballGeo, outerMat);
    const innerMesh = new THREE.Mesh(this.fireballGeo, innerMat);
    outerMesh.position.set(pos[0], pos[1] + 0.15, pos[2]);
    innerMesh.position.set(pos[0], pos[1] + 0.15, pos[2]);
    outerMesh.scale.setScalar(0.2);
    innerMesh.scale.setScalar(0.12);
    outerMesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    this.scene.add(outerMesh, innerMesh);
    this.fireballs.push({ outerMesh, outerMat, innerMesh, innerMat, life: duration, maxLife: duration, maxScale });
  }

  private spawnDebris(pos: [number, number, number], colorHex: number, count: number, speed: number): void {
    // Cap total simultaneous physical debris shards for smooth 60fps
    if (this.debris.length > 70) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: colorHex,
        emissiveIntensity: 1.85,
        metalness: 0.8,
        roughness: 0.28,
      });
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(
        pos[0] + (Math.random() - 0.5) * 0.35,
        pos[1] + 0.2 + Math.random() * 0.25,
        pos[2] + (Math.random() - 0.5) * 0.35
      );
      const baseScale = 0.65 + Math.random() * 0.95;
      mesh.scale.set(baseScale * 1.2, baseScale * 0.55, baseScale * 0.9);
      const theta = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      this.scene.add(mesh);
      this.debris.push({
        mesh,
        mat,
        vx: Math.cos(theta) * spd,
        vy: (0.55 + Math.random() * 0.85) * speed * 0.72,
        vz: Math.sin(theta) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        life: 0.75 + Math.random() * 0.55,
        maxLife: 1.3,
        baseScale,
      });
    }
  }

  private spawnShockwave(pos: [number, number, number], color: number, maxRadius: number, duration: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(pos[0], pos[1] + 0.12, pos[2]);
    mesh.scale.setScalar(0.2);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, mat, life: duration, maxLife: duration, maxRadius });
  }

  private spawnParticles(pos: [number, number, number], colorHex: number, count: number, speed: number): void {
    this._color.setHex(colorHex);
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.alive) continue;
      p.alive = true;
      p.x = pos[0];
      p.y = pos[1];
      p.z = pos[2];
      const theta = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      p.vx = Math.cos(theta) * spd;
      p.vy = (0.4 + Math.random() * 0.9) * speed * 0.65;
      p.vz = Math.sin(theta) * spd;
      p.maxLife = 0.35 + Math.random() * 0.45;
      p.life = p.maxLife;
      p.r = this._color.r;
      p.g = this._color.g;
      p.b = this._color.b;
      spawned++;
    }
  }

  private updateVfx(dt: number): void {
    for (const fl of this.flashLights) {
      if (fl.life > 0) {
        fl.life = Math.max(0, fl.life - dt);
        fl.light.intensity = fl.peakIntensity * (fl.life / fl.maxLife);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt / pr.duration;
      if (pr.t >= 1) {
        const hitPos: [number, number, number] = [pr.to.x, pr.to.y, pr.to.z];
        this.spawnParticles(hitPos, pr.color, pr.splash ? 22 : 10, pr.crit ? 5.6 : 4.6);
        this.spawnParticles(hitPos, 0xfef08a, pr.splash ? 10 : 4, 3.8);
        if (pr.splash) {
          this.spawnFireball(hitPos, pr.color, pr.crit ? 1.65 : 1.3, 0.38);
          this.spawnShockwave(hitPos, pr.color, pr.crit ? 2.4 : 1.95, 0.42);
          this.spawnShockwave(hitPos, 0xfef08a, 1.15, 0.26);
          this.spawnDebris(hitPos, pr.color, pr.crit ? 8 : 5, 5.2);
          this.triggerFlashLight(hitPos, pr.color, pr.crit ? 24 : 18, 0.28);
        }
        this.scene.remove(pr.mesh, pr.coronaMesh);
        pr.mat.dispose();
        pr.coronaMat.dispose();
        this.projectiles.splice(i, 1);
      } else {
        this._vecA.lerpVectors(pr.from, pr.to, pr.t);
        this._vecA.y += Math.sin(pr.t * Math.PI) * pr.arc;
        pr.mesh.position.copy(this._vecA);
        pr.coronaMesh.position.copy(this._vecA);
        const pulse = 1.6 + Math.sin(pr.t * 28) * 0.3;
        pr.coronaMesh.scale.setScalar(pr.crit ? pulse * 1.25 : pulse);
        this.spawnParticles([this._vecA.x, this._vecA.y, this._vecA.z], pr.color, 2, 1.1);
        if (Math.random() < 0.5) {
          this.spawnParticles([this._vecA.x, this._vecA.y, this._vecA.z], 0xfef08a, 1, 0.8);
        }
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mat.dispose();
        this.beams.splice(i, 1);
      } else {
        b.mat.opacity = b.life / b.maxLife;
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        const s = 0.25 + progress * sw.maxRadius;
        if (sw.oriented) {
          sw.mesh.scale.set(s, s, s);
        } else {
          sw.mesh.scale.set(s, 1, s);
        }
        sw.mat.opacity = (1 - progress) * 0.85;
      }
    }

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.life -= dt;
      if (fb.life <= 0) {
        this.scene.remove(fb.outerMesh, fb.innerMesh);
        fb.outerMat.dispose();
        fb.innerMat.dispose();
        this.fireballs.splice(i, 1);
      } else {
        const p = 1 - fb.life / fb.maxLife;
        const easeOut = 1 - Math.pow(1 - p, 2.4);
        const outerS = 0.2 + easeOut * fb.maxScale;
        const innerS = 0.14 + easeOut * fb.maxScale * 0.62;
        fb.outerMesh.scale.setScalar(outerS);
        fb.innerMesh.scale.setScalar(innerS);
        fb.outerMesh.rotation.y += dt * 2.8;
        fb.innerMesh.rotation.x -= dt * 3.4;
        fb.outerMat.opacity = (1 - p) * 0.72;
        fb.innerMat.opacity = Math.max(0, (1 - p * 1.35) * 0.95);
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        d.mat.dispose();
        this.debris.splice(i, 1);
      } else {
        d.vy -= 14.5 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        if (d.mesh.position.y < 0.08) {
          d.mesh.position.y = 0.08;
          d.vy = Math.abs(d.vy) * 0.42;
          d.vx *= 0.72;
          d.vz *= 0.72;
        }
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        d.mesh.rotation.z += d.rz * dt;
        const fade = Math.min(1, d.life / 0.35);
        d.mesh.scale.set(d.baseScale * 1.2 * fade, d.baseScale * 0.55 * fade, d.baseScale * 0.9 * fade);
        d.mat.emissiveIntensity = 1.9 * fade;
      }
    }

    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.alive) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        this.particlePositions[i * 3 + 1] = -999;
      } else {
        p.vy -= 9.2 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = p.life / p.maxLife;
        this.particlePositions[i * 3] = p.x;
        this.particlePositions[i * 3 + 1] = p.y;
        this.particlePositions[i * 3 + 2] = p.z;
        this.particleColors[i * 3] = p.r * fade;
        this.particleColors[i * 3 + 1] = p.g * fade;
        this.particleColors[i * 3 + 2] = p.b * fade;
      }
    }
    if (dirty) {
      this.particleGeo.attributes.position.needsUpdate = true;
      this.particleGeo.attributes.color.needsUpdate = true;
    }
  }

  private syncOverlayElements(): void {
    if (!this.calloutLayer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    const activeCalloutIds = new Set<number>();
    for (const c of this.engine.callouts) {
      activeCalloutIds.add(c.id);
      this._vecA.set(c.worldX, c.worldY, c.worldZ);
      this._vecA.project(this.camera);

      let el = this.calloutEls.get(c.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'qf-score-float pointer-events-none absolute font-display font-bold tracking-wider whitespace-nowrap';
        el.style.color = c.color;
        el.style.textShadow = '0 2px 10px rgba(0,0,0,0.92)';
        el.innerHTML = c.subtext
          ? `<div class="text-sm font-mono-num leading-none">${c.text}</div><div class="text-[10px] uppercase tracking-widest opacity-95 mt-0.5">${c.subtext}</div>`
          : `<div class="text-sm font-mono-num leading-none">${c.text}</div>`;
        this.calloutLayer.appendChild(el);
        this.calloutEls.set(c.id, el);
      }

      if (this._vecA.z > 1) {
        el.style.display = 'none';
      } else {
        el.style.display = 'block';
        el.style.left = `${(this._vecA.x * 0.5 + 0.5) * width}px`;
        el.style.top = `${(-this._vecA.y * 0.5 + 0.5) * height}px`;
      }
    }
    for (const [id, el] of this.calloutEls.entries()) {
      if (!activeCalloutIds.has(id)) {
        el.remove();
        this.calloutEls.delete(id);
      }
    }

    const activeBars = new Set<string>();
    const updateBar = (id: string, wx: number, wy: number, wz: number, pct: number, color: string, shieldPct = 0) => {
      activeBars.add(id);
      this._vecA.set(wx, wy, wz);
      this._vecA.project(this.camera);
      let el = this.hpBarEls.get(id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex flex-col gap-0.5';
        el.innerHTML = `<div data-shield-wrap class="hidden h-1 w-12 overflow-hidden rounded-xs bg-slate-950/90"><div data-shield class="h-full bg-fuchsia-400"></div></div><div class="h-1.5 w-12 overflow-hidden rounded-xs border border-black/80 bg-slate-950/90"><div data-fill class="h-full"></div></div>`;
        this.calloutLayer!.appendChild(el);
        this.hpBarEls.set(id, el);
      }
      if (this._vecA.z > 1 || this.engine.screen !== 'playing') {
        el.style.display = 'none';
      } else {
        el.style.display = 'flex';
        el.style.left = `${(this._vecA.x * 0.5 + 0.5) * width}px`;
        el.style.top = `${(-this._vecA.y * 0.5 + 0.5) * height}px`;
        const fill = el.querySelector('[data-fill]') as HTMLDivElement | null;
        if (fill) {
          fill.style.width = `${Math.max(4, Math.min(100, Math.round(pct * 100)))}%`;
          fill.style.backgroundColor = color;
        }
        const sWrap = el.querySelector('[data-shield-wrap]') as HTMLDivElement | null;
        const sFill = el.querySelector('[data-shield]') as HTMLDivElement | null;
        if (sWrap && sFill) {
          if (shieldPct > 0.01) {
            sWrap.classList.remove('hidden');
            sFill.style.width = `${Math.max(4, Math.min(100, Math.round(shieldPct * 100)))}%`;
          } else {
            sWrap.classList.add('hidden');
          }
        }
      }
    };

    for (const c of this.engine.creeps) {
      if (c.type === 'boss' || c.type === 'siege' || c.vulnTimer > 0 || c.shield > 0) {
        const [wx, , wz] = gridToWorld('player', c.x, c.z, 0);
        const col = c.vulnTimer > 0 ? '#fbbf24' : c.type === 'boss' ? '#f43f5e' : '#fb923c';
        updateBar(
          c.id,
          wx,
          c.type === 'boss' ? 2.15 : 1.55,
          wz,
          c.hp / c.maxHp,
          col,
          c.maxShield > 0 ? c.shield / c.maxShield : 0
        );
      }
    }
    for (const obs of this.engine.obstacles) {
      if (obs.kind === 'asteroid' && obs.telegraph <= 0) {
        const [wx, , wz] = gridToWorld('player', obs.x, obs.z, 0);
        updateBar(obs.id, wx, 2.25, wz, obs.hp / obs.maxHp, '#f59e0b');
      }
    }

    for (const [id, el] of this.hpBarEls.entries()) {
      if (!activeBars.has(id)) {
        el.remove();
        this.hpBarEls.delete(id);
      }
    }
  }

  private raycastBoardTile(clientX: number, clientY: number): { board: 'player' | 'enemy'; x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._pointerNdc, this.camera);

    const hits = this._raycaster.intersectObjects([this.hitPlanePlayer, this.hitPlaneEnemy], false);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const board = hit.object.userData.board as 'player' | 'enemy';
    const baseZ = board === 'player' ? PLAYER_BOARD_Z : ENEMY_BOARD_Z;
    const half = (GRID_SIZE - 1) * 0.5;
    const gx = Math.round(hit.point.x / TILE_STEP + half);
    const gz = Math.round((hit.point.z - baseZ) / TILE_STEP + half);

    if (gx < 0 || gx >= GRID_SIZE || gz < 0 || gz >= GRID_SIZE) return null;
    return { board, x: gx, z: gz };
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.engine.screen !== 'playing') {
      this.engine.hoveredTile = null;
      return;
    }
    this.engine.hoveredTile = this.raycastBoardTile(e.clientX, e.clientY);
  }

  private onPointerDown(e: PointerEvent): void {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  private onPointerUp(e: PointerEvent): void {
    if (e.button !== 0 || this.engine.screen !== 'playing') return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 8) return;

    const hit = this.raycastBoardTile(e.clientX, e.clientY);
    if (hit) {
      this.engine.handleTileClick(hit.board, hit.x, hit.z);
    }
  }

  private onResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) this.composer.setSize(width, height);
    if (this.bloomPass) this.bloomPass.resolution.set(width, height);
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUpBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenuBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);

    for (const el of this.calloutEls.values()) el.remove();
    this.calloutEls.clear();
    for (const el of this.hpBarEls.values()) el.remove();
    this.hpBarEls.clear();

    if (this.nebulaTex) this.nebulaTex.dispose();
    this.controls.dispose();
    this.envRenderTarget.dispose();
    this.textures.dispose();
    this.models.dispose();
    for (const d of this.debris) {
      this.scene.remove(d.mesh);
      d.mat.dispose();
    }
    this.debris = [];
    for (const fb of this.fireballs) {
      this.scene.remove(fb.outerMesh, fb.innerMesh);
      fb.outerMat.dispose();
      fb.innerMat.dispose();
    }
    this.fireballs = [];
    for (const pr of this.projectiles) {
      this.scene.remove(pr.mesh, pr.coronaMesh);
      pr.mat.dispose();
      pr.coronaMat.dispose();
    }
    this.projectiles = [];

    this.beamGeo.dispose();
    this.projGeo.dispose();
    this.ringGeo.dispose();
    this.debrisGeo.dispose();
    this.fireballGeo.dispose();
    this.particleGeo.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
