import * as THREE from 'three';

export interface ProceduralTextureSet {
  deckPlayer: THREE.CanvasTexture;
  deckEnemy: THREE.CanvasTexture;
  hullMetal: THREE.CanvasTexture;
  asteroidRock: THREE.CanvasTexture;
  sparkSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(tex: THREE.CanvasTexture, maxAnisotropy: number, repeat = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeDeckTexture(accent: string, subAccent: string, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Dark metallic carbon base
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0c1528');
  grad.addColorStop(0.5, '#091120');
  grad.addColorStop(1, '#111d36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Micro diagonal armor weave
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Tech circuit inlays
  ctx.strokeStyle = subAccent;
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  ctx.beginPath();
  ctx.moveTo(18, size * 0.5);
  ctx.lineTo(54, size * 0.5);
  ctx.lineTo(74, size * 0.36);
  ctx.moveTo(size - 18, size * 0.5);
  ctx.lineTo(size - 54, size * 0.5);
  ctx.lineTo(size - 74, size * 0.64);
  ctx.stroke();

  // Outer glowing border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, size - 6, size - 6);

  // Corner rivets
  ctx.fillStyle = accent;
  const pts = [
    [14, 14],
    [size - 14, 14],
    [14, size - 14],
    [size - 14, size - 14],
  ];
  for (const [x, y] of pts) {
    ctx.fillRect(x - 3, y - 3, 6, 6);
  }

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 1);
}

function makeHullTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#24344d';
  ctx.fillRect(0, 0, size, size);

  // Brushed titanium grain
  for (let y = 0; y < size; y += 2) {
    const alpha = 0.03 + Math.random() * 0.05;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(220,240,255,${alpha})` : `rgba(8,14,28,${alpha})`;
    ctx.fillRect(0, y, size, 1);
  }

  // Armor panel seams
  ctx.strokeStyle = 'rgba(6, 12, 24, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.beginPath();
  ctx.moveTo(10, size / 2);
  ctx.lineTo(size - 10, size / 2);
  ctx.moveTo(size / 2, 10);
  ctx.lineTo(size / 2, size - 10);
  ctx.stroke();

  // Specular highlight seam
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(13, 13, size - 26, size - 26);

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 1);
}

function makeAsteroidTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#291e1a';
  ctx.fillRect(0, 0, size, size);

  // Basalt speckles and craters
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 11;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(68, 48, 38, 0.55)' : 'rgba(18, 12, 10, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing plasma veins
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 70;
      y += (Math.random() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), maxAnisotropy, 1);
}

function makeSparkSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(186,230,253,0.85)');
  grad.addColorStop(0.65, 'rgba(56,189,248,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const deckPlayer = makeDeckTexture('rgba(34, 211, 238, 0.65)', 'rgba(56, 189, 248, 0.25)', maxAnisotropy);
  const deckEnemy = makeDeckTexture('rgba(244, 63, 94, 0.62)', 'rgba(232, 121, 249, 0.22)', maxAnisotropy);
  const hullMetal = makeHullTexture(maxAnisotropy);
  const asteroidRock = makeAsteroidTexture(maxAnisotropy);
  const sparkSprite = makeSparkSprite();

  return {
    deckPlayer,
    deckEnemy,
    hullMetal,
    asteroidRock,
    sparkSprite,
    dispose: () => {
      deckPlayer.dispose();
      deckEnemy.dispose();
      hullMetal.dispose();
      asteroidRock.dispose();
      sparkSprite.dispose();
    },
  };
}
