import * as THREE from 'three';

export interface CityTexturePack {
  towerFacadeA: THREE.CanvasTexture;
  towerFacadeB: THREE.CanvasTexture;
  towerEmissiveA: THREE.CanvasTexture;
  towerEmissiveB: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  groundGrid: THREE.CanvasTexture;
  dispose: () => void;
}

function createFacadeTextures(
  variant: 'glass' | 'residential',
  anisotropy: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;
  const ectx = emCanvas.getContext('2d')!;

  // Base structural facade
  ctx.fillStyle = variant === 'glass' ? '#0d1a2e' : '#141f31';
  ctx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const cols = variant === 'glass' ? 8 : 6;
  const rows = variant === 'glass' ? 24 : 16;
  const cellW = w / cols;
  const cellH = h / rows;

  // Pseudo-random seeded pattern for realistic window lighting
  let seed = variant === 'glass' ? 137 : 419;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    // Structural floor slab band
    ctx.fillStyle = variant === 'glass' ? '#08111f' : '#0f1726';
    ctx.fillRect(0, r * cellH, w, 3);

    for (let c = 0; c < cols; c++) {
      const padX = variant === 'glass' ? 3 : 6;
      const padY = variant === 'glass' ? 4 : 6;
      const wx = c * cellW + padX;
      const wy = r * cellH + padY;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2;

      const litProb = variant === 'glass' ? 0.48 : 0.34;
      const isLit = rand() < litProb;

      if (isLit) {
        const tint = rand();
        let winColor = '#8ed8ff';
        let emColor = '#38bdf8';
        if (variant === 'glass') {
          if (tint < 0.55) {
            winColor = '#7dd3fc';
            emColor = '#0ea5e9';
          } else if (tint < 0.85) {
            winColor = '#dbeafe';
            emColor = '#60a5fa';
          } else {
            winColor = '#fde68a';
            emColor = '#f59e0b';
          }
        } else {
          if (tint < 0.6) {
            winColor = '#fde68a';
            emColor = '#d97706';
          } else {
            winColor = '#bae6fd';
            emColor = '#38bdf8';
          }
        }

        const alpha = 0.42 + rand() * 0.45;
        ctx.fillStyle = winColor;
        ctx.globalAlpha = alpha;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.globalAlpha = 1;

        ectx.fillStyle = emColor;
        ectx.globalAlpha = 0.35 + rand() * 0.5;
        ectx.fillRect(wx, wy, ww, wh);
        ectx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#091526';
        ctx.fillRect(wx, wy, ww, wh);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = anisotropy;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = anisotropy;

  return { map, emissiveMap };
}

function createRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121926';
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt aggregate grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % size;
    const y = (i * 139 + (i >> 3) * 19) % size;
    const shade = 20 + (i % 16);
    ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 16})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 18);
  tex.anisotropy = anisotropy;
  return tex;
}

function createCrosswalkTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141c2b';
  ctx.fillRect(0, 0, size, size);

  // Crisp subtle corner box
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // Pedestrian zebra crossings on all 4 sides
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  const stripeCount = 6;
  const stripeW = 14;
  const stripeLen = 30;
  const gap = (size - 48 - stripeCount * stripeW) / (stripeCount - 1);

  for (let i = 0; i < stripeCount; i++) {
    const pos = 24 + i * (stripeW + gap);
    // North & South
    ctx.fillRect(pos, 10, stripeW, stripeLen);
    ctx.fillRect(pos, size - 10 - stripeLen, stripeW, stripeLen);
    // West & East
    ctx.fillRect(10, pos, stripeLen, stripeW);
    ctx.fillRect(size - 10 - stripeLen, pos, stripeLen, stripeW);
  }

  // Stop lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.fillRect(16, 4, 104, 4);
  ctx.fillRect(size - 120, size - 8, 104, 4);
  ctx.fillRect(size - 8, 16, 4, 104);
  ctx.fillRect(4, size - 120, 4, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createGroundGridTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(14, 165, 233, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(30, 58, 95, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const p = (i * size) / 4;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createCityTexturePack(maxAnisotropy: number): CityTexturePack {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const facadeA = createFacadeTextures('glass', aniso);
  const facadeB = createFacadeTextures('residential', aniso);
  const roadAsphalt = createRoadTexture(aniso);
  const crosswalk = createCrosswalkTexture(aniso);
  const groundGrid = createGroundGridTexture(aniso);

  return {
    towerFacadeA: facadeA.map,
    towerEmissiveA: facadeA.emissiveMap,
    towerFacadeB: facadeB.map,
    towerEmissiveB: facadeB.emissiveMap,
    roadAsphalt,
    crosswalk,
    groundGrid,
    dispose: () => {
      facadeA.map.dispose();
      facadeA.emissiveMap.dispose();
      facadeB.map.dispose();
      facadeB.emissiveMap.dispose();
      roadAsphalt.dispose();
      crosswalk.dispose();
      groundGrid.dispose();
    },
  };
}
