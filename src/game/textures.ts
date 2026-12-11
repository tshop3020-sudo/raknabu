import * as THREE from 'three';

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
  repeat = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGroundTexture(
  theme: 'cobble' | 'grass' | 'bamboo' | 'dungeon',
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);

  if (theme === 'cobble') {
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#787166');
    bgGrad.addColorStop(1, '#686157');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    const tile = 64;
    for (let y = 0; y < size; y += tile) {
      for (let x = 0; x < size; x += tile) {
        const offset = (y / tile) % 2 === 0 ? 0 : tile / 2;
        const px = (x + offset) % size;
        const base = 132 + ((x * 7 + y * 13) % 22);
        const grad = ctx.createLinearGradient(px, y, px + tile, y + tile);
        grad.addColorStop(0, `rgb(${base + 12}, ${base + 8}, ${base - 4})`);
        grad.addColorStop(1, `rgb(${base - 14}, ${base - 18}, ${base - 24})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(px + 3, y + 3, tile - 6, tile - 6, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 37, 31, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    return finalizeTexture(canvas, anisotropy, 12, true);
  }

  if (theme === 'grass') {
    // Rich painterly Ragnarok Origin meadow with sunlit rolling turf & wildflower flecks
    const baseGrad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size * 0.9);
    baseGrad.addColorStop(0, '#6bc956');
    baseGrad.addColorStop(0.55, '#52ad47');
    baseGrad.addColorStop(1, '#3d903a');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Soft sunlit & mossy meadow patches (seamless radial blobs)
    const patchColors = [
      'rgba(163, 230, 110, 0.34)',
      'rgba(58, 138, 58, 0.24)',
      'rgba(217, 249, 157, 0.2)',
      'rgba(34, 108, 48, 0.22)',
    ];
    for (let i = 0; i < 180; i++) {
      const cx = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
      const cy = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
      const r = 18 + (i % 6) * 13;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      g.addColorStop(0, patchColors[i % patchColors.length]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered painterly grass strokes
    for (let i = 0; i < 920; i++) {
      const gx = (Math.sin(i * 31.7) * 0.5 + 0.5) * size;
      const gy = (Math.cos(i * 19.3) * 0.5 + 0.5) * size;
      ctx.strokeStyle =
        i % 4 === 0
          ? 'rgba(217, 249, 157, 0.52)'
          : i % 3 === 0
            ? 'rgba(134, 239, 172, 0.36)'
            : 'rgba(22, 82, 34, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + (i % 2 === 0 ? 3 : -3), gy - 7, gx + (i % 2 === 0 ? 5 : -5), gy - 12);
      ctx.stroke();
    }

    // Tiny daisies & clover blossoms
    for (let i = 0; i < 56; i++) {
      const fx = (Math.sin(i * 45.1) * 0.5 + 0.5) * size;
      const fy = (Math.cos(i * 63.9) * 0.5 + 0.5) * size;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(254, 240, 138, 0.92)'
          : i % 4 === 1
            ? 'rgba(249, 168, 212, 0.88)'
            : i % 4 === 2
              ? 'rgba(186, 230, 253, 0.88)'
              : 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalizeTexture(canvas, anisotropy, 12, true);
  }

  if (theme === 'bamboo') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#3a6c47');
    grad.addColorStop(1, '#2b5437');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 120; i++) {
      const cx = (Math.sin(i * 17.3) * 0.5 + 0.5) * size;
      const cy = (Math.cos(i * 53.1) * 0.5 + 0.5) * size;
      const r = 24 + (i % 4) * 12;
      const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(96, 158, 82, 0.34)' : 'rgba(28, 58, 36, 0.36)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 95; i++) {
      ctx.save();
      ctx.translate(
        (Math.sin(i * 23.1) * 0.5 + 0.5) * size,
        (Math.cos(i * 41.7) * 0.5 + 0.5) * size
      );
      ctx.rotate(i * 0.7);
      ctx.fillStyle = 'rgba(163, 190, 104, 0.58)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return finalizeTexture(canvas, anisotropy, 10, true);
  }

  // dungeon slate
  ctx.fillStyle = '#202436';
  ctx.fillRect(0, 0, size, size);
  const block = 64;
  for (let y = 0; y < size; y += block) {
    for (let x = 0; x < size; x += block) {
      const v = 32 + ((x * 5 + y * 9) % 16);
      const bGrad = ctx.createLinearGradient(x, y, x + block, y + block);
      bGrad.addColorStop(0, `rgb(${v + 12}, ${v + 16}, ${v + 32})`);
      bGrad.addColorStop(1, `rgb(${v - 6}, ${v - 2}, ${v + 12})`);
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, block - 4, block - 4, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8, 10, 20, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy, 10, true);
}

export function createWaterTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Shimmering caustic waves + bright water specular foam streaks
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * size;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(240, 249, 255, 0.65)'
        : i % 2 === 0
          ? 'rgba(186, 230, 253, 0.45)'
          : 'rgba(103, 232, 249, 0.35)';
    ctx.lineWidth = i % 4 === 0 ? 3.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + 14, size * 0.66, y - 14, size, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy, 6, true);
}

export function createDirtPathTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#9a8462');
  grad.addColorStop(0.15, '#c7b28a');
  grad.addColorStop(0.5, '#d6c39c');
  grad.addColorStop(0.85, '#c7b28a');
  grad.addColorStop(1, '#9a8462');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft pebble & footpath wear variation
  for (let i = 0; i < 160; i++) {
    const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 41.7) * 0.5 + 0.5) * size;
    const r = 3 + (i % 5) * 2.2;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(120, 96, 66, 0.25)'
        : i % 3 === 1
          ? 'rgba(245, 235, 208, 0.24)'
          : 'rgba(148, 134, 114, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.2, r * 0.85, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cobblestone edging along left & right path borders
  for (let y = 8; y < size; y += 28) {
    for (const edgeX of [14, size - 14]) {
      ctx.fillStyle = y % 56 === 8 ? '#a8a29e' : '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(edgeX - 10, y - 9, 20, 18, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  const tex = finalizeTexture(canvas, anisotropy, 1, true);
  tex.repeat.set(1, 10);
  return tex;
}

export function createWoodTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(0, 0, size, size);
  const plankH = 32;
  for (let y = 0; y < size; y += plankH) {
    const shade = ((y / plankH) % 3) * 10 - 10;
    ctx.fillStyle = `rgb(${124 + shade}, ${74 + shade}, ${38 + shade})`;
    ctx.fillRect(0, y + 2, size, plankH - 3);
    ctx.strokeStyle = 'rgba(56, 30, 12, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, anisotropy, 2, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 10, 20, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 10, 20, 0.34)');
  grad.addColorStop(1, 'rgba(6, 10, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMagicCircleTexture(colorHex: string): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = colorHex;
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 16;

  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(c, c, c - 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c - 48, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 5;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + pass * Math.PI;
      const x = c + Math.cos(a) * (c - 52);
      const y = c + Math.sin(a) * (c - 52);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (c - 44), c + Math.sin(a) * (c - 44));
    ctx.lineTo(c + Math.cos(a) * (c - 26), c + Math.sin(a) * (c - 26));
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(c, c, 10, c, c, c - 30);
  grad.addColorStop(0, `${colorHex}88`);
  grad.addColorStop(0.6, `${colorHex}22`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAnimeFaceTexture(skinTone: string, eyeColor = '#1d4ed8'): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.beginPath();
  ctx.ellipse(66, 152, 22, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(190, 152, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawEye = (cx: number) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, 126, 24, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(cx, 128, 17, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(cx, 129, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 7, 117, 6, 0, Math.PI * 2);
    ctx.arc(cx + 6, 135, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, 128, 25, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  };

  drawEye(82);
  drawEye(174);

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 166, 14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingWallTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#6b4226';
  ctx.fillRect(0, 0, size, 18);
  ctx.fillRect(0, size - 22, size, 22);
  ctx.fillRect(0, 0, 18, size);
  ctx.fillRect(size - 18, 0, 18, size);
  ctx.fillRect(size / 2 - 8, 0, 16, size);

  const drawWindow = (wx: number, wy: number) => {
    ctx.fillStyle = '#472c18';
    ctx.fillRect(wx - 4, wy - 4, 52, 64);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(wx, wy, 44, 56);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(wx + 20, wy, 4, 56);
    ctx.fillRect(wx, wy + 26, 44, 4);
  };
  drawWindow(36, 70);
  drawWindow(172, 70);

  return finalizeTexture(canvas, anisotropy, 1, true);
}
