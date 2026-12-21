import * as THREE from 'three';

const textureCache = new Map();

function makeCanvasTexture(key, width, height, drawFn, repeat = 1) {
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  textureCache.set(key, tex);
  return tex;
}

export function getGrassTexture(variant = 'meadow', repeat = 10) {
  const palettes = {
    meadow: ['#8fd49c', '#7bc48a', '#a8e4aa', '#ffe1ee'],
    village: ['#9dd6a5', '#88c593', '#b3e3b4', '#fff0d8'],
    woods: ['#2d3f4a', '#243440', '#38505c', '#98b4d8'],
    kingdom: ['#a9a2bf', '#968fad', '#c2bbd6', '#f2d9ea'],
    celestial: ['#363268', '#2a2654', '#4d468c', '#ffe9aa'],
  };
  const pal = palettes[variant] || palettes.meadow;
  return makeCanvasTexture(`grass_${variant}_${repeat}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 3 === 0 ? pal[1] : pal[2];
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 3 + Math.random() * 14;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = pal[3];
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1.8 + Math.random() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, repeat);
}

export function getCobbleTexture(tint = '#e7d8e8', repeat = 6) {
  return makeCanvasTexture(`cobble_${tint}_${repeat}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c5b4c8';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const cols = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + (r % 2) * 0.5) * (w / cols) - 10;
        const y = r * (h / rows) + 3;
        ctx.fillStyle = tint;
        ctx.globalAlpha = 0.78 + (Math.random() * 0.2);
        roundRect(ctx, x, y, w / cols - 6, h / rows - 6, 10);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }, repeat);
}

export function getGlowTexture() {
  return makeCanvasTexture('glow_sprite', 64, 64, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,236,248,0.85)');
    grad.addColorStop(0.7, 'rgba(255,200,235,0.22)');
    grad.addColorStop(1, 'rgba(255,200,235,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

export function drawScratchedKittenPhoto(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Vintage sepia-lavender twilight photo backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#362749');
  bg.addColorStop(0.62, '#6d4c77');
  bg.addColorStop(1, '#47304d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft moon & stars
  ctx.fillStyle = '#fff0c8';
  ctx.beginPath();
  ctx.arc(w * 0.78, h * 0.24, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f2e53';
  ctx.beginPath();
  ctx.arc(w * 0.74, h * 0.21, 20, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = 'rgba(255,244,214,0.8)';
    ctx.beginPath();
    ctx.arc((i * 53) % w, (i * 37) % (h * 0.6), 1 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden bench / ground
  ctx.fillStyle = '#38253a';
  ctx.fillRect(0, h * 0.74, w, h * 0.26);

  // Ginger kitten body
  ctx.fillStyle = '#ef9349';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.67, 42, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tail curled with red thread tip
  ctx.strokeStyle = '#ef9349';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.72);
  ctx.bezierCurveTo(w * 0.78, h * 0.68, w * 0.8, h * 0.48, w * 0.68, h * 0.48);
  ctx.stroke();

  // Purple & red scarf
  ctx.fillStyle = '#6d3b8e';
  roundRect(ctx, w * 0.34, h * 0.51, w * 0.32, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#d94563';
  roundRect(ctx, w * 0.52, h * 0.54, 15, 42, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd670';
  ctx.fillRect(w * 0.54, h * 0.82, 11, 3);

  // Kitten head & ears
  ctx.fillStyle = '#f39e56';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.38, 36, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  ctx.beginPath();
  ctx.moveTo(w * 0.37, h * 0.29);
  ctx.lineTo(w * 0.33, h * 0.14);
  ctx.lineTo(w * 0.46, h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.63, h * 0.29);
  ctx.lineTo(w * 0.67, h * 0.14);
  ctx.lineTo(w * 0.54, h * 0.24);
  ctx.closePath();
  ctx.fill();
  // Inner ears
  ctx.fillStyle = '#f5b8bc';
  ctx.beginPath();
  ctx.moveTo(w * 0.39, h * 0.27);
  ctx.lineTo(w * 0.36, h * 0.18);
  ctx.lineTo(w * 0.44, h * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.61, h * 0.27);
  ctx.lineTo(w * 0.64, h * 0.18);
  ctx.lineTo(w * 0.56, h * 0.24);
  ctx.closePath();
  ctx.fill();

  // Gentle tiger stripes
  ctx.fillStyle = '#c86a2b';
  ctx.fillRect(w * 0.49, h * 0.25, 6, 12);

  // Harsh diagonal scratches across the face
  ctx.save();
  ctx.strokeStyle = '#fff5f8';
  ctx.lineCap = 'round';
  const scratches = [
    [w * 0.36, h * 0.27, w * 0.63, h * 0.46, 5.5],
    [w * 0.39, h * 0.47, w * 0.64, h * 0.28, 6.2],
    [w * 0.35, h * 0.37, w * 0.66, h * 0.39, 7.0],
    [w * 0.41, h * 0.32, w * 0.59, h * 0.49, 4.8],
    [w * 0.44, h * 0.46, w * 0.58, h * 0.29, 4.4],
  ];
  for (const [x1, y1, x2, y2, lw] of scratches) {
    ctx.strokeStyle = 'rgba(255, 248, 252, 0.92)';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(92, 48, 72, 0.45)';
    ctx.lineWidth = lw * 0.3;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 2);
    ctx.lineTo(x2 + 2, y2 + 2);
    ctx.stroke();
  }
  ctx.restore();

  // Polaroid bottom caption hint
  ctx.fillStyle = 'rgba(255, 240, 246, 0.72)';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('"always find my way back..."', w / 2, h - 14);

  // Grain overlay
  ctx.fillStyle = 'rgba(255, 232, 240, 0.08)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}

export function getScratchedPhotoTexture() {
  return makeCanvasTexture('scratched_photo', 320, 240, (ctx, w, h) => {
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    drawScratchedKittenPhoto(tmp);
    ctx.drawImage(tmp, 0, 0);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
