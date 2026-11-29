import * as THREE from 'three';

export function createPitchTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Mowed grass stripes (PS3 PES stadium style rich emerald)
  const stripeCount = 18;
  const stripeW = canvas.width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1b6e35' : '#217d3e';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Subtle organic turf grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Pitch white lines
  const padX = 90;
  const padY = 64;
  const fieldW = canvas.width - padX * 2;
  const fieldH = canvas.height - padY * 2;
  const midX = canvas.width / 2;
  const midY = canvas.height / 2;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 6;

  // Outer touchlines and goal lines
  ctx.strokeRect(padX, padY, fieldW, fieldH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, padY + fieldH);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(midX, midY, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(midX, midY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Left Penalty Box & 6-yard box
  const penW = 240;
  const penH = 480;
  const sixW = 86;
  const sixH = 230;
  ctx.strokeRect(padX, midY - penH / 2, penW, penH);
  ctx.strokeRect(padX, midY - sixH / 2, sixW, sixH);
  // Penalty spot left
  ctx.beginPath();
  ctx.arc(padX + 165, midY, 6, 0, Math.PI * 2);
  ctx.fill();
  // Penalty arc left
  ctx.beginPath();
  ctx.arc(padX + 165, midY, 125, -0.68, 0.68);
  ctx.stroke();

  // Right Penalty Box & 6-yard box
  ctx.strokeRect(padX + fieldW - penW, midY - penH / 2, penW, penH);
  ctx.strokeRect(padX + fieldW - sixW, midY - sixH / 2, sixW, sixH);
  ctx.beginPath();
  ctx.arc(padX + fieldW - 165, midY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + fieldW - 165, midY, 125, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const cR = 26;
  [
    [padX, padY, 0, Math.PI / 2],
    [padX + fieldW, padY, Math.PI / 2, Math.PI],
    [padX + fieldW, padY + fieldH, Math.PI, Math.PI * 1.5],
    [padX, padY + fieldH, Math.PI * 1.5, Math.PI * 2],
  ].forEach(([cx, cy, s, e]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, cR, s, e);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBallTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Classic modern match ball geometric panels (black + electric blue accents)
  const cols = 6;
  const rows = 3;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5) * cellW + (r % 2 === 0 ? 0 : cellW * 0.25);
      const cy = (r + 0.5) * cellH;
      const rad = 24;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = (r + c) % 2 === 0 ? '#0f172a' : '#0284c7';
      ctx.fill();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAdBoardTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
  grad.addColorStop(0, '#091122');
  grad.addColorStop(0.5, '#0f2744');
  grad.addColorStop(1, '#062b1f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#10b981';
  ctx.fillRect(0, 0, canvas.width, 8);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, canvas.height - 8, canvas.width, 8);

  const labels = ['ESPERINO STEM CUP', 'PHYSICS IN MOTION', 'PJOK SMP INDONESIA', 'PLAY LIKE A PRO'];
  ctx.font = 'bold 34px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((lbl, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#38bdf8';
    ctx.fillText(lbl, (idx + 0.5) * (canvas.width / labels.length), canvas.height / 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 3;

  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createJerseyNumberTexture(
  primaryHex: string,
  accentHex: string,
  numberText: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  // Athletic vertical shoulder/side stripe
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 28, 256);
  ctx.fillRect(228, 0, 28, 256);
  ctx.fillRect(0, 18, 256, 16);

  // Back/front number
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 110px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberText, 128, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
