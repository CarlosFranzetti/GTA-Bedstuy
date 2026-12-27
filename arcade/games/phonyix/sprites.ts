// Enhanced pixel art sprites - smaller, more detailed
import type { PowerUpType } from './engine';

export function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number, rapidFire: boolean = false, spreadShot: boolean = false) {
  const p = s;

  // Engine exhaust - steady pulse
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#00ccff';
  const exhaustLen = 1.5 + Math.sin(frame * 0.15) * 0.5;
  ctx.fillRect(x - p * 0.5, y + p * 2.5, p, p * exhaustLen);
  ctx.fillStyle = '#0088cc';
  ctx.fillRect(x - p * 1.5, y + p * 2, p * 0.8, p * (exhaustLen * 0.5));
  ctx.fillRect(x + p * 0.7, y + p * 2, p * 0.8, p * (exhaustLen * 0.5));
  ctx.globalAlpha = 1;

  if (rapidFire) {
    ctx.globalAlpha = 0.12 + Math.sin(frame * 0.12) * 0.06;
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(x - p * 5, y - p * 4, p * 10, p * 8);
    ctx.globalAlpha = 1;
  }
  if (spreadShot) {
    ctx.globalAlpha = 0.1 + Math.sin(frame * 0.1) * 0.05;
    ctx.fillStyle = '#00aaff';
    ctx.fillRect(x - p * 5.5, y - p * 3, p * 11, p * 6);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = '#334466';
  ctx.fillRect(x - p * 2, y - p, p * 4, p * 3);
  ctx.fillStyle = '#446688';
  ctx.fillRect(x - p * 1.5, y - p * 0.5, p * 3, p * 1.5);
  ctx.fillStyle = '#223344';
  ctx.fillRect(x - p * 0.5, y - p * 0.5, p, p);

  ctx.fillStyle = '#5588aa';
  ctx.fillRect(x - p, y - p * 3, p * 2, p * 2);
  ctx.fillStyle = '#77aacc';
  ctx.fillRect(x - p * 0.5, y - p * 4, p, p);
  ctx.fillStyle = '#99ccee';
  ctx.fillRect(x - p * 0.25, y - p * 4.5, p * 0.5, p * 0.5);

  ctx.fillStyle = '#3355aa';
  ctx.fillRect(x - p * 4, y - p * 0.5, p * 2, p * 2.5);
  ctx.fillRect(x + p * 2, y - p * 0.5, p * 2, p * 2.5);
  ctx.fillStyle = '#2244aa';
  ctx.fillRect(x - p * 3.5, y, p, p * 0.5);
  ctx.fillRect(x + p * 2.5, y, p, p * 0.5);

  const tipPulse = 0.6 + Math.sin(frame * 0.08) * 0.4;
  ctx.fillStyle = '#00ddff';
  ctx.globalAlpha = tipPulse;
  ctx.fillRect(x - p * 5, y, p, p * 2);
  ctx.fillRect(x + p * 4, y, p, p * 2);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#225588';
  ctx.fillRect(x - p * 1.5, y + p * 2, p, p);
  ctx.fillRect(x + p * 0.5, y + p * 2, p, p);
  ctx.fillStyle = '#00aadd';
  const engineGlow = 0.8 + Math.sin(frame * 0.15) * 0.3;
  ctx.fillRect(x - p * 1.5, y + p * 2.5, p, p * engineGlow);
  ctx.fillRect(x + p * 0.5, y + p * 2.5, p, p * engineGlow);

  ctx.fillStyle = '#00ffcc';
  ctx.globalAlpha = 0.7;
  ctx.fillRect(x - p * 0.3, y - p * 2, p * 0.6, p * 0.6);
  ctx.globalAlpha = 1;
}

export function drawEnemy1(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number) {
  const p = s;
  const wingFlap = Math.sin(frame * 0.12) * p * 0.5;

  ctx.fillStyle = '#cc3333';
  ctx.fillRect(x - p * 1.5, y - p, p * 3, p * 2);
  ctx.fillStyle = '#ff5555';
  ctx.fillRect(x - p, y - p * 0.5, p * 2, p);

  ctx.fillStyle = '#ff6666';
  ctx.fillRect(x - p, y - p * 2, p * 2, p);
  ctx.fillStyle = '#ffaa00';
  ctx.fillRect(x, y - p * 2.5, p * 0.4, p * 0.5);

  ctx.fillStyle = '#ff2222';
  ctx.fillRect(x - p * 3, y - p * 0.5 + wingFlap, p * 1.5, p);
  ctx.fillRect(x + p * 1.5, y - p * 0.5 - wingFlap, p * 1.5, p);
  ctx.fillStyle = '#cc0000';
  ctx.fillRect(x - p * 3.5, y - p * 0.3 + wingFlap, p * 0.5, p * 0.6);
  ctx.fillRect(x + p * 3, y - p * 0.3 - wingFlap, p * 0.5, p * 0.6);

  const eyeBright = Math.sin(frame * 0.08) > 0 ? '#ffff44' : '#ffcc00';
  ctx.fillStyle = eyeBright;
  ctx.fillRect(x - p * 0.8, y - p * 1.5, p * 0.6, p * 0.6);
  ctx.fillRect(x + p * 0.2, y - p * 1.5, p * 0.6, p * 0.6);
}

// Purple enemy with sprouting Phoenix-style wings
// colorVariant: 0=normal purple, 1=wave2 teal/green sneaky
export function drawEnemy2(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number, diving: boolean = false, colorVariant: number = 0) {
  const p = s;
  const pulse = Math.sin(frame * 0.08) * p * 0.3;

  const wingPhase = frame * 0.06;
  const wingSpread = 2 + Math.sin(wingPhase) * 1.5;
  const wingFlap = Math.sin(frame * 0.15) * p * 0.8;
  const diveWingBoost = diving ? 1.5 : 1.0;

  // Color palette based on variant
  const isWave2 = colorVariant === 1;
  const bodyColor1 = isWave2 ? '#117744' : '#7722cc';
  const bodyColor2 = isWave2 ? '#22aa66' : '#aa44ff';
  const wingColor1 = isWave2 ? '#11aa55' : '#9933ee';
  const wingColor2 = isWave2 ? '#33cc77' : '#bb55ff';
  const wingTipColor = isWave2 ? '#55ff99' : '#dd88ff';
  const crestColor1 = isWave2 ? '#33dd88' : '#cc44ff';
  const crestColor2 = isWave2 ? '#66ffaa' : '#ff66ff';
  const auraColor = isWave2 ? '#22ff88' : '#cc44ff';
  const eyeColor = isWave2 ? '#ff8800' : '#00ffff';
  const eyeHighlight = isWave2 ? '#ffaa44' : '#88ffff';
  const tailColor1 = isWave2 ? '#0d8844' : '#8833dd';
  const tailColor2 = isWave2 ? '#22aa55' : '#aa55ee';
  const crestSideColor = isWave2 ? '#22bb66' : '#bb44ee';

  // Left wing
  ctx.fillStyle = wingColor1;
  ctx.fillRect(x - p * (2 + wingSpread * diveWingBoost), y - p * 0.5 + wingFlap, p * wingSpread * diveWingBoost, p * 1.2);
  ctx.fillStyle = wingColor2;
  ctx.fillRect(x - p * (1.5 + wingSpread * 0.7 * diveWingBoost), y - p * 1 + wingFlap * 0.7, p * (wingSpread * 0.5 * diveWingBoost), p * 0.8);
  ctx.fillStyle = wingTipColor;
  ctx.fillRect(x - p * (2.2 + wingSpread * diveWingBoost), y - p * 0.3 + wingFlap, p * 0.6, p * 0.8);
  ctx.fillRect(x - p * (2 + wingSpread * diveWingBoost), y + p * 0.3 + wingFlap, p * 0.4, p * 0.6);

  // Right wing
  ctx.fillStyle = wingColor1;
  ctx.fillRect(x + p * 2, y - p * 0.5 - wingFlap, p * wingSpread * diveWingBoost, p * 1.2);
  ctx.fillStyle = wingColor2;
  ctx.fillRect(x + p * (1.5 + wingSpread * 0.2 * diveWingBoost), y - p * 1 - wingFlap * 0.7, p * (wingSpread * 0.5 * diveWingBoost), p * 0.8);
  ctx.fillStyle = wingTipColor;
  ctx.fillRect(x + p * (1.6 + wingSpread * diveWingBoost), y - p * 0.3 - wingFlap, p * 0.6, p * 0.8);
  ctx.fillRect(x + p * (1.6 + wingSpread * diveWingBoost), y + p * 0.3 - wingFlap, p * 0.4, p * 0.6);

  // Energy aura
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = auraColor;
  ctx.fillRect(x - p * 2.5 - pulse, y - p * 2, p * 5 + pulse * 2, p * 3.5);
  ctx.globalAlpha = 1;

  // Main body
  ctx.fillStyle = bodyColor1;
  ctx.fillRect(x - p * 2, y - p * 1.5, p * 4, p * 3);
  ctx.fillStyle = bodyColor2;
  ctx.fillRect(x - p * 1.5, y - p, p * 3, p * 2);

  // Head crest
  ctx.fillStyle = crestColor1;
  ctx.fillRect(x - p * 0.5, y - p * 2.5, p, p);
  ctx.fillStyle = crestColor2;
  ctx.fillRect(x - p * 0.3, y - p * 3, p * 0.6, p * 0.5);
  ctx.fillStyle = crestSideColor;
  ctx.fillRect(x - p * 1.2, y - p * 2.2, p * 0.5, p * 0.7);
  ctx.fillRect(x + p * 0.7, y - p * 2.2, p * 0.5, p * 0.7);

  // Eyes
  ctx.fillStyle = eyeColor;
  ctx.fillRect(x - p, y - p, p * 0.8, p * 0.8);
  ctx.fillRect(x + p * 0.2, y - p, p * 0.8, p * 0.8);
  ctx.fillStyle = eyeHighlight;
  ctx.fillRect(x - p * 0.8, y - p * 0.8, p * 0.3, p * 0.3);
  ctx.fillRect(x + p * 0.4, y - p * 0.8, p * 0.3, p * 0.3);

  // Tail feathers
  ctx.fillStyle = tailColor1;
  ctx.fillRect(x - p * 0.8, y + p * 1, p * 0.5, p * 1);
  ctx.fillRect(x + p * 0.3, y + p * 1, p * 0.5, p * 1);
  ctx.fillStyle = tailColor2;
  ctx.fillRect(x - p * 0.3, y + p * 1.2, p * 0.6, p * 0.8);
}

interface PartInfo {
  hp: number;
  maxHp: number;
  alive: boolean;
}

export function drawMothership(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  cells: { alive: boolean; hp: number; isCore: boolean; part?: string }[][],
  cols: number, rows: number, cellSize: number, frame: number,
  leftArm: PartInfo, rightArm: PartInfo, center: PartInfo
) {
  const left = x - (cols * cellSize) / 2;
  const top = y;

  // Glow underneath
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#ffaa00';
  const glowH = 30 + Math.sin(frame * 0.02) * 10;
  ctx.fillRect(left - 5, top + rows * cellSize, cols * cellSize + 10, glowH);
  ctx.globalAlpha = 1;

  // Draw hull/strut cells (no part) - includes bottom hull armor
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cells[r]?.[c];
      if (!cell || !cell.alive || cell.part) continue;
      const cx = left + c * cellSize;
      const cy = top + r * cellSize;
      // Bottom hull rows get different color
      if (r >= rows - 4) {
        ctx.fillStyle = '#555544';
        ctx.fillRect(cx, cy, cellSize, cellSize);
        ctx.fillStyle = '#444433';
        ctx.fillRect(cx, cy, cellSize, 0.5);
        ctx.fillRect(cx, cy, 0.5, cellSize);
        // Rivets on hull
        if ((r + c) % 3 === 0) {
          ctx.fillStyle = '#777766';
          ctx.fillRect(cx + cellSize * 0.3, cy + cellSize * 0.3, cellSize * 0.4, cellSize * 0.4);
        }
      } else {
        ctx.fillStyle = '#886600';
        ctx.fillRect(cx, cy, cellSize, cellSize);
        ctx.fillStyle = '#665500';
        ctx.fillRect(cx, cy, cellSize, 0.5);
        ctx.fillRect(cx, cy, 0.5, cellSize);
      }
    }
  }

  // Draw each part
  const drawPart = (partName: string, part: PartInfo, color1: string, color2: string, eyeColor: string) => {
    if (!part.alive) return;
    const hpRatio = part.hp / part.maxHp;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = cells[r]?.[c];
        if (!cell || !cell.alive || cell.part !== partName) continue;
        const cx = left + c * cellSize;
        const cy = top + r * cellSize;

        ctx.fillStyle = hpRatio > 0.5 ? color1 : color2;
        ctx.fillRect(cx, cy, cellSize, cellSize);
        ctx.fillStyle = '#111111';
        ctx.globalAlpha = 0.3;
        ctx.fillRect(cx, cy, cellSize, 0.5);
        ctx.fillRect(cx, cy, 0.5, cellSize);
        ctx.globalAlpha = 1;
      }
    }

    // Find bounds
    let pLeft = cols, pRight = 0, pTop = rows, pBottom = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (cells[r]?.[c]?.part === partName && cells[r][c].alive) {
          pLeft = Math.min(pLeft, c); pRight = Math.max(pRight, c);
          pTop = Math.min(pTop, r); pBottom = Math.max(pBottom, r);
        }
      }
    }
    if (pLeft > pRight) return;

    const px = left + pLeft * cellSize;
    const py = top + pTop * cellSize;
    const pw = (pRight - pLeft + 1) * cellSize;
    const ph = (pBottom - pTop + 1) * cellSize;

    // Eyes
    const eyeY = py + ph * 0.25;
    const eyeW = Math.max(1, pw * 0.15);
    const eyeH = Math.max(1, cellSize * 0.5);
    ctx.fillStyle = eyeColor;
    ctx.fillRect(px + pw * 0.25, eyeY, eyeW, eyeH);
    ctx.fillRect(px + pw * 0.6, eyeY, eyeW, eyeH);
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(px + pw * 0.28, eyeY + eyeH * 0.2, Math.max(0.5, eyeW * 0.4), Math.max(0.5, eyeH * 0.6));
    ctx.fillRect(px + pw * 0.63, eyeY + eyeH * 0.2, Math.max(0.5, eyeW * 0.4), Math.max(0.5, eyeH * 0.6));

    // Maw for center
    if (partName === 'center') {
      const mawY = py + ph * 0.55;
      ctx.fillStyle = '#220000';
      ctx.fillRect(px + pw * 0.15, mawY, pw * 0.7, Math.max(1, cellSize * 0.5));
      ctx.fillStyle = '#ccccaa';
      for (let t = 0; t < 6; t++) {
        const fx = px + pw * 0.17 + t * (pw * 0.66 / 6);
        ctx.fillRect(fx, mawY, Math.max(0.5, pw * 0.04), Math.max(0.5, cellSize * (0.2 + (t % 2) * 0.15)));
      }
    }

    // Gun barrels on arms
    if (partName === 'leftArm' || partName === 'rightArm') {
      ctx.fillStyle = '#666666';
      ctx.fillRect(px + pw * 0.3, py + ph - cellSize * 0.3, Math.max(1, pw * 0.15), cellSize * 0.8);
      ctx.fillRect(px + pw * 0.55, py + ph - cellSize * 0.3, Math.max(1, pw * 0.15), cellSize * 0.8);
      ctx.fillStyle = frame % 10 < 4 ? '#ff4444' : '#444444';
      ctx.fillRect(px + pw * 0.3, py + ph + cellSize * 0.3, Math.max(1, pw * 0.15), cellSize * 0.2);
      ctx.fillRect(px + pw * 0.55, py + ph + cellSize * 0.3, Math.max(1, pw * 0.15), cellSize * 0.2);
    }

    // Damage cracks
    if (hpRatio < 0.6) {
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = 0.5;
      const crackCount = Math.floor((1 - hpRatio) * 6);
      for (let i = 0; i < crackCount; i++) {
        const crx = px + ((i * 37 + 13) % 100) / 100 * pw;
        const cry = py + ((i * 53 + 7) % 100) / 100 * ph;
        ctx.fillRect(crx, cry, cellSize * 0.3, cellSize * 0.1);
        ctx.fillRect(crx, cry, cellSize * 0.1, cellSize * 0.3);
      }
      ctx.globalAlpha = 1;
    }

    // Sparks when low
    if (hpRatio < 0.3) {
      const sparkPulse = Math.sin(frame * 0.1) * 0.2;
      ctx.globalAlpha = 0.6 + sparkPulse;
      const sparkColors = ['#ff4400', '#ffaa00', '#ff0000'];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = sparkColors[i];
        const sx = px + ((frame * 7 + i * 41) % 100) / 100 * pw;
        const sy = py + ((frame * 11 + i * 31) % 100) / 100 * ph;
        ctx.fillRect(sx, sy, cellSize * 0.2, cellSize * 0.2);
      }
      ctx.globalAlpha = 1;
    }

    // HP bar per part
    const barW = pw * 0.8;
    const barH = Math.max(1, cellSize * 0.3);
    const barX = px + (pw - barW) / 2;
    const barY = py - cellSize * 0.6;
    ctx.fillStyle = '#222222';
    ctx.fillRect(barX - 0.5, barY - 0.5, barW + 1, barH + 1);
    ctx.fillStyle = '#330000';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = hpRatio > 0.5 ? '#00ff00' : hpRatio > 0.25 ? '#ffaa00' : '#ff0000';
    ctx.fillRect(barX, barY, barW * hpRatio, barH);
  };

  drawPart('leftArm', leftArm, '#883333', '#662222', '#ff2200');
  drawPart('rightArm', rightArm, '#883333', '#662222', '#ff2200');
  drawPart('center', center, '#660044', '#440022', '#ff00ff');

  // Shield indicator on center if arms still alive
  if (center.alive && (leftArm.alive || rightArm.alive)) {
    ctx.globalAlpha = 0.15 + Math.sin(frame * 0.08) * 0.08;
    let cLeft = cols, cRight = 0, cTop = rows, cBottom = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (cells[r]?.[c]?.part === 'center' && cells[r][c].alive) {
          cLeft = Math.min(cLeft, c); cRight = Math.max(cRight, c);
          cTop = Math.min(cTop, r); cBottom = Math.max(cBottom, r);
        }
      }
    }
    if (cLeft <= cRight) {
      const shieldX = left + cLeft * cellSize - cellSize;
      const shieldY = top + cTop * cellSize - cellSize;
      const shieldW = (cRight - cLeft + 1) * cellSize + cellSize * 2;
      const shieldH = (cBottom - cTop + 1) * cellSize + cellSize * 2;
      ctx.fillStyle = '#8800ff';
      ctx.fillRect(shieldX, shieldY, shieldW, shieldH);
    }
    ctx.globalAlpha = 1;
  }
}

// Large bomb projectile from mothership eyes
export function drawBomb(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number) {
  const p = s;

  // Outer glow
  ctx.globalAlpha = 0.3 + Math.sin(frame * 0.15) * 0.1;
  ctx.fillStyle = '#ff4400';
  ctx.fillRect(x - p * 2, y - p * 2, p * 4, p * 4);
  ctx.globalAlpha = 1;

  // Main bomb body
  ctx.fillStyle = '#880000';
  ctx.fillRect(x - p * 1.5, y - p * 1.5, p * 3, p * 3);
  ctx.fillStyle = '#cc2200';
  ctx.fillRect(x - p, y - p, p * 2, p * 2);

  // Core flash
  ctx.fillStyle = frame % 8 < 4 ? '#ffff00' : '#ff8800';
  ctx.fillRect(x - p * 0.5, y - p * 0.5, p, p);

  // Trail
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#ff6600';
  ctx.fillRect(x - p * 0.8, y - p * 3, p * 1.6, p * 1.5);
  ctx.fillStyle = '#ff2200';
  ctx.fillRect(x - p * 0.5, y - p * 4, p, p);
  ctx.globalAlpha = 1;
}

export function drawBoss(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number, hp: number, maxHp: number) {
  const p = s;
  const breathe = Math.sin(frame * 0.04) * p;
  const coreFlash = Math.sin(frame * 0.1);

  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#ff6600';
  ctx.fillRect(x - p * 8 - breathe * 1.5, y - p * 5, p * 16 + breathe * 3, p * 10);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#664400';
  ctx.fillRect(x - p * 7 - breathe, y - p * 3.5, p * 14 + breathe * 2, p * 7);
  ctx.fillStyle = '#885500';
  ctx.fillRect(x - p * 6 - breathe * 0.7, y - p * 3, p * 12 + breathe * 1.4, p * 6);
  ctx.fillStyle = '#aa6600';
  ctx.fillRect(x - p * 5, y - p * 2, p * 10, p * 4);
  ctx.fillStyle = '#553300';
  ctx.fillRect(x - p * 6, y, p * 12, p * 0.5);
  ctx.fillRect(x - p * 6, y - p * 2, p * 12, p * 0.5);

  ctx.fillStyle = '#ff7700';
  ctx.fillRect(x - p * 4, y - p * 2, p * 8, p * 4);
  ctx.fillStyle = '#cc5500';
  ctx.fillRect(x - p * 3, y - p * 1, p * 6, p * 2);

  const coreColor = coreFlash > 0.3 ? '#ff0000' : coreFlash > -0.3 ? '#ffaa00' : '#ffff00';
  ctx.fillStyle = coreColor;
  ctx.fillRect(x - p * 2, y - p, p * 4, p * 2);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.5 + coreFlash * 0.3;
  ctx.fillRect(x - p, y - p * 0.5, p * 2, p);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(x - p * 4, y - p * 2.5, p * 2, p * 2);
  ctx.fillRect(x + p * 2, y - p * 2.5, p * 2, p * 2);
  ctx.fillStyle = '#ff88ff';
  ctx.fillRect(x - p * 3.5, y - p * 2, p, p);
  ctx.fillRect(x + p * 2.5, y - p * 2, p, p);

  ctx.fillStyle = '#666666';
  ctx.fillRect(x - p * 5, y + p * 2, p * 1.5, p * 2);
  ctx.fillRect(x + p * 3.5, y + p * 2, p * 1.5, p * 2);
  ctx.fillStyle = frame % 15 < 5 ? '#ff4444' : '#444444';
  ctx.fillRect(x - p * 5, y + p * 3.5, p * 1.5, p * 0.5);
  ctx.fillRect(x + p * 3.5, y + p * 3.5, p * 1.5, p * 0.5);

  const barW = p * 12;
  const barH = p * 1.2;
  const barY = y - p * 5.5;
  ctx.fillStyle = '#222222';
  ctx.fillRect(x - barW / 2 - 1, barY - 1, barW + 2, barH + 2);
  ctx.fillStyle = '#330000';
  ctx.fillRect(x - barW / 2, barY, barW, barH);
  const hpRatio = hp / maxHp;
  ctx.fillStyle = hpRatio > 0.5 ? '#00ff00' : hpRatio > 0.25 ? '#ffaa00' : '#ff0000';
  ctx.fillRect(x - barW / 2, barY, barW * hpRatio, barH);
}

export function drawBullet(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, isEnemy: boolean) {
  const p = s;
  if (isEnemy) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x - p, y - p * 0.5, p * 2, p * 3);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(x - p * 0.5, y, p, p * 2);
    ctx.fillStyle = '#ffaa44';
    ctx.fillRect(x - p * 0.25, y + p * 0.5, p * 0.5, p);
  } else {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(x - p * 0.75, y - p, p * 1.5, p * 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(x - p * 0.5, y - p * 2, p, p * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - p * 0.25, y - p * 2.5, p * 0.5, p * 1.5);
  }
}

export function drawExplosion(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, frame: number, maxFrames: number) {
  // Guard against negative frames (staggered explosions)
  if (frame < 0) return;

  const progress = frame / maxFrames;
  const radius = Math.max(0.1, s * 4 * (1 + progress * 3)); // ensure radius is always positive
  const alpha = Math.max(0, 1 - progress);
  const colors = ['#ff4400', '#ff6600', '#ffaa00', '#ffff00', '#ffffff', '#ff00ff'];

  ctx.globalAlpha = alpha * 0.3;
  ctx.strokeStyle = '#ffaa00';
  ctx.lineWidth = s * 0.5;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.2, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + frame * 0.15;
    const dist = radius * progress * (0.5 + (i % 3) * 0.25);
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist;
    const size = s * (1 - progress) * (1.5 + (i % 2));
    ctx.globalAlpha = alpha * (0.5 + (i % 2) * 0.5);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(px - size / 2, py - size / 2, size, size);
  }

  if (progress < 0.3) {
    ctx.globalAlpha = (1 - progress / 0.3) * 0.8;
    ctx.fillStyle = '#ffffff';
    const flashSize = s * 3 * (1 - progress / 0.3);
    ctx.fillRect(x - flashSize, y - flashSize, flashSize * 2, flashSize * 2);
  }
  ctx.globalAlpha = 1;
}

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, brightness: number) {
  const size = brightness > 0.7 ? 2 : 1;
  ctx.fillStyle = `rgba(255, 255, 230, ${brightness * 0.9})`;
  ctx.fillRect(x, y, size, size);
  if (brightness > 0.8) {
    ctx.globalAlpha = brightness * 0.3;
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillRect(x, y - 1, 1, 3);
    ctx.globalAlpha = 1;
  }
}

export function drawDamageFlash(ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) {
  ctx.globalAlpha = intensity * 0.4;
  ctx.fillStyle = '#ff0000';
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

export function drawShieldBar(ctx: CanvasRenderingContext2D, x: number, y: number, lives: number, maxLives: number) {
  const barW = 40;
  const barH = 5;
  ctx.fillStyle = '#333333';
  ctx.fillRect(x - 1, y - 1, barW + 2, barH + 2);
  ctx.fillStyle = '#1a0000';
  ctx.fillRect(x, y, barW, barH);
  const ratio = Math.max(0, lives / maxLives);
  ctx.fillStyle = ratio > 0.5 ? '#00ff88' : ratio > 0.25 ? '#ffaa00' : '#ff4444';
  ctx.fillRect(x, y, barW * ratio, barH);
  ctx.fillStyle = '#888888';
  ctx.font = '4px "Press Start 2P"';
  ctx.textAlign = 'left';
  ctx.fillText('SHIELD', x, y - 3);
}

export function drawPowerUp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, type: PowerUpType, frame: number) {
  const p = s;
  const bob = Math.sin(frame * 0.1) * p;
  const glow = 0.3 + Math.sin(frame * 0.15) * 0.15;
  const cy = y + bob;

  ctx.globalAlpha = glow;
  const auraColor = type === 'shield' ? '#00ff88' : type === 'rapidfire' ? '#ffaa00' : '#00aaff';
  ctx.fillStyle = auraColor;
  ctx.fillRect(x - p * 3.5, cy - p * 3.5, p * 7, p * 7);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#222244';
  ctx.fillRect(x - p * 2.5, cy - p * 2.5, p * 5, p * 5);
  ctx.fillStyle = '#334466';
  ctx.fillRect(x - p * 2, cy - p * 2, p * 4, p * 4);

  if (type === 'shield') {
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(x - p * 1.5, cy - p * 1.5, p * 3, p * 0.8);
    ctx.fillRect(x - p * 1.5, cy - p * 0.7, p * 3, p * 2);
    ctx.fillRect(x - p, cy + p * 1.3, p * 2, p * 0.5);
    ctx.fillStyle = '#00aa55';
    ctx.fillRect(x - p * 0.5, cy - p * 0.5, p, p);
  } else if (type === 'rapidfire') {
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(x, cy - p * 1.5, p * 1.5, p);
    ctx.fillRect(x - p * 0.5, cy - p * 0.5, p * 2, p);
    ctx.fillRect(x - p * 0.5, cy + p * 0.5, p * 1.5, p);
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(x, cy - p * 0.5, p, p);
  } else {
    ctx.fillStyle = '#00aaff';
    ctx.fillRect(x - p * 1.2, cy - p * 1, p * 0.6, p * 2);
    ctx.fillRect(x - p * 0.3, cy - p * 1.5, p * 0.6, p * 2.5);
    ctx.fillRect(x + p * 0.6, cy - p * 1, p * 0.6, p * 2);
    ctx.fillStyle = '#66ccff';
    ctx.fillRect(x - p * 1.2, cy - p * 1.3, p * 0.6, p * 0.3);
    ctx.fillRect(x - p * 0.3, cy - p * 1.8, p * 0.6, p * 0.3);
    ctx.fillRect(x + p * 0.6, cy - p * 1.3, p * 0.6, p * 0.3);
  }

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.5 + Math.sin(frame * 0.2) * 0.3;
  const sparklePos = (frame * 0.05) % 4;
  if (sparklePos < 1) ctx.fillRect(x - p * 2.5, cy - p * 2.5, p * 0.5, p * 0.5);
  else if (sparklePos < 2) ctx.fillRect(x + p * 2, cy - p * 2.5, p * 0.5, p * 0.5);
  else if (sparklePos < 3) ctx.fillRect(x + p * 2, cy + p * 2, p * 0.5, p * 0.5);
  else ctx.fillRect(x - p * 2.5, cy + p * 2, p * 0.5, p * 0.5);
  ctx.globalAlpha = 1;
}
