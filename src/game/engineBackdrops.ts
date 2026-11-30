export function drawTitleStarryNightBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const t = nowMs * 0.001;
  // 1. Deep Cosmic Midnight-to-Indigo Vertical Gradient
  const spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
  spaceGrad.addColorStop(0, '#020410');
  spaceGrad.addColorStop(0.38, '#08102b');
  spaceGrad.addColorStop(0.75, '#101d47');
  spaceGrad.addColorStop(1, '#16295c');
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Drifting Galactic Nebula & Milky Way Band
  ctx.save();
  const nebulaDrift = Math.sin(t * 0.14) * 28;
  const drawNebula = (cx: number, cy: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  drawNebula(w * 0.22 + nebulaDrift, h * 0.3, Math.max(140, w * 0.28), 'rgba(56, 189, 248, 0.14)');
  drawNebula(w * 0.68 - nebulaDrift, h * 0.25, Math.max(170, w * 0.34), 'rgba(129, 140, 248, 0.16)');
  drawNebula(w * 0.48 + nebulaDrift * 0.5, h * 0.55, Math.max(160, w * 0.32), 'rgba(192, 132, 252, 0.11)');

  // 3. Soft Celestial Aurora Arcs across high stratosphere
  const auroraBands = [
    { y: h * 0.18, color: 'rgba(56, 189, 248, 0.11)', freq: 0.009, speed: 0.7 },
    { y: h * 0.25, color: 'rgba(45, 212, 191, 0.09)', freq: 0.012, speed: 0.52 },
    { y: h * 0.32, color: 'rgba(168, 85, 247, 0.08)', freq: 0.007, speed: 0.61 },
  ];
  for (let b = 0; b < auroraBands.length; b++) {
    const band = auroraBands[b];
    ctx.fillStyle = band.color;
    for (let x = 0; x < w; x += 20) {
      const wave = Math.sin(x * band.freq + t * band.speed + b * 1.9) * 18;
      ctx.fillRect(x, Math.round(band.y + wave), 21, 14 + b * 4);
    }
  }

  // 4. Parallax Multi-Layer Starry Night Pixel Starfield (150 stars + cross flares)
  for (let i = 0; i < 150; i++) {
    const layer = i % 3;
    const speed = layer === 0 ? 4 : layer === 1 ? 9 : 16;
    const seedX = (i * 197 + 53) % 1000;
    const seedY = (i * 313 + 97) % 1000;
    const sx = (((seedX / 1000) * w - t * speed) % (w + 16) + (w + 16)) % (w + 16) - 8;
    const sy = (seedY / 1000) * (h * 0.86);
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.8 + (i % 5) * 0.55) + i * 1.7));
    const palette =
      i % 7 === 0
        ? `rgba(125, 211, 252, ${pulse})`
        : i % 11 === 0
          ? `rgba(216, 180, 254, ${pulse})`
          : i % 13 === 0
            ? `rgba(254, 240, 138, ${pulse})`
            : `rgba(241, 245, 249, ${pulse * (layer === 0 ? 0.55 : 0.92)})`;
    ctx.fillStyle = palette;
    const pxSize = layer === 2 && i % 6 === 0 ? 3 : 2;
    const rx = Math.round(sx);
    const ry = Math.round(sy);
    ctx.fillRect(rx, ry, pxSize, pxSize);
    // Cross glint on brighter foreground stars
    if (layer === 2 && i % 9 === 0 && pulse > 0.72) {
      ctx.fillStyle = `rgba(224, 242, 254, ${pulse * 0.55})`;
      ctx.fillRect(rx - 2, ry + 1, 7, 1);
      ctx.fillRect(rx + 1, ry - 2, 1, 7);
    }
  }

  // 5. Periodic Shooting Stars / Orbital Comets
  const meteorCycle = t % 4.5;
  if (meteorCycle < 1.15) {
    const p = meteorCycle / 1.15;
    const mx = w * 0.18 + p * w * 0.44;
    const my = h * 0.1 + p * h * 0.24;
    const alpha = Math.sin(p * Math.PI);
    const tailGrad = ctx.createLinearGradient(mx - 88, my - 46, mx, my);
    tailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    tailGrad.addColorStop(1, `rgba(224, 242, 254, ${0.9 * alpha})`);
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx - 88, my - 46);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.fillRect(Math.round(mx - 2), Math.round(my - 2), 4, 4);
  }

  // 6. Luminous Ringed Exoplanet & Moon on Upper-Right Horizon
  const planetX = Math.round(w * 0.8);
  const planetY = Math.round(h * 0.23 + Math.sin(t * 0.5) * 4);
  const planetR = Math.max(28, Math.min(54, Math.round(Math.min(w, h) * 0.085)));
  // Planet back ring arc
  ctx.strokeStyle = 'rgba(165, 180, 252, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(planetX, planetY, planetR * 1.9, planetR * 0.48, -0.28, Math.PI, Math.PI * 2);
  ctx.stroke();
  // Exoplanet sphere
  const pGrad = ctx.createRadialGradient(
    planetX - planetR * 0.35,
    planetY - planetR * 0.35,
    4,
    planetX,
    planetY,
    planetR
  );
  pGrad.addColorStop(0, '#67e8f9');
  pGrad.addColorStop(0.55, '#3b82f6');
  pGrad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
  ctx.fill();
  // Front luminous orbital ring
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.68)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(planetX, planetY, planetR * 1.9, planetR * 0.48, -0.28, 0, Math.PI);
  ctx.stroke();
  // Small orbiting icy moon
  const moonX = planetX + Math.cos(t * 0.35) * (planetR * 2.25);
  const moonY = planetY + Math.sin(t * 0.35) * (planetR * 0.72);
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 5, 0, Math.PI * 2);
  ctx.fill();

  // 7. Distant Futuristic Sci-Fi Platformer Citadel Silhouettes & Sky-Islands
  const horizonBase = Math.round(h * 0.8);
  ctx.fillStyle = '#070e24';
  for (let i = 0; i < 8; i++) {
    const ix = Math.round(((i * (w / 6.5) - t * 6) % (w + 220) + (w + 220)) % (w + 220) - 110);
    const iw = 96 + (i % 3) * 34;
    const iy = horizonBase + (i % 2 === 0 ? -18 : 8) + Math.round(Math.sin(t * 0.9 + i) * 3);
    // Floating cyber-island plateau + inverted tapered rock keel
    ctx.fillStyle = '#0c1636';
    ctx.fillRect(ix, iy, iw, 14);
    ctx.fillRect(ix + 12, iy + 14, iw - 24, 12);
    ctx.fillRect(ix + 28, iy + 26, iw - 56, 10);
    // Energy trim along island lip
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(167, 139, 250, 0.42)';
    ctx.fillRect(ix + 2, iy, iw - 4, 2);
    // Distant spire tower silhouette on alternate islands
    if (i % 2 === 0) {
      const tx = ix + Math.round(iw * 0.38);
      const th = 28 + (i % 3) * 14;
      ctx.fillStyle = '#0a132e';
      ctx.fillRect(tx, iy - th, 16, th);
      ctx.fillRect(tx + 6, iy - th - 10, 4, 10);
      // Tiny blinking orbital beacon light
      const beacon = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 3.5 + i));
      ctx.fillStyle = `rgba(56, 189, 248, ${beacon})`;
      ctx.fillRect(tx + 6, iy - th - 12, 4, 3);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.5)';
      ctx.fillRect(tx + 4, iy - th + 8, 3, 3);
      ctx.fillRect(tx + 9, iy - th + 15, 3, 3);
    }
  }

  // Bottom deep space atmosphere vignette
  const floorGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
  floorGrad.addColorStop(0, 'rgba(4, 9, 24, 0)');
  floorGrad.addColorStop(1, 'rgba(3, 6, 18, 0.85)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, Math.round(h * 0.72), w, Math.round(h * 0.28) + 2);
  ctx.restore();
}

export function drawNexusHyperspaceBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  // Custom NEXUS Cosmic Backdrop: Radial Hyperspace Warp Tunnel in Ultraviolet, Magenta & Ice Blue
  const nexusGrad = ctx.createLinearGradient(0, 0, 0, h);
  nexusGrad.addColorStop(0, '#060312');
  nexusGrad.addColorStop(0.5, '#110726');
  nexusGrad.addColorStop(1, '#1b0b38');
  ctx.fillStyle = nexusGrad;
  ctx.fillRect(0, 0, w, h);

  // Standstill screen-centered vanishing point with gentle ambient cosmic drift only
  const vpX = w * 0.5 + Math.sin(nowMs * 0.00025) * 14;
  const vpY = h * 0.42 + Math.cos(nowMs * 0.0002) * 10;
  const maxSpan = Math.hypot(w, h) * 0.66;
  const minDim = Math.min(w, h);

  // Deep ultraviolet & magenta radial singularity glow
  const coreGlow = ctx.createRadialGradient(vpX, vpY, 6, vpX, vpY, maxSpan);
  coreGlow.addColorStop(0, 'rgba(192, 38, 211, 0.24)');
  coreGlow.addColorStop(0.18, 'rgba(139, 92, 246, 0.16)');
  coreGlow.addColorStop(0.46, 'rgba(56, 189, 248, 0.06)');
  coreGlow.addColorStop(1, 'rgba(6, 3, 18, 0)');
  ctx.fillStyle = coreGlow;
  ctx.fillRect(0, 0, w, h);

  // Soft oblique ultraviolet & magenta nebula clouds
  const nebDrift = Math.sin(nowMs * 0.00028) * 26;
  const magCloudX = w * 0.22 + nebDrift;
  const magCloudY = h * 0.24;
  const magNeb = ctx.createRadialGradient(
    magCloudX,
    magCloudY,
    10,
    magCloudX,
    magCloudY,
    Math.max(150, w * 0.28)
  );
  magNeb.addColorStop(0, 'rgba(217, 70, 239, 0.15)');
  magNeb.addColorStop(0.55, 'rgba(126, 34, 206, 0.07)');
  magNeb.addColorStop(1, 'rgba(17, 7, 38, 0)');
  ctx.fillStyle = magNeb;
  ctx.fillRect(0, 0, w, h);

  const iceCloudX = w * 0.78 - nebDrift;
  const iceCloudY = h * 0.72;
  const iceNeb = ctx.createRadialGradient(
    iceCloudX,
    iceCloudY,
    10,
    iceCloudX,
    iceCloudY,
    Math.max(150, w * 0.28)
  );
  iceNeb.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
  iceNeb.addColorStop(0.55, 'rgba(109, 40, 217, 0.06)');
  iceNeb.addColorStop(1, 'rgba(17, 7, 38, 0)');
  ctx.fillStyle = iceNeb;
  ctx.fillRect(0, 0, w, h);

  // Subtle expanding concentric warp-tunnel perspective rings
  const timeSec = nowMs * 0.001;
  ctx.save();
  ctx.lineWidth = 1.2;
  for (let ringIdx = 0; ringIdx < 5; ringIdx++) {
    const phase = (timeSec * 0.24 + ringIdx * 0.2) % 1;
    const zRing = 1.0 - phase * 0.92;
    const rx = (minDim * 0.11) / zRing;
    const ry = rx * 0.86;
    if (rx > maxSpan * 1.15) continue;
    const ringAlpha = Math.sin(phase * Math.PI) * 0.11;
    ctx.strokeStyle =
      ringIdx % 2 === 0
        ? `rgba(232, 121, 249, ${ringAlpha.toFixed(3)})`
        : `rgba(56, 189, 248, ${ringAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(vpX, vpY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Faint twinkling deep-space pinprick stars in the cosmic void
  for (let s = 0; s < 36; s++) {
    const sxStar = (((s * 197 + 43) % 997) / 997) * w;
    const syStar = (((s * 353 + 71) % 991) / 991) * h;
    const twinkle = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + s * 1.7));
    ctx.fillStyle =
      s % 3 === 0
        ? `rgba(186, 230, 253, ${twinkle.toFixed(3)})`
        : s % 3 === 1
          ? `rgba(240, 171, 252, ${(twinkle * 0.9).toFixed(3)})`
          : `rgba(255, 255, 255, ${(twinkle * 0.75).toFixed(3)})`;
    const sz = s % 7 === 0 ? 2 : 1;
    ctx.fillRect(Math.floor(sxStar), Math.floor(syStar), sz, sz);
  }

  // 96 Deterministic Light-Speed Radial Warp Streaks (zero per-frame allocations)
  // Calm core fade keeps foreground NPCs, terminals, and signs crisp and readable.
  const baseProj = minDim * 0.085;
  const calmRadius = minDim * 0.14;
  ctx.lineCap = 'round';
  for (let i = 0; i < 96; i++) {
    const angle = i * 2.399963229728653 + ((i % 7) - 3) * 0.045;
    const speed = 0.24 + (i % 9) * 0.032;
    const phase = (timeSec * speed + i * 0.61803398875) % 1;
    const zHead = 1.0 - phase * 0.955; // 1.0 -> 0.045
    const streakDepth = 0.06 + phase * 0.17 + (i % 5) * 0.015;
    const zTail = Math.min(1.06, zHead + streakDepth);

    const rHead = baseProj / zHead;
    const rTail = baseProj / zTail;
    if (rTail > maxSpan * 1.15) continue;

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const x1 = vpX + cosA * rTail;
    const y1 = vpY + sinA * rTail;
    const x2 = vpX + cosA * rHead;
    const y2 = vpY + sinA * rHead;

    // Smooth fade-in past central deck area so streaks accelerate toward the outer frame
    const radialRamp = Math.max(0, Math.min(1, (rHead - calmRadius * 0.45) / (calmRadius * 1.15)));
    const edgeFade =
      rHead > maxSpan * 0.92 ? Math.max(0, 1 - (rHead - maxSpan * 0.92) / (maxSpan * 0.25)) : 1;
    const alpha = (0.14 + phase * 0.72) * radialRamp * edgeFade;
    if (alpha <= 0.02) continue;

    const mod = i % 10;
    if (mod < 5) {
      // Crisp Ice Blue (#bae6fd / #38bdf8)
      ctx.strokeStyle =
        mod % 2 === 0
          ? `rgba(186, 230, 253, ${alpha.toFixed(3)})`
          : `rgba(56, 189, 248, ${(alpha * 0.92).toFixed(3)})`;
    } else if (mod < 9) {
      // Vibrant Magenta / Ultraviolet Plasma (#f0abfc / #e879f9)
      ctx.strokeStyle =
        mod % 2 === 0
          ? `rgba(240, 171, 252, ${(alpha * 0.9).toFixed(3)})`
          : `rgba(232, 121, 249, ${(alpha * 0.85).toFixed(3)})`;
    } else {
      // Pure white-hot starlight streak
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
    }

    ctx.lineWidth = phase > 0.72 ? 2.2 : phase > 0.42 ? 1.5 : 1.0;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Crisp glowing leading starlight tip on fast foreground streaks
    if (phase > 0.62 && radialRamp > 0.5) {
      ctx.fillStyle = `rgba(240, 249, 255, ${(alpha * 0.95).toFixed(3)})`;
      ctx.fillRect(Math.round(x2) - 1, Math.round(y2) - 1, 2, 2);
    }
  }
  ctx.restore();
}

/**
 * SCENERY 2: Deep Space Observational Station
 * View from inside a grand glass-domed Mega Space Station overlooking starfields,
 * glowing cosmic nebulae, and a tilted spiral galaxy beyond curved observatory glass.
 */
export function drawDeepSpaceStationBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const t = nowMs * 0.001;
  ctx.save();

  // 1. Deep Galactic Void Sky Gradient
  const spaceGrad = ctx.createLinearGradient(0, 0, 0, h);
  spaceGrad.addColorStop(0, '#020512');
  spaceGrad.addColorStop(0.55, '#060c24');
  spaceGrad.addColorStop(1, '#0c1636');
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Iridescent Cosmic Nebula Ribbons behind the dome glass
  const nebDriftX = Math.sin(t * 0.14) * 24;
  const cyanNeb = ctx.createRadialGradient(
    w * 0.28 + nebDriftX,
    h * 0.28,
    12,
    w * 0.28 + nebDriftX,
    h * 0.28,
    Math.max(220, w * 0.42)
  );
  cyanNeb.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
  cyanNeb.addColorStop(0.45, 'rgba(59, 130, 246, 0.09)');
  cyanNeb.addColorStop(1, 'rgba(6, 12, 36, 0)');
  ctx.fillStyle = cyanNeb;
  ctx.fillRect(0, 0, w, h);

  const violetNeb = ctx.createRadialGradient(
    w * 0.74 - nebDriftX,
    h * 0.42,
    10,
    w * 0.74 - nebDriftX,
    h * 0.42,
    Math.max(200, w * 0.38)
  );
  violetNeb.addColorStop(0, 'rgba(192, 132, 252, 0.18)');
  violetNeb.addColorStop(0.5, 'rgba(99, 102, 241, 0.08)');
  violetNeb.addColorStop(1, 'rgba(6, 12, 36, 0)');
  ctx.fillStyle = violetNeb;
  ctx.fillRect(0, 0, w, h);

  // 3. Prominent Tilted Spiral Galaxy shining beyond the observation glass
  const gx = w * 0.66;
  const gy = h * 0.30;
  const gScale = Math.max(58, Math.min(w, h) * 0.22);
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(-0.34);

  const coreHalo = ctx.createRadialGradient(0, 0, 2, 0, 0, gScale * 1.45);
  coreHalo.addColorStop(0, 'rgba(254, 249, 195, 0.78)');
  coreHalo.addColorStop(0.18, 'rgba(253, 186, 116, 0.36)');
  coreHalo.addColorStop(0.48, 'rgba(129, 140, 248, 0.18)');
  coreHalo.addColorStop(1, 'rgba(6, 12, 36, 0)');
  ctx.scale(1.65, 0.62);
  ctx.fillStyle = coreHalo;
  ctx.beginPath();
  ctx.arc(0, 0, gScale * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Rotating spiral arm dust lanes & luminous star knots
  for (let arm = 0; arm < 2; arm++) {
    const armOffset = arm * Math.PI + t * 0.025;
    for (let k = 1; k <= 18; k++) {
      const theta = armOffset + k * 0.26;
      const rad = (k / 18) * gScale * 1.3;
      const px = Math.cos(theta) * rad;
      const py = Math.sin(theta) * rad;
      const alpha = (1 - k / 20) * 0.52;
      ctx.fillStyle =
        k % 2 === 0
          ? `rgba(103, 232, 249, ${alpha.toFixed(3)})`
          : `rgba(216, 180, 254, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.5, 4.8 - k * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Deep-Field Twinkling Starlight & Distant Companion Galaxy Disk
  for (let i = 0; i < 88; i++) {
    const sx = (((i * 211 + 37) % 1009) / 1009) * w;
    const sy = (((i * 389 + 61) % 997) / 997) * (h * 0.88);
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.2 + (i % 5) * 0.35) + i * 1.3));
    const sz = i % 11 === 0 ? 3 : i % 4 === 0 ? 2 : 1;
    ctx.fillStyle =
      i % 7 === 0
        ? `rgba(165, 243, 252, ${twinkle.toFixed(3)})`
        : i % 5 === 0
          ? `rgba(254, 240, 138, ${(twinkle * 0.88).toFixed(3)})`
          : `rgba(241, 245, 249, ${(twinkle * 0.9).toFixed(3)})`;
    ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
    if (i % 15 === 0 && twinkle > 0.72) {
      ctx.fillStyle = `rgba(224, 242, 254, ${(twinkle * 0.45).toFixed(3)})`;
      ctx.fillRect(Math.floor(sx) - 3, Math.floor(sy) + 1, 8, 1);
      ctx.fillRect(Math.floor(sx) + 1, Math.floor(sy) - 3, 1, 8);
    }
  }

  // Secondary small edge-on Andromeda-like galaxy in upper left
  ctx.save();
  ctx.translate(w * 0.22, h * 0.20);
  ctx.rotate(0.42);
  const smallGal = ctx.createRadialGradient(0, 0, 1, 0, 0, 42);
  smallGal.addColorStop(0, 'rgba(255, 251, 235, 0.7)');
  smallGal.addColorStop(0.35, 'rgba(103, 232, 249, 0.28)');
  smallGal.addColorStop(1, 'rgba(6, 12, 36, 0)');
  ctx.scale(2.1, 0.45);
  ctx.fillStyle = smallGal;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Glass Dome Observatory Interior Framing (Mega Space Station Architecture)
  const domeCenterX = w * 0.5;
  const domeCenterY = h * 0.96;
  const domeRx = Math.max(w * 0.58, 340);
  const domeRy = Math.max(h * 0.88, 300);

  // Subtle curved glass reflection sheen streaks on observatory cupola
  const glassSheen = ctx.createLinearGradient(w * 0.18, 0, w * 0.55, h * 0.7);
  glassSheen.addColorStop(0, 'rgba(186, 230, 253, 0.055)');
  glassSheen.addColorStop(0.35, 'rgba(125, 211, 252, 0.015)');
  glassSheen.addColorStop(0.55, 'rgba(186, 230, 253, 0.045)');
  glassSheen.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glassSheen;
  ctx.fillRect(0, 0, w, h);

  // Curved concentric latitudinal dome glass purlins
  ctx.lineCap = 'round';
  for (const scaleFactor of [0.58, 0.84, 1.04]) {
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.lineWidth = scaleFactor > 0.95 ? 8 : 5;
    ctx.beginPath();
    ctx.ellipse(
      domeCenterX,
      domeCenterY,
      domeRx * scaleFactor,
      domeRy * scaleFactor,
      0,
      Math.PI * 1.03,
      Math.PI * 1.97
    );
    ctx.stroke();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(
      domeCenterX,
      domeCenterY + 2,
      domeRx * scaleFactor,
      domeRy * scaleFactor,
      0,
      Math.PI * 1.03,
      Math.PI * 1.97
    );
    ctx.stroke();
  }

  // Sweeping longitudinal steel geodesic dome ribs converging toward apex keystone
  const ribCount = 7;
  const apexX = w * 0.5;
  const apexY = -h * 0.06;
  for (let r = 0; r < ribCount; r++) {
    const frac = r / (ribCount - 1) - 0.5; // -0.5 .. +0.5
    const endX = domeCenterX + frac * w * 1.18;
    const ctrlX = domeCenterX + frac * w * 0.78;
    const ctrlY = h * 0.36;

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(apexX + frac * 110, apexY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(71, 85, 105, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(apexX + frac * 110, apexY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(apexX + frac * 110 - 1, apexY);
    ctx.quadraticCurveTo(ctrlX - 1, ctrlY, endX - 1, h);
    ctx.stroke();
  }

  // Lower Station Mezzanine Bulkhead Sill & Soft Telemetry Beacons
  const sillY = Math.round(h * 0.87);
  ctx.fillStyle = '#0c1324';
  ctx.fillRect(0, sillY, w, h - sillY);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, sillY, w, 6);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.fillRect(0, sillY, w, 2);

  const panelCols = Math.max(4, Math.ceil(w / 180));
  for (let c = 0; c < panelCols; c++) {
    const px = Math.round(c * (w / panelCols) + 28);
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(px, sillY + 12, 86, Math.max(12, h - sillY - 18));
    const pulse = 0.45 + 0.45 * Math.sin(t * 2.2 + c * 1.4);
    ctx.fillStyle =
      c % 2 === 0
        ? `rgba(34, 211, 238, ${pulse.toFixed(3)})`
        : `rgba(129, 140, 248, ${pulse.toFixed(3)})`;
    ctx.fillRect(px + 8, sillY + 18, 12, 3);
  }

  ctx.restore();
}

/**
 * SCENERY 3: Apocalyptic Asteroid Rain
 * Scorched world in flames with molten crimson-amber atmosphere, rising fire embers,
 * jagged volcanic silhouettes, and animated meteors streaking downward like rain.
 */
export function drawApocalypticAsteroidRainBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const t = nowMs * 0.001;
  ctx.save();

  // 1. Blazing Apocalyptic Sky Gradient (Charred Ash Zenith -> Molten Fire Horizon)
  const infernoGrad = ctx.createLinearGradient(0, 0, 0, h);
  infernoGrad.addColorStop(0, '#0d0306');
  infernoGrad.addColorStop(0.28, '#2b0809');
  infernoGrad.addColorStop(0.58, '#6b1410');
  infernoGrad.addColorStop(0.82, '#b93815');
  infernoGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = infernoGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Pulsing Thermal Firestorm Glow & Rolling Ash Smoke Clouds
  const thermalPulse = 0.24 + 0.08 * Math.sin(t * 2.1);
  const fireGlow = ctx.createRadialGradient(
    w * 0.5,
    h * 0.96,
    20,
    w * 0.5,
    h * 0.92,
    Math.max(w * 0.65, h * 0.65)
  );
  fireGlow.addColorStop(0, `rgba(253, 224, 71, ${(thermalPulse + 0.14).toFixed(3)})`);
  fireGlow.addColorStop(0.42, `rgba(249, 115, 22, ${thermalPulse.toFixed(3)})`);
  fireGlow.addColorStop(1, 'rgba(69, 10, 10, 0)');
  ctx.fillStyle = fireGlow;
  ctx.fillRect(0, 0, w, h);

  // Drifting dark volcanic ash plumes
  for (let c = 0; c < 7; c++) {
    const cx = ((c * 240 + t * 18) % (w + 340)) - 170;
    const cy = h * (0.14 + (c % 3) * 0.13);
    ctx.fillStyle = 'rgba(20, 6, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 + (c % 3) * 32, 24 + (c % 2) * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Animated Meteor & Asteroid Rain (18 blazing falling bodies across depth layers)
  const spanW = w + h * 0.85;
  const spanH = h + 180;
  for (let m = 0; m < 18; m++) {
    const depth = m % 3; // 0 = far, 1 = mid, 2 = close
    const speed = 0.18 + depth * 0.11 + (m % 5) * 0.03;
    const phase = (t * speed + ((m * 0.371) % 1)) % 1;
    const startX = (((m * 173 + 41) % 997) / 997) * spanW - h * 0.2;
    const mx = startX + phase * (h * 0.56);
    const my = -90 + phase * spanH;

    const tailLen = 58 + depth * 42 + (m % 4) * 14;
    const tailX = mx - tailLen * 0.54;
    const tailY = my - tailLen * 0.96;

    // Fiery plasma trail
    const trailGrad = ctx.createLinearGradient(tailX, tailY, mx, my);
    trailGrad.addColorStop(0, 'rgba(153, 27, 27, 0)');
    trailGrad.addColorStop(0.45, `rgba(234, 88, 12, ${(0.35 + depth * 0.16).toFixed(2)})`);
    trailGrad.addColorStop(0.82, `rgba(251, 146, 60, ${(0.62 + depth * 0.15).toFixed(2)})`);
    trailGrad.addColorStop(1, 'rgba(254, 249, 195, 0.96)');

    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = 2 + depth * 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(mx, my);
    ctx.stroke();

    // Glowing outer heat sheath around asteroid head
    const rockR = 2.6 + depth * 2.1;
    ctx.fillStyle = `rgba(249, 115, 22, ${(0.45 + depth * 0.15).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(mx, my, rockR * 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Charred rocky asteroid core + white-hot atmospheric entry edge
    ctx.fillStyle = '#3b1510';
    ctx.beginPath();
    ctx.arc(mx - rockR * 0.25, my - rockR * 0.25, rockR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(mx + rockR * 0.25, my + rockR * 0.25, rockR * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Trailing spark ember
    if (depth >= 1) {
      const sparkFrac = 0.35 + ((m * 19) % 4) * 0.12;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.fillRect(
        Math.round(mx - tailLen * 0.54 * sparkFrac - 1),
        Math.round(my - tailLen * 0.96 * sparkFrac - 2),
        2,
        2
      );
    }
  }

  // 4. Jagged Volcanic Ridge & Smoldering Fire Horizons
  ctx.fillStyle = '#1c0606';
  const ridgeCount = Math.max(8, Math.ceil(w / 140) + 1);
  for (let i = 0; i < ridgeCount; i++) {
    const rx = i * 140 - 40;
    const ry = h * (0.72 + (i % 3) * 0.045);
    ctx.beginPath();
    ctx.moveTo(rx - 30, h);
    ctx.lineTo(rx + 45, ry);
    ctx.lineTo(rx + 88, ry + 18);
    ctx.lineTo(rx + 145, ry - 10);
    ctx.lineTo(rx + 210, h);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing horizon flame band & rising embers
  const flameFloor = ctx.createLinearGradient(0, h * 0.82, 0, h);
  flameFloor.addColorStop(0, 'rgba(249, 115, 22, 0)');
  flameFloor.addColorStop(0.65, 'rgba(234, 88, 12, 0.34)');
  flameFloor.addColorStop(1, 'rgba(251, 191, 36, 0.48)');
  ctx.fillStyle = flameFloor;
  ctx.fillRect(0, Math.round(h * 0.82), w, Math.round(h * 0.18) + 2);

  for (let e = 0; e < 34; e++) {
    const ep = (t * (0.22 + (e % 5) * 0.06) + e * 0.19) % 1;
    const ex = (((e * 197 + 29) % 991) / 991) * w + Math.sin(t * 2.5 + e) * 18;
    const ey = h - ep * (h * 0.62);
    const alpha = Math.sin(ep * Math.PI) * 0.9;
    ctx.fillStyle =
      e % 3 === 0
        ? `rgba(254, 240, 138, ${alpha.toFixed(3)})`
        : `rgba(249, 115, 22, ${alpha.toFixed(3)})`;
    const esz = e % 4 === 0 ? 3 : 2;
    ctx.fillRect(Math.round(ex), Math.round(ey), esz, esz);
  }

  ctx.restore();
}

/**
 * SCENERY 4: Event Horizon
 * Locked close orbital view around a gargantuan Supermassive Black Hole with
 * relativistic photon sphere, tilted Doppler-bright accretion disk, and Einstein lensing.
 */
export function drawEventHorizonBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowMs: number
) {
  const t = nowMs * 0.001;
  ctx.save();

  // 1. Deep Relativistic Orbital Void Gradient
  const voidGrad = ctx.createLinearGradient(0, 0, 0, h);
  voidGrad.addColorStop(0, '#020107');
  voidGrad.addColorStop(0.55, '#070214');
  voidGrad.addColorStop(1, '#120624');
  ctx.fillStyle = voidGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Supermassive Singularity Geometry (centered slightly right/high of UI horizon)
  const bhX = w * 0.54;
  const bhY = h * 0.39 + Math.sin(t * 0.35) * 4;
  const bhR = Math.max(48, Math.min(w, h) * 0.145);

  // Outer Gravitational Lensing Halo
  const outerCorona = ctx.createRadialGradient(bhX, bhY, bhR * 0.85, bhX, bhY, bhR * 4.4);
  outerCorona.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
  outerCorona.addColorStop(0.24, 'rgba(192, 132, 252, 0.22)');
  outerCorona.addColorStop(0.55, 'rgba(88, 28, 135, 0.12)');
  outerCorona.addColorStop(1, 'rgba(2, 1, 7, 0)');
  ctx.fillStyle = outerCorona;
  ctx.fillRect(0, 0, w, h);

  // 3. Gravitationally Lensed Background Starfield (warped tangentially around Einstein radius)
  for (let i = 0; i < 92; i++) {
    const baseSx = (((i * 233 + 17) % 1009) / 1009) * w;
    const baseSy = (((i * 397 + 53) % 997) / 997) * h;
    const dx = baseSx - bhX;
    const dy = baseSy - bhY;
    const dist = Math.hypot(dx, dy);
    if (dist < bhR * 1.12) continue;

    const lensForce = Math.min(0.65, (bhR * 1.55) / Math.max(bhR * 1.2, dist));
    const sx = bhX + dx * (1 + lensForce * 0.24);
    const sy = bhY + dy * (1 + lensForce * 0.24);
    const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + i));

    if (dist < bhR * 2.55) {
      // Warped tangential Einstein arclet near the singularity shadow
      const angle = Math.atan2(dy, dx);
      ctx.strokeStyle =
        i % 3 === 0
          ? `rgba(253, 230, 138, ${(twinkle * 0.65).toFixed(3)})`
          : `rgba(216, 180, 254, ${(twinkle * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bhX, bhY, Math.hypot(sx - bhX, sy - bhY), angle - 0.06, angle + 0.06);
      ctx.stroke();
    } else {
      ctx.fillStyle =
        i % 6 === 0
          ? `rgba(216, 180, 254, ${twinkle.toFixed(3)})`
          : `rgba(226, 232, 240, ${(twinkle * 0.85).toFixed(3)})`;
      ctx.fillRect(Math.floor(sx), Math.floor(sy), i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
    }
  }

  const diskTilt = -0.19;

  // 4. Gravitationally Bent Rear Accretion Halo (Arches bending over top & bottom poles of shadow)
  ctx.save();
  ctx.translate(bhX, bhY);
  ctx.rotate(diskTilt);

  // Top lensed Einstein arch (light from rear of disk bent over the top)
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.38)';
  ctx.lineWidth = Math.max(8, bhR * 0.24);
  ctx.beginPath();
  ctx.ellipse(0, -bhR * 0.10, bhR * 1.38, bhR * 1.18, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
  ctx.lineWidth = Math.max(5, bhR * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, -bhR * 0.08, bhR * 1.24, bhR * 1.12, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
  ctx.lineWidth = Math.max(2, bhR * 0.05);
  ctx.beginPath();
  ctx.ellipse(0, -bhR * 0.06, bhR * 1.13, bhR * 1.07, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Bottom mirror lensed arch (underside of rear accretion disk bent underneath)
  ctx.strokeStyle = 'rgba(234, 88, 12, 0.56)';
  ctx.lineWidth = Math.max(4, bhR * 0.11);
  ctx.beginPath();
  ctx.ellipse(0, bhR * 0.08, bhR * 1.22, bhR * 1.09, 0, 0, Math.PI);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
  ctx.lineWidth = Math.max(1.5, bhR * 0.04);
  ctx.beginPath();
  ctx.ellipse(0, bhR * 0.06, bhR * 1.11, bhR * 1.04, 0, 0, Math.PI);
  ctx.stroke();

  // Rear equatorial accretion ring half
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
  ctx.lineWidth = Math.max(6, bhR * 0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, bhR * 3.15, bhR * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 5. Event Horizon Black Shadow & Luminous Photon Ring
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(bhX, bhY, bhR, 0, Math.PI * 2);
  ctx.fill();

  // Thin razor-sharp Photon Sphere Edge
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(bhX, bhY, bhR + 1, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Foreground Relativistic Accretion Disk (passes cleanly in FRONT of black singularity)
  ctx.save();
  ctx.translate(bhX, bhY);
  ctx.rotate(diskTilt);

  // Outer ultraviolet-magenta plasma dust band
  const diskGrad = ctx.createLinearGradient(-bhR * 3.5, 0, bhR * 3.5, 0);
  diskGrad.addColorStop(0, 'rgba(255, 251, 235, 0.95)'); // Doppler-bright approaching left limb
  diskGrad.addColorStop(0.24, 'rgba(251, 146, 60, 0.92)');
  diskGrad.addColorStop(0.55, 'rgba(234, 88, 12, 0.85)');
  diskGrad.addColorStop(0.84, 'rgba(168, 85, 247, 0.72)');
  diskGrad.addColorStop(1, 'rgba(88, 28, 135, 0.35)'); // Doppler-dimmed receding right limb

  ctx.strokeStyle = diskGrad;
  ctx.lineWidth = Math.max(10, bhR * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, bhR * 3.35, bhR * 0.44, 0, 0, Math.PI);
  ctx.stroke();

  // Inner incandescent white-gold plasma stream
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.92)';
  ctx.lineWidth = Math.max(3, bhR * 0.085);
  ctx.beginPath();
  ctx.ellipse(0, 0, bhR * 2.55, bhR * 0.31, 0, 0.04, Math.PI - 0.04);
  ctx.stroke();

  // Orbiting plasma knots along front accretion belt
  for (let k = 0; k < 10; k++) {
    const orbitPhase = (t * (0.28 + (k % 3) * 0.08) + k * 0.628) % Math.PI;
    const rx = bhR * (1.55 + (k % 4) * 0.42);
    const ry = rx * 0.132;
    const kx = Math.cos(orbitPhase) * rx;
    const ky = Math.sin(orbitPhase) * ry;
    const bright = 0.45 + 0.55 * (1 - orbitPhase / Math.PI);
    ctx.fillStyle = `rgba(254, 240, 138, ${bright.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(kx, ky, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}
