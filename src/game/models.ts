import * as THREE from 'three';
import { EnemyCreepType, ObstacleKind, SHIP_SPECS, ShipType } from './types';

export interface ModelFactory {
  createAlliedShip: (type: ShipType) => THREE.Group;
  createEnemyCreep: (type: EnemyCreepType) => THREE.Group;
  createObstacleMesh: (kind: ObstacleKind) => THREE.Group;
  dispose: () => void;
}

export function createModelFactory(
  hullTexture: THREE.Texture,
  asteroidTexture: THREE.Texture
): ModelFactory {
  const sharedGeos: THREE.BufferGeometry[] = [];
  const sharedMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };

  // High-contrast PBR material library (matte dark titanium, brushed alloy, clearcoat glass, emissive weapon coils)
  const hullDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162238,
      map: hullTexture,
      roughness: 0.58,
      metalness: 0.68,
    })
  );
  const hullLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa2c4e8,
      map: hullTexture,
      roughness: 0.24,
      metalness: 0.86,
    })
  );
  const gunmetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: hullTexture,
      roughness: 0.28,
      metalness: 0.92,
    })
  );
  const canopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  const thrusterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const enemyThrusterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const muzzleCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const damageFireMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const enemyArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x220f21,
      map: hullTexture,
      roughness: 0.54,
      metalness: 0.68,
    })
  );
  const enemyTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.65,
      roughness: 0.18,
      metalness: 0.35,
    })
  );
  const enemyOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const asteroidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a32,
      map: asteroidTexture,
      emissive: 0x9a3412,
      emissiveIntensity: 0.68,
      roughness: 0.84,
      metalness: 0.16,
      flatShading: true,
    })
  );
  const beaconGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.6,
      roughness: 0.16,
      metalness: 0.78,
    })
  );
  const empVioletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.3,
      transparent: true,
      opacity: 0.78,
    })
  );
  const shieldDomeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.24,
      wireframe: true,
    })
  );
  const enemyShieldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.3,
      wireframe: true,
    })
  );

  const glowMatByHex = new Map<number, THREE.MeshStandardMaterial>();
  const getGlowMat = (hex: number): THREE.MeshStandardMaterial => {
    let m = glowMatByHex.get(hex);
    if (!m) {
      m = trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 1.85,
          roughness: 0.16,
          metalness: 0.25,
        })
      );
      glowMatByHex.set(hex, m);
    }
    return m;
  };

  // Shared high-definition primitives
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.5, 1, 8));
  const octGeo = trackGeo(new THREE.OctahedronGeometry(0.5, 0));
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.5, 10, 10));
  const torusGeo = trackGeo(new THREE.TorusGeometry(0.5, 0.065, 8, 28));
  const shieldGeo = trackGeo(new THREE.IcosahedronGeometry(0.68, 1));
  const asteroidRockGeo = trackGeo(new THREE.DodecahedronGeometry(0.52, 0));

  const addPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    scale: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    castShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = castShadow;
    m.receiveShadow = castShadow;
    parent.add(m);
    return m;
  };

  const createAlliedShip = (type: ShipType): THREE.Group => {
    const root = new THREE.Group();
    const glowMat = getGlowMat(SHIP_SPECS[type].hex);

    // Armored magnetic docking pedestal grounded cleanly at y = 0
    addPart(root, cylGeo, hullDarkMat, [0, 0.05, 0], [0.78, 0.1, 0.78]);
    addPart(root, torusGeo, glowMat, [0, 0.11, 0], [0.8, 0.8, 0.8], [Math.PI / 2, 0, 0], false);

    const body = new THREE.Group();
    body.name = 'shipBody';
    root.add(body);

    const muzzleGroup = new THREE.Group();
    muzzleGroup.name = 'muzzleFlash';
    muzzleGroup.visible = false;
    body.add(muzzleGroup);

    const thrusterGroup = new THREE.Group();
    thrusterGroup.name = 'thruster';
    body.add(thrusterGroup);

    if (type === 'core') {
      // Sovereign Carrier Flagship: armored command citadel + dual Harmonic Pulse cannons + twin gyro rings
      addPart(body, cylGeo, hullDarkMat, [0, 0.34, 0], [0.98, 0.34, 0.98]);
      addPart(body, boxGeo, hullLightMat, [0, 0.56, 0.04], [0.7, 0.22, 0.92]);
      addPart(body, boxGeo, hullDarkMat, [-0.46, 0.44, 0.06], [0.24, 0.18, 0.78]);
      addPart(body, boxGeo, hullDarkMat, [0.46, 0.44, 0.06], [0.24, 0.18, 0.78]);
      // Twin Harmonic Pulse Emitter Barrels
      addPart(body, cylGeo, gunmetalMat, [-0.44, 0.48, 0.48], [0.09, 0.44, 0.09], [Math.PI / 2, 0, 0]);
      addPart(body, cylGeo, gunmetalMat, [0.44, 0.48, 0.48], [0.09, 0.44, 0.09], [Math.PI / 2, 0, 0]);
      addPart(body, torusGeo, glowMat, [-0.44, 0.48, 0.56], [0.16, 0.16, 0.16], [0, 0, 0], false);
      addPart(body, torusGeo, glowMat, [0.44, 0.48, 0.56], [0.16, 0.16, 0.16], [0, 0, 0], false);
      // Central Sovereign Reactor Crystal
      addPart(body, octGeo, canopyMat, [0, 0.8, 0], [0.48, 0.48, 0.48]);
      // Rear Thrusters
      addPart(thrusterGroup, coneGeo, thrusterMat, [-0.44, 0.44, -0.46], [0.16, 0.32, 0.16], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0.44, 0.44, -0.46], [0.16, 0.32, 0.16], [-Math.PI / 2, 0, 0], false);
      // Muzzle flash orbs
      addPart(muzzleGroup, sphereGeo, muzzleCoreMat, [-0.44, 0.48, 0.74], [0.24, 0.24, 0.45], [0, 0, 0], false);
      addPart(muzzleGroup, sphereGeo, muzzleCoreMat, [0.44, 0.48, 0.74], [0.24, 0.24, 0.45], [0, 0, 0], false);

      const holoRing = addPart(body, torusGeo, glowMat, [0, 0.86, 0], [1.14, 1.14, 1.14], [Math.PI / 2.4, 0.2, 0], false);
      holoRing.name = 'spinRing';
    } else if (type === 'interceptor') {
      // Pulse Interceptor: swept wings + twin rotary pulse cannons with glowing barrels & dual afterburners
      addPart(body, coneGeo, hullLightMat, [0, 0.42, 0.12], [0.44, 0.94, 0.34], [Math.PI / 2, 0, 0]);
      addPart(body, boxGeo, hullDarkMat, [-0.36, 0.38, -0.04], [0.5, 0.07, 0.36], [0, 0.28, -0.14]);
      addPart(body, boxGeo, hullDarkMat, [0.36, 0.38, -0.04], [0.5, 0.07, 0.36], [0, -0.28, 0.14]);
      // Wing-mounted Twin Pulse Cannons
      addPart(body, cylGeo, gunmetalMat, [-0.32, 0.4, 0.34], [0.065, 0.48, 0.065], [Math.PI / 2, 0, 0]);
      addPart(body, cylGeo, gunmetalMat, [0.32, 0.4, 0.34], [0.065, 0.48, 0.065], [Math.PI / 2, 0, 0]);
      addPart(body, cylGeo, glowMat, [-0.32, 0.4, 0.56], [0.075, 0.1, 0.075], [Math.PI / 2, 0, 0], false);
      addPart(body, cylGeo, glowMat, [0.32, 0.4, 0.56], [0.075, 0.1, 0.075], [Math.PI / 2, 0, 0], false);
      addPart(body, boxGeo, canopyMat, [0, 0.5, 0.1], [0.18, 0.12, 0.36]);
      // Dual Afterburner Plumes
      addPart(thrusterGroup, coneGeo, thrusterMat, [-0.14, 0.38, -0.46], [0.13, 0.34, 0.13], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0.14, 0.38, -0.46], [0.13, 0.34, 0.13], [-Math.PI / 2, 0, 0], false);
      // Twin Muzzle Flashes
      addPart(muzzleGroup, coneGeo, muzzleCoreMat, [-0.32, 0.4, 0.72], [0.18, 0.38, 0.18], [Math.PI / 2, 0, 0], false);
      addPart(muzzleGroup, coneGeo, muzzleCoreMat, [0.32, 0.4, 0.72], [0.18, 0.38, 0.18], [Math.PI / 2, 0, 0], false);
    } else if (type === 'frigate') {
      // Railgun Frigate: elongated electromagnetic twin-rail accelerator with 4 glowing induction coil rings!
      addPart(body, boxGeo, hullDarkMat, [0, 0.4, -0.08], [0.58, 0.28, 0.78]);
      addPart(body, boxGeo, hullLightMat, [0, 0.58, -0.14], [0.38, 0.18, 0.46]);
      // Parallel Heavy Electromagnetic Rails
      addPart(body, boxGeo, gunmetalMat, [-0.14, 0.48, 0.44], [0.08, 0.11, 0.88]);
      addPart(body, boxGeo, gunmetalMat, [0.14, 0.48, 0.44], [0.08, 0.11, 0.88]);
      // Glowing Plasma Channel between rails
      addPart(body, boxGeo, glowMat, [0, 0.48, 0.46], [0.08, 0.055, 0.82], [0, 0, 0], false);
      // 4 Magnetic Induction Accelerator Coils along barrel
      for (const zCoil of [0.18, 0.38, 0.58, 0.76]) {
        addPart(body, torusGeo, glowMat, [0, 0.48, zCoil], [0.24, 0.24, 0.24], [0, 0, 0], false);
      }
      addPart(body, boxGeo, canopyMat, [0, 0.62, 0.0], [0.28, 0.1, 0.22]);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0, 0.38, -0.58], [0.24, 0.38, 0.24], [-Math.PI / 2, 0, 0], false);
      // Blazing Railgun Muzzle Cone
      addPart(muzzleGroup, coneGeo, muzzleCoreMat, [0, 0.48, 1.02], [0.32, 0.62, 0.32], [Math.PI / 2, 0, 0], false);
      addPart(muzzleGroup, torusGeo, glowMat, [0, 0.48, 0.92], [0.46, 0.46, 0.46], [0, 0, 0], false);
    } else if (type === 'cruiser') {
      // Plasma Cruiser: heavy tri-fin artillery hull + elevated glowing plasma mortar containment cannon!
      addPart(body, cylGeo, hullDarkMat, [0, 0.42, -0.02], [0.54, 0.86, 0.54], [Math.PI / 2, 0, 0]);
      addPart(body, boxGeo, hullLightMat, [-0.4, 0.42, -0.04], [0.36, 0.08, 0.54], [0, 0.15, -0.25]);
      addPart(body, boxGeo, hullLightMat, [0.4, 0.42, -0.04], [0.36, 0.08, 0.54], [0, -0.15, 0.25]);
      addPart(body, boxGeo, hullLightMat, [0, 0.7, -0.14], [0.08, 0.34, 0.44]);
      // Elevated Angled Plasma Mortar Tube + Containment Rings
      addPart(body, cylGeo, gunmetalMat, [0, 0.58, 0.26], [0.22, 0.52, 0.22], [Math.PI / 2.6, 0, 0]);
      addPart(body, torusGeo, glowMat, [0, 0.64, 0.44], [0.34, 0.34, 0.34], [-0.32, 0, 0], false);
      const mortarCore = addPart(body, sphereGeo, glowMat, [0, 0.66, 0.48], [0.24, 0.24, 0.24], [0, 0, 0], false);
      mortarCore.name = 'spinRing';
      addPart(body, torusGeo, glowMat, [0, 0.42, 0.12], [0.64, 0.64, 0.64], [0, 0, 0], false);
      addPart(body, boxGeo, canopyMat, [0, 0.56, 0.02], [0.22, 0.12, 0.28]);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0, 0.42, -0.58], [0.24, 0.36, 0.24], [-Math.PI / 2, 0, 0], false);
      addPart(muzzleGroup, sphereGeo, muzzleCoreMat, [0, 0.74, 0.64], [0.42, 0.42, 0.42], [0, 0, 0], false);
    } else if (type === 'corsair') {
      // Phase Corsair: stealth blades + twin crystalline Cryo-Disruptor Lance projectors
      addPart(body, octGeo, hullDarkMat, [0, 0.48, 0.02], [0.52, 0.26, 0.92]);
      addPart(body, boxGeo, hullLightMat, [-0.42, 0.48, 0.12], [0.56, 0.07, 0.26], [0, -0.52, 0.18]);
      addPart(body, boxGeo, hullLightMat, [0.42, 0.48, 0.12], [0.56, 0.07, 0.26], [0, 0.52, -0.18]);
      // Twin Cryo-Disruptor Lance Prongs
      addPart(body, coneGeo, glowMat, [-0.52, 0.46, 0.44], [0.11, 0.52, 0.11], [Math.PI / 2, 0, 0], false);
      addPart(body, coneGeo, glowMat, [0.52, 0.46, 0.44], [0.11, 0.52, 0.11], [Math.PI / 2, 0, 0], false);
      addPart(body, boxGeo, gunmetalMat, [-0.52, 0.46, 0.14], [0.1, 0.09, 0.34]);
      addPart(body, boxGeo, gunmetalMat, [0.52, 0.46, 0.14], [0.1, 0.09, 0.34]);
      addPart(body, boxGeo, canopyMat, [0, 0.58, 0.14], [0.22, 0.1, 0.38]);
      addPart(thrusterGroup, coneGeo, thrusterMat, [-0.16, 0.46, -0.52], [0.12, 0.32, 0.12], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0.16, 0.46, -0.52], [0.12, 0.32, 0.12], [-Math.PI / 2, 0, 0], false);
      addPart(muzzleGroup, octGeo, muzzleCoreMat, [-0.52, 0.46, 0.72], [0.22, 0.22, 0.44], [0, 0, 0], false);
      addPart(muzzleGroup, octGeo, muzzleCoreMat, [0.52, 0.46, 0.72], [0.22, 0.22, 0.44], [0, 0, 0], false);
    } else if (type === 'arc_weaver') {
      // Tesla Arc Destroyer: diamond catamaran hull + twin elevated Tesla induction coils + spinning plasma ring
      addPart(body, boxGeo, hullDarkMat, [0, 0.4, -0.02], [0.68, 0.24, 0.88]);
      addPart(body, boxGeo, hullLightMat, [-0.42, 0.42, 0.08], [0.22, 0.16, 0.76], [0, 0.12, 0]);
      addPart(body, boxGeo, hullLightMat, [0.42, 0.42, 0.08], [0.22, 0.16, 0.76], [0, -0.12, 0]);
      // Twin Forward Tesla Arc Pylons with stacked induction rings
      addPart(body, cylGeo, gunmetalMat, [-0.36, 0.62, 0.34], [0.1, 0.48, 0.1]);
      addPart(body, cylGeo, gunmetalMat, [0.36, 0.62, 0.34], [0.1, 0.48, 0.1]);
      addPart(body, torusGeo, glowMat, [-0.36, 0.56, 0.34], [0.24, 0.24, 0.24], [Math.PI / 2, 0, 0], false);
      addPart(body, torusGeo, glowMat, [-0.36, 0.72, 0.34], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0], false);
      addPart(body, torusGeo, glowMat, [0.36, 0.56, 0.34], [0.24, 0.24, 0.24], [Math.PI / 2, 0, 0], false);
      addPart(body, torusGeo, glowMat, [0.36, 0.72, 0.34], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0], false);
      addPart(body, sphereGeo, glowMat, [-0.36, 0.88, 0.34], [0.16, 0.16, 0.16], [0, 0, 0], false);
      addPart(body, sphereGeo, glowMat, [0.36, 0.88, 0.34], [0.16, 0.16, 0.16], [0, 0, 0], false);
      // Central Spinning Capacitor Ring & Canopy
      const arcRing = addPart(body, torusGeo, glowMat, [0, 0.74, 0.02], [0.58, 0.58, 0.58], [Math.PI / 2.3, 0.2, 0], false);
      arcRing.name = 'spinRing';
      addPart(body, octGeo, canopyMat, [0, 0.62, 0.06], [0.26, 0.22, 0.38]);
      // Twin Afterburners
      addPart(thrusterGroup, coneGeo, thrusterMat, [-0.24, 0.38, -0.56], [0.15, 0.34, 0.15], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0.24, 0.38, -0.56], [0.15, 0.34, 0.15], [-Math.PI / 2, 0, 0], false);
      // Blazing Arc Discharge Muzzle Orbs
      addPart(muzzleGroup, sphereGeo, muzzleCoreMat, [-0.36, 0.88, 0.44], [0.3, 0.3, 0.3], [0, 0, 0], false);
      addPart(muzzleGroup, sphereGeo, muzzleCoreMat, [0.36, 0.88, 0.44], [0.3, 0.3, 0.3], [0, 0, 0], false);
    } else {
      // Valkyrie Dreadnought: armored capital hull + twin heavy Quantum Annihilators + rotating dorsal Auto-Flak Turret!
      addPart(body, boxGeo, hullDarkMat, [0, 0.44, 0], [0.8, 0.36, 1.02]);
      addPart(body, boxGeo, hullLightMat, [-0.48, 0.46, -0.06], [0.26, 0.26, 0.88]);
      addPart(body, boxGeo, hullLightMat, [0.48, 0.46, -0.06], [0.26, 0.26, 0.88]);
      addPart(body, boxGeo, hullLightMat, [0, 0.68, -0.14], [0.44, 0.22, 0.54]);
      // Twin Heavy Capital Annihilator Cannons with Muzzle Brakes
      addPart(body, cylGeo, gunmetalMat, [-0.28, 0.56, 0.52], [0.13, 0.78, 0.13], [Math.PI / 2, 0, 0]);
      addPart(body, cylGeo, gunmetalMat, [0.28, 0.56, 0.52], [0.13, 0.78, 0.13], [Math.PI / 2, 0, 0]);
      addPart(body, torusGeo, glowMat, [-0.28, 0.56, 0.76], [0.22, 0.22, 0.22], [0, 0, 0], false);
      addPart(body, torusGeo, glowMat, [0.28, 0.56, 0.76], [0.22, 0.22, 0.22], [0, 0, 0], false);
      // Dorsal Auto-Flak Quad Turret
      const flakTurret = new THREE.Group();
      flakTurret.name = 'flakTurret';
      flakTurret.position.set(0, 0.84, -0.14);
      addPart(flakTurret, cylGeo, gunmetalMat, [0, 0, 0], [0.22, 0.12, 0.22]);
      addPart(flakTurret, cylGeo, glowMat, [-0.08, 0.04, 0.16], [0.04, 0.24, 0.04], [Math.PI / 2.4, 0, 0], false);
      addPart(flakTurret, cylGeo, glowMat, [0.08, 0.04, 0.16], [0.04, 0.24, 0.04], [Math.PI / 2.4, 0, 0], false);
      body.add(flakTurret);

      addPart(body, octGeo, glowMat, [0, 0.52, 0.5], [0.32, 0.22, 0.34], [0, 0, 0], false);
      addPart(body, boxGeo, canopyMat, [0, 0.82, 0.02], [0.34, 0.1, 0.2]);
      // Triple Capital Thruster Cones
      addPart(thrusterGroup, coneGeo, thrusterMat, [-0.28, 0.4, -0.64], [0.2, 0.42, 0.2], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0.28, 0.4, -0.64], [0.2, 0.42, 0.2], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, thrusterMat, [0, 0.44, -0.66], [0.24, 0.48, 0.24], [-Math.PI / 2, 0, 0], false);
      // Massive Twin Annihilator Muzzle Blasts
      addPart(muzzleGroup, coneGeo, muzzleCoreMat, [-0.28, 0.56, 0.98], [0.28, 0.54, 0.28], [Math.PI / 2, 0, 0], false);
      addPart(muzzleGroup, coneGeo, muzzleCoreMat, [0.28, 0.56, 0.98], [0.28, 0.54, 0.28], [Math.PI / 2, 0, 0], false);
    }

    // Flickering internal battle-damage fire core (toggled when ship HP < 45%)
    const dmgFire = new THREE.Mesh(octGeo, damageFireMat);
    dmgFire.name = 'damageFire';
    dmgFire.position.set(0, 0.62, 0);
    dmgFire.scale.set(0.32, 0.44, 0.32);
    dmgFire.visible = false;
    body.add(dmgFire);

    // Optional shield sphere toggled dynamically when ship.shieldTimer > 0
    const shield = new THREE.Mesh(shieldGeo, shieldDomeMat);
    shield.name = 'shieldDome';
    shield.position.y = 0.5;
    shield.visible = false;
    root.add(shield);

    return root;
  };

  const createEnemyCreep = (type: EnemyCreepType): THREE.Group => {
    const root = new THREE.Group();
    const trim = type === 'siege' || type === 'bomber' ? enemyOrangeMat : enemyTrimMat;

    const thrusterGroup = new THREE.Group();
    thrusterGroup.name = 'thruster';
    root.add(thrusterGroup);

    if (type === 'drone') {
      addPart(root, octGeo, enemyArmorMat, [0, 0.45, 0], [0.48, 0.28, 0.64]);
      addPart(root, boxGeo, trim, [-0.28, 0.45, 0.04], [0.34, 0.06, 0.22], [0, -0.35, 0]);
      addPart(root, boxGeo, trim, [0.28, 0.45, 0.04], [0.34, 0.06, 0.22], [0, 0.35, 0]);
      addPart(root, octGeo, trim, [0, 0.46, 0.32], [0.18, 0.18, 0.18], [0, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0, 0.45, -0.4], [0.14, 0.28, 0.14], [-Math.PI / 2, 0, 0], false);
    } else if (type === 'raider') {
      addPart(root, coneGeo, enemyArmorMat, [0, 0.48, 0.06], [0.56, 0.88, 0.36], [Math.PI / 2, 0, 0]);
      addPart(root, boxGeo, enemyArmorMat, [-0.36, 0.44, -0.08], [0.4, 0.08, 0.38], [0, -0.3, 0.15]);
      addPart(root, boxGeo, enemyArmorMat, [0.36, 0.44, -0.08], [0.4, 0.08, 0.38], [0, 0.3, -0.15]);
      addPart(root, cylGeo, gunmetalMat, [-0.26, 0.44, 0.32], [0.06, 0.36, 0.06], [Math.PI / 2, 0, 0]);
      addPart(root, cylGeo, gunmetalMat, [0.26, 0.44, 0.32], [0.06, 0.36, 0.06], [Math.PI / 2, 0, 0]);
      addPart(root, boxGeo, trim, [0, 0.56, 0.02], [0.18, 0.12, 0.48], [0, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0, 0.46, -0.48], [0.18, 0.34, 0.18], [-Math.PI / 2, 0, 0], false);
    } else if (type === 'bomber') {
      addPart(root, boxGeo, enemyArmorMat, [0, 0.52, 0], [0.7, 0.34, 0.7]);
      addPart(root, cylGeo, trim, [-0.38, 0.46, 0.06], [0.22, 0.58, 0.22], [Math.PI / 2, 0, 0]);
      addPart(root, cylGeo, trim, [0.38, 0.46, 0.06], [0.22, 0.58, 0.22], [Math.PI / 2, 0, 0]);
      addPart(root, octGeo, trim, [0, 0.74, 0], [0.34, 0.26, 0.34], [0, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [-0.22, 0.48, -0.48], [0.16, 0.32, 0.16], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0.22, 0.48, -0.48], [0.16, 0.32, 0.16], [-Math.PI / 2, 0, 0], false);
    } else if (type === 'boss') {
      // Rift Dreadnought Boss Juggernaut: twin orbital siege prongs + blazing dual-ring reactor core
      addPart(root, boxGeo, enemyArmorMat, [0, 0.58, 0], [1.08, 0.56, 1.18]);
      addPart(root, boxGeo, enemyArmorMat, [-0.64, 0.5, 0.08], [0.28, 0.42, 1.28]);
      addPart(root, boxGeo, enemyArmorMat, [0.64, 0.5, 0.08], [0.28, 0.42, 1.28]);
      // Twin Boss Siege Lance Barrels
      addPart(root, cylGeo, enemyTrimMat, [-0.64, 0.52, 0.74], [0.14, 0.52, 0.14], [Math.PI / 2, 0, 0], false);
      addPart(root, cylGeo, enemyTrimMat, [0.64, 0.52, 0.74], [0.14, 0.52, 0.14], [Math.PI / 2, 0, 0], false);
      const bossRingA = addPart(root, torusGeo, enemyOrangeMat, [0, 0.98, 0], [1.06, 1.06, 1.06], [Math.PI / 2, 0, 0], false);
      bossRingA.name = 'spinRing';
      addPart(root, torusGeo, enemyTrimMat, [0, 0.98, 0], [0.74, 0.74, 0.74], [Math.PI / 3, 0.4, 0], false);
      addPart(root, octGeo, enemyOrangeMat, [0, 0.98, 0], [0.56, 0.56, 0.56], [0, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [-0.36, 0.54, -0.78], [0.26, 0.52, 0.26], [-Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0.36, 0.54, -0.78], [0.26, 0.52, 0.26], [-Math.PI / 2, 0, 0], false);
    } else if (type === 'weaver') {
      // Void Shield Weaver: sleek violet-cyan prism support frigate with orbiting shield-projector halo
      const weaverGlow = getGlowMat(0xc084fc);
      addPart(root, octGeo, enemyArmorMat, [0, 0.56, 0], [0.64, 0.38, 0.88]);
      addPart(root, boxGeo, enemyArmorMat, [-0.4, 0.52, -0.06], [0.22, 0.1, 0.62], [0, 0.22, 0.28]);
      addPart(root, boxGeo, enemyArmorMat, [0.4, 0.52, -0.06], [0.22, 0.1, 0.62], [0, -0.22, -0.28]);
      addPart(root, octGeo, weaverGlow, [0, 0.86, 0.04], [0.34, 0.42, 0.34], [0, 0, 0], false);
      const weaverHalo = addPart(root, torusGeo, weaverGlow, [0, 0.82, 0], [0.84, 0.84, 0.84], [Math.PI / 2, 0, 0], false);
      weaverHalo.name = 'spinRing';
      addPart(root, cylGeo, enemyTrimMat, [0, 0.54, 0.48], [0.1, 0.26, 0.1], [Math.PI / 2, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0, 0.5, -0.56], [0.18, 0.34, 0.18], [-Math.PI / 2, 0, 0], false);
    } else {
      // Heavy Siege Juggernaut
      addPart(root, boxGeo, enemyArmorMat, [0, 0.5, 0], [0.84, 0.46, 0.9]);
      addPart(root, boxGeo, enemyArmorMat, [-0.46, 0.42, 0.06], [0.24, 0.34, 1.02]);
      addPart(root, boxGeo, enemyArmorMat, [0.46, 0.42, 0.06], [0.24, 0.34, 1.02]);
      addPart(root, cylGeo, trim, [-0.46, 0.46, 0.58], [0.1, 0.32, 0.1], [Math.PI / 2, 0, 0], false);
      addPart(root, cylGeo, trim, [0.46, 0.46, 0.58], [0.1, 0.32, 0.1], [Math.PI / 2, 0, 0], false);
      const siegeRing = addPart(root, torusGeo, trim, [0, 0.84, 0], [0.7, 0.7, 0.7], [Math.PI / 2, 0, 0], false);
      siegeRing.name = 'spinRing';
      addPart(root, octGeo, trim, [0, 0.84, 0], [0.42, 0.42, 0.42], [0, 0, 0], false);
      addPart(thrusterGroup, coneGeo, enemyThrusterMat, [0, 0.46, -0.62], [0.24, 0.42, 0.24], [-Math.PI / 2, 0, 0], false);
    }

    // Critical hull breach fire core (toggled when enemy HP < 45%)
    const dmgFire = new THREE.Mesh(octGeo, damageFireMat);
    dmgFire.name = 'damageFire';
    dmgFire.position.set(0, type === 'boss' ? 0.88 : 0.62, 0);
    dmgFire.scale.setScalar(type === 'boss' ? 0.72 : 0.4);
    dmgFire.visible = false;
    root.add(dmgFire);

    // Void Shield bubble toggled dynamically for Elite / Void-Shielded Raiders
    const enemyShield = new THREE.Mesh(shieldGeo, enemyShieldMat);
    enemyShield.name = 'enemyShield';
    enemyShield.position.y = type === 'boss' ? 0.82 : 0.55;
    enemyShield.scale.setScalar(type === 'boss' ? 1.58 : type === 'siege' ? 1.22 : 0.96);
    enemyShield.visible = false;
    root.add(enemyShield);

    return root;
  };

  const createObstacleMesh = (kind: ObstacleKind): THREE.Group => {
    const root = new THREE.Group();
    if (kind === 'asteroid') {
      const rock = new THREE.Mesh(asteroidRockGeo, asteroidMat);
      rock.scale.set(1.15, 0.92, 1.05);
      rock.castShadow = true;
      rock.name = 'spinRock';
      root.add(rock);

      const ring = new THREE.Mesh(torusGeo, enemyOrangeMat);
      ring.scale.set(1.38, 1.38, 1.38);
      ring.rotation.x = Math.PI / 2;
      ring.name = 'spinRing';
      root.add(ring);
    } else if (kind === 'salvage_beacon') {
      addPart(root, cylGeo, hullDarkMat, [0, 0.08, 0], [0.6, 0.14, 0.6]);
      const crystal = addPart(root, octGeo, beaconGoldMat, [0, 0.72, 0], [0.48, 0.72, 0.48]);
      crystal.name = 'spinRock';
      const ring = addPart(root, torusGeo, beaconGoldMat, [0, 0.72, 0], [0.92, 0.92, 0.92], [Math.PI / 2, 0, 0], false);
      ring.name = 'spinRing';
    } else if (kind === 'emp_storm') {
      const core = addPart(root, cylGeo, empVioletMat, [0, 0.85, 0], [1.9, 1.7, 1.9], [0, 0, 0], false);
      core.castShadow = false;
      const ring1 = addPart(root, torusGeo, empVioletMat, [0, 0.45, 0], [2.4, 2.4, 2.4], [Math.PI / 2, 0, 0], false);
      ring1.name = 'spinRing';
      const ring2 = addPart(root, torusGeo, empVioletMat, [0, 1.15, 0], [1.9, 1.9, 1.9], [Math.PI / 2.2, 0.3, 0], false);
      ring2.name = 'spinRock';
    } else if (kind === 'stasis_field') {
      const cryoMat = getGlowMat(0x38bdf8);
      const dome = new THREE.Mesh(
        shieldGeo,
        trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.16,
            wireframe: true,
          })
        )
      );
      dome.scale.set(2.9, 1.4, 2.9);
      dome.position.y = 0.65;
      dome.name = 'spinRing';
      root.add(dome);
      const crystal = addPart(root, octGeo, cryoMat, [0, 0.75, 0], [0.46, 0.85, 0.46], [0, 0, 0], false);
      crystal.name = 'spinRock';
      addPart(root, torusGeo, cryoMat, [0, 0.18, 0], [3.4, 3.4, 3.4], [Math.PI / 2, 0, 0], false);
    } else if (kind === 'barrier_dome') {
      const tealMat = getGlowMat(0x2dd4bf);
      const shield = new THREE.Mesh(
        shieldGeo,
        trackMat(
          new THREE.MeshPhysicalMaterial({
            color: 0x2dd4bf,
            emissive: 0x0d9488,
            emissiveIntensity: 0.85,
            transparent: true,
            opacity: 0.34,
            roughness: 0.08,
            metalness: 0.2,
          })
        )
      );
      shield.scale.set(1.28, 1.18, 1.28);
      shield.position.y = 0.55;
      shield.name = 'spinRing';
      root.add(shield);
      const wire = new THREE.Mesh(shieldGeo, shieldDomeMat);
      wire.scale.set(1.32, 1.22, 1.32);
      wire.position.y = 0.55;
      wire.name = 'spinRock';
      root.add(wire);
      addPart(root, torusGeo, tealMat, [0, 0.12, 0], [1.45, 1.45, 1.45], [Math.PI / 2, 0, 0], false);
    } else if (kind === 'warp_mine') {
      const mineGlow = getGlowMat(0xf43f5e);
      const amberGlow = getGlowMat(0xf59e0b);
      addPart(root, cylGeo, hullDarkMat, [0, 0.08, 0], [0.68, 0.14, 0.68]);
      const core = addPart(root, octGeo, mineGlow, [0, 0.46, 0], [0.46, 0.46, 0.46], [0, 0, 0], false);
      core.name = 'spinRock';
      const ring = addPart(root, torusGeo, amberGlow, [0, 0.46, 0], [0.92, 0.92, 0.92], [Math.PI / 2, 0, 0], false);
      ring.name = 'spinRing';
      addPart(root, coneGeo, hullDarkMat, [0.34, 0.46, 0], [0.16, 0.32, 0.16], [0, 0, -Math.PI / 2]);
      addPart(root, coneGeo, hullDarkMat, [-0.34, 0.46, 0], [0.16, 0.32, 0.16], [0, 0, Math.PI / 2]);
      addPart(root, coneGeo, hullDarkMat, [0, 0.46, 0.34], [0.16, 0.32, 0.16], [Math.PI / 2, 0, 0]);
      addPart(root, coneGeo, hullDarkMat, [0, 0.46, -0.34], [0.16, 0.32, 0.16], [-Math.PI / 2, 0, 0]);
    } else if (kind === 'shield_pylon') {
      const cyanGlow = getGlowMat(0x22d3ee);
      const emeraldGlow = getGlowMat(0x34d399);
      addPart(root, cylGeo, hullDarkMat, [0, 0.1, 0], [0.72, 0.18, 0.72]);
      addPart(root, cylGeo, hullLightMat, [0, 0.45, 0], [0.22, 0.68, 0.22]);
      const crystal = addPart(root, octGeo, cyanGlow, [0, 0.92, 0], [0.38, 0.56, 0.38], [0, 0, 0], false);
      crystal.name = 'spinRock';
      const ring = addPart(root, torusGeo, emeraldGlow, [0, 0.65, 0], [1.05, 1.05, 1.05], [Math.PI / 2, 0, 0], false);
      ring.name = 'spinRing';
    } else if (kind === 'enemy_lock') {
      const lockMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const pillar = new THREE.Mesh(cylGeo, lockMat);
      pillar.scale.set(0.32, 9.5, 0.32);
      pillar.position.y = 4.8;
      root.add(pillar);

      const outerRing = addPart(root, torusGeo, enemyTrimMat, [0, 0.16, 0], [1.28, 1.28, 1.28], [Math.PI / 2, 0, 0], false);
      outerRing.name = 'spinRing';

      const innerLock = addPart(root, octGeo, enemyOrangeMat, [0, 0.55, 0], [0.28, 0.52, 0.28], [0, 0, 0], false);
      innerLock.name = 'spinRock';
    } else if (kind === 'vortex_field') {
      const violetGlow = getGlowMat(0xc084fc);
      const cyanGlow = getGlowMat(0x22d3ee);
      const coreMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x090418,
          transparent: true,
          opacity: 0.92,
        })
      );
      const core = addPart(root, sphereGeo, coreMat, [0, 0.62, 0], [0.76, 0.76, 0.76], [0, 0, 0], false);
      core.name = 'spinRock';
      const outer = addPart(root, torusGeo, violetGlow, [0, 0.34, 0], [3.0, 3.0, 3.0], [Math.PI / 2, 0, 0], false);
      outer.name = 'spinRing';
      addPart(root, torusGeo, cyanGlow, [0, 0.64, 0], [1.95, 1.95, 1.95], [Math.PI / 2.25, 0.35, 0], false);
      addPart(root, torusGeo, violetGlow, [0, 0.92, 0], [1.15, 1.15, 1.15], [Math.PI / 2, -0.25, 0], false);
    } else {
      const beam = addPart(root, boxGeo, enemyTrimMat, [0, 0.45, 0], [0.22, 0.15, 10.6], [0, 0, 0], false);
      beam.castShadow = false;
    }
    return root;
  };

  return {
    createAlliedShip,
    createEnemyCreep,
    createObstacleMesh,
    dispose: () => {
      sharedGeos.forEach((g) => g.dispose());
      sharedMats.forEach((m) => m.dispose());
    },
  };
}
