import { drawPlayer, drawEnemy1, drawEnemy2, drawBoss, drawBullet, drawExplosion, drawStar, drawDamageFlash, drawShieldBar, drawPowerUp, drawMothership, drawBomb } from './sprites';
import { playShoot, playExplosion, playPlayerHit, playWaveComplete, playGameOver } from './audio';

// Game constants
const GAME_W = 240;
const GAME_H = 400;
const BULLET_SPEED = 3.5;
const ENEMY_BULLET_SPEED = 1.8;
const SHOOT_COOLDOWN = 14;
const PIXEL = 3;
const PLAYER_PIXEL = 2.4;
const MAX_PLAYER_BULLETS = 5;

// Physics constants
const FRICTION = 0.90;
const TOUCH_ACCEL = 0.15;
const MAX_VELOCITY = 4.2;

// Power-up constants
const POWERUP_DROP_CHANCE = 0.15;
const POWERUP_SPEED = 1.0;
const POWERUP_DURATION = 600;

// Bomb constants
const BOMB_INTERVAL = 1200; // every 20 seconds at 60fps
const BOMB_SPEED = 1.2;
const BOMB_SIZE = 8;

interface Entity {
  x: number; y: number; w: number; h: number; alive: boolean;
}
interface Bullet extends Entity { isEnemy: boolean; isBomb?: boolean; }
interface Enemy extends Entity {
  type: number; hp: number; frame: number; maxHp: number;
  targetX: number; targetY: number;
  vx: number; vy: number;
  behaviorTimer: number;
  behaviorPhase: number;
  diving: boolean;
  diveStartY: number;
  homeX: number;
  homeY: number;
  scale?: number;       // for smaller wave2 birds
  speedMult?: number;   // for faster wave2 birds
  colorVariant?: number; // 0=normal, 1=wave2
  sneaky?: boolean;      // sneaky movement pattern
}
interface Explosion { x: number; y: number; frame: number; maxFrames: number; }
interface Star { x: number; y: number; speed: number; brightness: number; }

export type PowerUpType = 'shield' | 'rapidfire' | 'spread';
interface PowerUp extends Entity {
  type: PowerUpType;
  frame: number;
}

// Mothership for level 3
interface MothershipCell {
  alive: boolean;
  hp: number;
  isCore: boolean;
  part?: 'leftArm' | 'rightArm' | 'center';
}

interface MothershipPart {
  hp: number;
  maxHp: number;
  alive: boolean;
}

interface Mothership {
  x: number;
  y: number;
  targetY: number;
  cells: MothershipCell[][];
  cols: number;
  rows: number;
  cellSize: number;
  alive: boolean;
  frame: number;
  phase: 'waiting' | 'descending' | 'attacking';
  waitTimer: number;
  leftArm: MothershipPart;
  rightArm: MothershipPart;
  center: MothershipPart;
  vx: number;
  dodgeTimer: number;
  bombTimer: number;
}

export interface GameState {
  player: Entity;
  bullets: Bullet[];
  enemies: Enemy[];
  explosions: Explosion[];
  stars: Star[];
  powerUps: PowerUp[];
  score: number;
  lives: number;
  round: number;
  level: number;
  state: 'title' | 'playing' | 'gameover' | 'waveclear' | 'victory';
  frame: number;
  shootCooldown: number;
  waveTimer: number;
  inputX: number;
  shooting: boolean;
  hiScore: number;
  invincible: number;
  playerVelocity: number;
  targetInputX: number;
  damageFlash: number;
  screenShake: number;
  rapidFireTimer: number;
  spreadShotTimer: number;
  powerUpMessage: string;
  powerUpMessageTimer: number;
  gameOverTimer: number;
  mothership: Mothership | null;
  levelLabel: string;
  levelLabelTimer: number;
  subWave: number;       // for multi-wave levels (level 2 has 2 waves)
  stageClearTimer: number; // brief "STAGE CLEAR" text between sub-waves
}

export function createGame(): GameState {
  const stars: Star[] = [];
  for (let i = 0; i < 80; i++) {
    stars.push({
      x: Math.random() * GAME_W,
      y: Math.random() * GAME_H,
      speed: 0.15 + Math.random() * 1.0,
      brightness: 0.15 + Math.random() * 0.85,
    });
  }
  return {
    player: { x: GAME_W / 2, y: GAME_H - 40, w: 8 * PLAYER_PIXEL, h: 6 * PLAYER_PIXEL, alive: true },
    bullets: [],
    enemies: [],
    explosions: [],
    stars,
    powerUps: [],
    score: 0,
    lives: 1,
    round: 0,
    level: 0,
    state: 'title',
    frame: 0,
    shootCooldown: 0,
    waveTimer: 0,
    inputX: GAME_W / 2,
    shooting: false,
    hiScore: parseInt(localStorage.getItem('phoenix_hiscore') || '0', 10),
    invincible: 0,
    playerVelocity: 0,
    targetInputX: GAME_W / 2,
    damageFlash: 0,
    screenShake: 0,
    rapidFireTimer: 0,
    spreadShotTimer: 0,
    powerUpMessage: '',
    powerUpMessageTimer: 0,
    gameOverTimer: 0,
    mothership: null,
    levelLabel: '',
    levelLabelTimer: 0,
    subWave: 0,
    stageClearTimer: 0,
  };
}

function getDifficulty(round: number) {
  return {
    enemyShootChance: 0.0006 + round * 0.0005,
    diveChance: 0.00035 + round * 0.00035,
    bossShootInterval: Math.max(55, 95 - round * 10),
    bossSpreadCount: 2 + Math.floor(round / 2),
    enemyBulletSpeed: 1.3 + round * 0.17,
    mothershipShootChance: 0.0035 + round * 0.0023,
  };
}

function createEnemy(x: number, y: number, type: number, round: number, opts?: { scale?: number; speedMult?: number; colorVariant?: number; sneaky?: boolean }): Enemy {
  const hp = type === 3 ? 10 + round * 2 : type === 2 ? 2 : 1;
  return {
    x, y,
    w: type === 3 ? 10 * PIXEL : 6 * PIXEL * (opts?.scale ?? 1),
    h: type === 3 ? 5 * PIXEL : 4 * PIXEL * (opts?.scale ?? 1),
    alive: true, type, hp, maxHp: hp, frame: 0,
    targetX: x, targetY: y,
    vx: 0, vy: 0,
    behaviorTimer: Math.random() * 120,
    behaviorPhase: 0,
    diving: false,
    diveStartY: y,
    homeX: x,
    homeY: y,
    scale: opts?.scale,
    speedMult: opts?.speedMult,
    colorVariant: opts?.colorVariant ?? 0,
    sneaky: opts?.sneaky,
  };
}

function createMothership(round: number): Mothership {
  const cols = 35;
  const rows = 15; // increased from 11 to add destructible hull beneath
  const cellSize = PIXEL * 1.8;
  const cells: MothershipCell[][] = [];
  
  const armHp = 8 + round * 3;
  const centerHp = 15 + round * 5;
  
  const leftArmCols = [4, 10];
  const centerCols = [14, 21];
  const rightArmCols = [25, 31];
  
  for (let r = 0; r < rows; r++) {
    cells[r] = [];
    for (let c = 0; c < cols; c++) {
      // Main parts (rows 2 to rows-6 for parts, leaving bottom 4 rows for hull)
      const partTop = 2;
      const partBottom = rows - 4; // row 11
      const inLeftArm = c >= leftArmCols[0] && c < leftArmCols[1] && r >= partTop && r < partBottom - 2;
      const inRightArm = c >= rightArmCols[0] && c < rightArmCols[1] && r >= partTop && r < partBottom - 2;
      const inCenter = c >= centerCols[0] && c < centerCols[1] && r >= 1 && r < partBottom - 1;
      
      // Struts between parts
      const strutRow = r >= 4 && r <= 6;
      const leftStrut = strutRow && c >= leftArmCols[1] && c < centerCols[0];
      const rightStrut = strutRow && c >= centerCols[1] && c < rightArmCols[0];
      
      // Destructible hull beneath the nest (rows partBottom to rows-1)
      // This creates armor plating the player must shoot through
      const hullBottom = r >= partBottom && r < rows;
      const hullInRange = hullBottom && c >= 3 && c < cols - 3;
      // Make hull have gaps for visual interest
      const hullGap = hullBottom && (c === 12 || c === 13 || c === 21 || c === 22);
      const inHull = hullInRange && !hullGap;
      
      const isCore = inLeftArm || inRightArm || inCenter;
      const inShape = isCore || leftStrut || rightStrut || inHull;
      
      let part: 'leftArm' | 'rightArm' | 'center' | undefined;
      if (inLeftArm) part = 'leftArm';
      else if (inRightArm) part = 'rightArm';
      else if (inCenter) part = 'center';
      
      cells[r][c] = {
        alive: inShape,
        hp: inCenter ? centerHp : inLeftArm || inRightArm ? armHp : inHull ? 2 + Math.floor(round / 2) : inShape ? 1 + Math.floor(round / 3) : 0,
        isCore,
        part,
      };
    }
  }
  
  return {
    x: GAME_W / 2,
    y: -rows * cellSize - 50,
    targetY: 30,
    cells, cols, rows, cellSize,
    alive: true,
    frame: 0,
    phase: 'waiting',
    waitTimer: 0,
    leftArm: { hp: armHp, maxHp: armHp, alive: true },
    rightArm: { hp: armHp, maxHp: armHp, alive: true },
    center: { hp: centerHp, maxHp: centerHp, alive: true },
    vx: 0,
    dodgeTimer: 0,
    bombTimer: BOMB_INTERVAL / 2, // first bomb comes sooner
  };
}

function spawnPowerUp(x: number, y: number): PowerUp | null {
  if (Math.random() > POWERUP_DROP_CHANCE) return null;
  const types: PowerUpType[] = ['shield', 'rapidfire', 'spread'];
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    x, y, w: 5 * PIXEL, h: 5 * PIXEL,
    alive: true, type, frame: 0,
  };
}

function spawnLevel2Wave(g: GameState, waveIndex: number) {
  const round = g.round;
  
  if (waveIndex === 0) {
    // Wave 1: Normal phoenix birds
    const birdCount = 5 + Math.floor(round / 2) * 2;
    const topRows = Math.min(2 + Math.floor(round / 3), 3);
    const topCols = Math.ceil(birdCount / topRows);
    for (let r = 0; r < topRows; r++) {
      for (let c = 0; c < topCols; c++) {
        if (r * topCols + c >= birdCount) break;
        const x = 30 + c * ((GAME_W - 60) / (topCols - 1 || 1));
        const y = 30 + r * 28;
        const e = createEnemy(x, y, 2, round);
        e.behaviorTimer = Math.random() * 60;
        g.enemies.push(e);
      }
    }
    const escortCount = 2 + round;
    for (let i = 0; i < escortCount; i++) {
      const x = 20 + i * ((GAME_W - 40) / (escortCount - 1 || 1));
      g.enemies.push(createEnemy(x, 90, 1, round));
    }
  } else {
    // Wave 2: Sneaky birds - different color, 18% smaller, 5% faster, trickier movement
    const birdCount = 6 + Math.floor(round / 2) * 2;
    const topRows = Math.min(2 + Math.floor(round / 3), 3);
    const topCols = Math.ceil(birdCount / topRows);
    for (let r = 0; r < topRows; r++) {
      for (let c = 0; c < topCols; c++) {
        if (r * topCols + c >= birdCount) break;
        const x = 25 + c * ((GAME_W - 50) / (topCols - 1 || 1));
        const y = 25 + r * 24;
        const e = createEnemy(x, y, 2, round, {
          scale: 0.82,       // 18% smaller
          speedMult: 1.05,   // 5% faster
          colorVariant: 1,   // different color
          sneaky: true,      // sneaky movement
        });
        e.behaviorTimer = Math.random() * 40;
        g.enemies.push(e);
      }
    }
  }
}

function spawnLevel(g: GameState) {
  g.enemies = [];
  g.mothership = null;
  g.bullets = [];
  g.subWave = 0;
  
  const round = g.round;
  const level = g.level;
  
  g.levelLabel = `ROUND ${round} - LEVEL ${level}`;
  g.levelLabelTimer = 120;

  if (level === 1) {
    const rows = Math.min(4 + Math.floor(round / 2), 6);
    const cols = Math.min(6 + Math.floor(round / 2), 10);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type = r < 1 ? 2 : 1;
        const x = 18 + c * ((GAME_W - 36) / (cols - 1 || 1));
        const y = 22 + r * 22;
        g.enemies.push(createEnemy(x, y, type, round));
      }
    }
  } else if (level === 2) {
    spawnLevel2Wave(g, 0);
  } else if (level === 3) {
    const escorts = 4 + round;
    for (let i = 0; i < escorts; i++) {
      const angle = (i / escorts) * Math.PI;
      const x = GAME_W / 2 + Math.cos(angle) * 80;
      const y = 30 + Math.sin(angle) * 20;
      const e = createEnemy(x, y, 2, round);
      e.diving = false;
      g.enemies.push(e);
    }
    g.mothership = createMothership(round);
  }
}

function collides(a: Entity, b: Entity): boolean {
  return a.x - a.w / 2 < b.x + b.w / 2 &&
    a.x + a.w / 2 > b.x - b.w / 2 &&
    a.y - a.h / 2 < b.y + b.h / 2 &&
    a.y + a.h / 2 > b.y - b.h / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function updateGame(g: GameState) {
  g.frame++;

  // Stars always scroll
  for (const s of g.stars) {
    s.y += s.speed;
    if (s.y > GAME_H) { s.y = 0; s.x = Math.random() * GAME_W; }
  }

  if (g.state === 'gameover') {
    g.gameOverTimer++;
    if (g.screenShake > 0) g.screenShake *= 0.85;
    if (g.damageFlash > 0) g.damageFlash--;
    g.explosions = g.explosions.filter(e => { e.frame++; return e.frame < e.maxFrames; });
    return;
  }
  if (g.state === 'title') return;

  // Stage clear between sub-waves (brief pause, stars keep scrolling)
  if (g.stageClearTimer > 0) {
    g.stageClearTimer--;
    g.explosions = g.explosions.filter(e => { e.frame++; return e.frame < e.maxFrames; });
    if (g.stageClearTimer <= 0) {
      // Spawn next sub-wave
      g.subWave++;
      spawnLevel2Wave(g, g.subWave);
      g.state = 'playing';
    }
    return;
  }

  if (g.state === 'waveclear') {
    g.waveTimer--;
    if (g.waveTimer <= 0) {
      g.level++;
      if (g.level > 3) {
        g.level = 1;
        g.round++;
        if (g.round > 3) {
          g.state = 'victory';
          g.gameOverTimer = 0;
          if (g.score > g.hiScore) {
            g.hiScore = g.score;
            localStorage.setItem('phoenix_hiscore', g.score.toString());
          }
          playWaveComplete();
          return;
        }
      }
      g.state = 'playing';
      spawnLevel(g);
    }
    return;
  }

  if (g.state === 'victory') {
    g.gameOverTimer++;
    return;
  }

  // Player movement
  const dx = g.targetInputX - g.player.x;
  g.playerVelocity = dx * 0.18;
  g.playerVelocity = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, g.playerVelocity));
  g.player.x += g.playerVelocity;
  g.player.x = Math.max(g.player.w / 2, Math.min(GAME_W - g.player.w / 2, g.player.x));
  g.inputX = g.player.x;

  if (g.invincible > 0) g.invincible--;
  if (g.damageFlash > 0) g.damageFlash--;
  if (g.screenShake > 0) g.screenShake--;
  if (g.rapidFireTimer > 0) g.rapidFireTimer--;
  if (g.spreadShotTimer > 0) g.spreadShotTimer--;
  if (g.powerUpMessageTimer > 0) g.powerUpMessageTimer--;
  if (g.levelLabelTimer > 0) g.levelLabelTimer--;

  // Shooting - limited to MAX_PLAYER_BULLETS on screen
  const currentCooldown = g.rapidFireTimer > 0 ? 6 : SHOOT_COOLDOWN;
  if (g.shootCooldown > 0) g.shootCooldown--;
  const playerBulletsOnScreen = g.bullets.filter(b => b.alive && !b.isEnemy).length;
  if (g.shooting && g.shootCooldown <= 0 && playerBulletsOnScreen < MAX_PLAYER_BULLETS) {
    if (g.spreadShotTimer > 0) {
      // Spread counts as multiple bullets against the limit
      const canFire = playerBulletsOnScreen + 3 <= MAX_PLAYER_BULLETS + 2; // slightly lenient for spread
      if (canFire) {
        for (let i = -1; i <= 1; i++) {
          g.bullets.push({
            x: g.player.x + i * 6, y: g.player.y - g.player.h / 2,
            w: PIXEL, h: PIXEL * 3, alive: true, isEnemy: false,
          });
        }
      }
    } else {
      g.bullets.push({
        x: g.player.x, y: g.player.y - g.player.h / 2,
        w: PIXEL, h: PIXEL * 3, alive: true, isEnemy: false,
      });
    }
    g.shootCooldown = currentCooldown;
    playShoot();
  }

  const diff = getDifficulty(g.round);

  // Enemy AI
  for (const e of g.enemies) {
    if (!e.alive) continue;
    e.frame++;
    e.behaviorTimer++;

    const spdMult = e.speedMult ?? 1;

    if (e.type === 3) {
      const sweepSpeed = 0.012 + Math.sin(g.frame * 0.003) * 0.005;
      e.targetX = GAME_W / 2 + Math.sin(g.frame * sweepSpeed) * (GAME_W * 0.35);
      e.targetY = 50 + Math.sin(g.frame * 0.008) * 20;
      e.x = lerp(e.x, e.targetX, 0.03);
      e.y = lerp(e.y, e.targetY, 0.03);

      if (g.frame % diff.bossShootInterval === 0) {
        const spread = diff.bossSpreadCount;
        for (let i = 0; i < spread; i++) {
          const angle = ((i / (spread - 1 || 1)) - 0.5) * 0.8;
          g.bullets.push({
            x: e.x + Math.sin(angle) * 15, y: e.y + e.h / 2,
            w: PIXEL, h: PIXEL * 2, alive: true, isEnemy: true,
          });
        }
      }
    } else {
      const isLevel2 = g.level === 2;
      const diveMult = isLevel2 ? 3.0 : 1.0;
      
      if (e.diving) {
        const descentSpeed = (isLevel2 ? 0.8 : 1.2) * spdMult;
        e.targetY += descentSpeed;
        
        if (e.sneaky) {
          // Sneaky birds: zigzag while diving, harder to predict
          e.targetX += Math.sin(g.frame * 0.08 + e.homeX) * 1.5 * spdMult;
          e.targetX = lerp(e.targetX, g.player.x, 0.03);
        } else {
          e.targetX = lerp(e.targetX, g.player.x, isLevel2 ? 0.02 : 0.015);
        }
        e.x = lerp(e.x, e.targetX, 0.06 * spdMult);
        e.y = lerp(e.y, e.targetY, 0.08 * spdMult);
        if (Math.random() < diff.enemyShootChance * 2) {
          g.bullets.push({
            x: e.x, y: e.y + e.h / 2,
            w: PIXEL, h: PIXEL * 2, alive: true, isEnemy: true,
          });
        }
        if (e.y > GAME_H + 20) {
          e.diving = false;
          e.y = -20;
          e.targetY = e.homeY;
          e.targetX = e.homeX;
        }
      } else {
        const phaseLength = e.sneaky ? 160 + e.type * 60 : 240 + e.type * 80;
        if (e.behaviorTimer > phaseLength) {
          e.behaviorTimer = 0;
          e.behaviorPhase = (e.behaviorPhase + 1) % (e.sneaky ? 5 : 4);
        }
        const diveChanceMult = e.sneaky ? 1.8 : 1.0;
        if (Math.random() < diff.diveChance * diveMult * diveChanceMult && !e.diving) {
          e.diving = true;
          e.diveStartY = e.y;
        }
        
        if (e.sneaky) {
          // Sneaky birds have more erratic, unpredictable movement
          switch (e.behaviorPhase) {
            case 0: // Fast lateral sweep
              e.targetX += Math.sin(g.frame * 0.03 + e.homeY * 0.1) * 1.2 * spdMult;
              break;
            case 1: // Feint toward player then retreat
              e.targetX = lerp(e.targetX, g.player.x, 0.008 * spdMult);
              e.targetY = lerp(e.targetY, e.homeY + 30, 0.02);
              break;
            case 2: // Quick circle strafe
              e.targetX += Math.cos(g.frame * 0.04 + e.homeX * 0.02) * 1.5 * spdMult;
              e.targetY += Math.sin(g.frame * 0.04 + e.homeX * 0.02) * 0.8;
              break;
            case 3: // Sudden stop then burst
              if (e.behaviorTimer < 40) {
                // Hold position
              } else {
                e.targetX += (Math.random() - 0.5) * 3 * spdMult;
              }
              break;
            case 4: // Return home
              e.targetX = lerp(e.targetX, e.homeX, 0.02);
              e.targetY = lerp(e.targetY, e.homeY, 0.02);
              break;
          }
        } else {
          switch (e.behaviorPhase) {
            case 0:
              e.targetX = e.targetX + Math.sin(g.frame * 0.015 + e.homeY * 0.05) * 0.2;
              break;
            case 1:
              e.targetX = lerp(e.targetX, g.player.x, 0.003);
              e.targetY = Math.min(e.targetY + 0.08, GAME_H * 0.5);
              break;
            case 2:
              e.targetX += Math.cos(g.frame * 0.02 + e.homeX * 0.01) * 0.5;
              e.targetY += Math.sin(g.frame * 0.02 + e.homeX * 0.01) * 0.2;
              break;
            case 3:
              e.targetX = lerp(e.targetX, e.homeX, 0.015);
              e.targetY = lerp(e.targetY, e.homeY, 0.015);
              break;
          }
        }
        e.targetX = Math.max(15, Math.min(GAME_W - 15, e.targetX));
        e.targetY = Math.max(20, Math.min(GAME_H * 0.55, e.targetY));
        e.x = lerp(e.x, e.targetX, 0.03 * spdMult);
        e.y = lerp(e.y, e.targetY, 0.03 * spdMult);

        if (Math.random() < diff.enemyShootChance * (e.sneaky ? 1.3 : 1)) {
          g.bullets.push({
            x: e.x, y: e.y + e.h / 2,
            w: PIXEL, h: PIXEL * 2, alive: true, isEnemy: true,
          });
        }
      }
    }
  }

  // Mothership update
  if (g.mothership && g.mothership.alive) {
    const ms = g.mothership;
    ms.frame++;
    
    if (ms.phase === 'waiting') {
      ms.waitTimer++;
      const birdsAlive = g.enemies.filter(e => e.alive).length;
      if (birdsAlive <= 1 || ms.waitTimer > 300) {
        ms.phase = 'descending';
      }
    } else if (ms.phase === 'descending') {
      ms.y = lerp(ms.y, ms.targetY, 0.008);
      if (Math.abs(ms.y - ms.targetY) < 2) {
        ms.phase = 'attacking';
      }
    } else {
      // Horizontal dodge
      ms.dodgeTimer--;
      if (ms.dodgeTimer <= 0) {
        let threatLeft = 0, threatRight = 0;
        for (const b of g.bullets) {
          if (!b.alive || b.isEnemy) continue;
          if (b.y < ms.y + ms.rows * ms.cellSize + 40 && b.y > ms.y - 20) {
            if (b.x < ms.x) threatLeft++;
            else threatRight++;
          }
        }
        if (threatLeft > threatRight) ms.vx = 0.5 + Math.random() * 0.5;
        else if (threatRight > threatLeft) ms.vx = -(0.5 + Math.random() * 0.5);
        else ms.vx = (Math.random() - 0.5) * 0.8;
        ms.dodgeTimer = 30 + Math.floor(Math.random() * 40);
      }
      
      const halfW = (ms.cols * ms.cellSize) / 2;
      const margin = 15;
      ms.x += ms.vx;
      if (ms.x - halfW < margin) { ms.x = halfW + margin; ms.vx = Math.abs(ms.vx); }
      if (ms.x + halfW > GAME_W - margin) { ms.x = GAME_W - halfW - margin; ms.vx = -Math.abs(ms.vx); }
      
      ms.targetY = Math.min(ms.targetY + 0.01, GAME_H * 0.5);
      ms.y = lerp(ms.y, ms.targetY, 0.005);
      
      // Shoot from arms
      if (Math.random() < diff.mothershipShootChance) {
        const shootFromPart = (part: MothershipPart, colRange: [number, number]) => {
          if (!part.alive) return;
          const col = colRange[0] + Math.floor(Math.random() * (colRange[1] - colRange[0]));
          for (let r = ms.rows - 1; r >= 0; r--) {
            if (ms.cells[r]?.[col] && ms.cells[r][col].alive) {
              const cellX = ms.x - (ms.cols * ms.cellSize) / 2 + col * ms.cellSize + ms.cellSize / 2;
              const cellY = ms.y + r * ms.cellSize + ms.cellSize;
              g.bullets.push({ x: cellX, y: cellY, w: PIXEL, h: PIXEL * 2, alive: true, isEnemy: true });
              break;
            }
          }
        };
        shootFromPart(ms.leftArm, [4, 10]);
        shootFromPart(ms.rightArm, [25, 31]);
      }
      
      // Large bombs from center alien eyes every 20 seconds
      ms.bombTimer--;
      if (ms.bombTimer <= 0 && ms.center.alive) {
        ms.bombTimer = BOMB_INTERVAL;
        // Find center eye positions
        let cLeft = ms.cols, cRight = 0, cTop = ms.rows, cBottom = 0;
        for (let r = 0; r < ms.rows; r++) {
          for (let c = 0; c < ms.cols; c++) {
            if (ms.cells[r]?.[c]?.part === 'center' && ms.cells[r][c].alive) {
              cLeft = Math.min(cLeft, c); cRight = Math.max(cRight, c);
              cTop = Math.min(cTop, r); cBottom = Math.max(cBottom, r);
            }
          }
        }
        if (cLeft <= cRight) {
          const msLeft = ms.x - (ms.cols * ms.cellSize) / 2;
          const pw = (cRight - cLeft + 1) * ms.cellSize;
          const px = msLeft + cLeft * ms.cellSize;
          const py = ms.y + cTop * ms.cellSize;
          const ph = (cBottom - cTop + 1) * ms.cellSize;
          // Left eye bomb
          g.bullets.push({
            x: px + pw * 0.3, y: py + ph * 0.3,
            w: BOMB_SIZE, h: BOMB_SIZE, alive: true, isEnemy: true, isBomb: true,
          });
          // Right eye bomb
          g.bullets.push({
            x: px + pw * 0.7, y: py + ph * 0.3,
            w: BOMB_SIZE, h: BOMB_SIZE, alive: true, isEnemy: true, isBomb: true,
          });
        }
      }
    }
  }

  // Bullets
  for (const b of g.bullets) {
    if (!b.alive) continue;
    if (b.isBomb) {
      b.y += BOMB_SPEED;
    } else {
      b.y += b.isEnemy ? diff.enemyBulletSpeed : -BULLET_SPEED;
    }
    if (b.y < -10 || b.y > GAME_H + 10) b.alive = false;
  }

  // Power-ups fall
  for (const p of g.powerUps) {
    if (!p.alive) continue;
    p.y += POWERUP_SPEED;
    p.frame++;
    if (p.y > GAME_H + 20) p.alive = false;
  }

  // Collision: player bullets vs enemies
  for (const b of g.bullets) {
    if (!b.alive || b.isEnemy) continue;
    for (const e of g.enemies) {
      if (!e.alive) continue;
      if (collides(b, e)) {
        b.alive = false;
        e.hp--;
        if (e.hp <= 0) {
          e.alive = false;
          g.score += e.type === 3 ? 500 : e.type === 2 ? 100 : 50;
          g.explosions.push({ x: e.x, y: e.y, frame: 0, maxFrames: 24 });
          playExplosion();
          const pu = spawnPowerUp(e.x, e.y);
          if (pu) g.powerUps.push(pu);
        }
      }
    }
  }

  // Collision: player bullets vs mothership
  if (g.mothership && g.mothership.alive) {
    const ms = g.mothership;
    const msLeft = ms.x - (ms.cols * ms.cellSize) / 2;
    const msTop = ms.y;
    
    for (const b of g.bullets) {
      if (!b.alive || b.isEnemy) continue;
      
      const col = Math.floor((b.x - msLeft) / ms.cellSize);
      const row = Math.floor((b.y - msTop) / ms.cellSize);
      
      if (col >= 0 && col < ms.cols && row >= 0 && row < ms.rows) {
        const cell = ms.cells[row]?.[col];
        if (cell && cell.alive) {
          b.alive = false;
          
          if (cell.part) {
            const part = ms[cell.part as 'leftArm' | 'rightArm' | 'center'];
            if (cell.part === 'center' && (ms.leftArm.alive || ms.rightArm.alive)) {
              g.explosions.push({
                x: msLeft + col * ms.cellSize + ms.cellSize / 2,
                y: msTop + row * ms.cellSize + ms.cellSize / 2,
                frame: 0, maxFrames: 6,
              });
              continue;
            }
            
            part.hp--;
            if (part.hp <= 0) {
              part.alive = false;
              for (let cr = 0; cr < ms.rows; cr++) {
                for (let cc = 0; cc < ms.cols; cc++) {
                  if (ms.cells[cr]?.[cc]?.part === cell.part) ms.cells[cr][cc].alive = false;
                }
              }
              g.score += cell.part === 'center' ? 3000 : 1000;
              for (let i = 0; i < (cell.part === 'center' ? 12 : 6); i++) {
                g.explosions.push({
                  x: msLeft + col * ms.cellSize + (Math.random() - 0.5) * 30,
                  y: msTop + row * ms.cellSize + (Math.random() - 0.5) * 20,
                  frame: 0, maxFrames: 28,
                });
              }
              g.screenShake = cell.part === 'center' ? 15 : 8;
              playExplosion();
              
              if (cell.part === 'center') {
                ms.alive = false;
                const pu = spawnPowerUp(ms.x, ms.y);
                if (pu) g.powerUps.push(pu);
              }
            } else {
              g.explosions.push({
                x: msLeft + col * ms.cellSize + ms.cellSize / 2,
                y: msTop + row * ms.cellSize + ms.cellSize / 2,
                frame: 0, maxFrames: 10,
              });
            }
          } else {
            // Hull/strut cell
            cell.hp--;
            if (cell.hp <= 0) {
              cell.alive = false;
              g.score += 25;
              g.explosions.push({
                x: msLeft + col * ms.cellSize + ms.cellSize / 2,
                y: msTop + row * ms.cellSize + ms.cellSize / 2,
                frame: 0, maxFrames: 18,
              });
              playExplosion();
              if (Math.random() < 0.05) {
                const pu = spawnPowerUp(
                  msLeft + col * ms.cellSize + ms.cellSize / 2,
                  msTop + row * ms.cellSize + ms.cellSize / 2
                );
                if (pu) g.powerUps.push(pu);
              }
            }
          }
        }
      }
    }
  }

  // Collision: power-ups vs player
  for (const p of g.powerUps) {
    if (!p.alive) continue;
    if (collides(p, g.player)) {
      p.alive = false;
      switch (p.type) {
        case 'shield':
          g.lives = Math.min(g.lives + 1, 3);
          g.powerUpMessage = 'SHIELD UP!';
          break;
        case 'rapidfire':
          g.rapidFireTimer = POWERUP_DURATION;
          g.powerUpMessage = 'RAPID FIRE!';
          break;
        case 'spread':
          g.spreadShotTimer = POWERUP_DURATION;
          g.powerUpMessage = 'SPREAD SHOT!';
          break;
      }
      g.powerUpMessageTimer = 90;
      g.invincible = Math.max(g.invincible, 30);
    }
  }

  // Collision: enemy bullets vs player
  if (g.invincible <= 0) {
    for (const b of g.bullets) {
      if (!b.alive || !b.isEnemy) continue;
      if (collides(b, g.player)) {
        b.alive = false;
        const bombDamage = b.isBomb ? 2 : 1;
        g.lives -= bombDamage;
        g.damageFlash = 20;
        g.screenShake = b.isBomb ? 12 : 8;
        g.explosions.push({ x: g.player.x, y: g.player.y, frame: 0, maxFrames: b.isBomb ? 40 : 30 });
        if (b.isBomb) {
          // Bomb creates bigger explosion
          for (let i = 0; i < 4; i++) {
            g.explosions.push({
              x: g.player.x + (Math.random() - 0.5) * 20,
              y: g.player.y + (Math.random() - 0.5) * 20,
              frame: 0, maxFrames: 30,
            });
          }
        }
        playPlayerHit();
        if (g.lives <= 0) {
          g.state = 'gameover';
          g.gameOverTimer = 0;
          g.screenShake = 12;
          if (g.score > g.hiScore) {
            g.hiScore = g.score;
            localStorage.setItem('phoenix_hiscore', g.score.toString());
          }
          playGameOver();
        } else {
          g.invincible = 90;
        }
      }
    }
  }

  // Cleanup
  g.bullets = g.bullets.filter(b => b.alive);
  g.powerUps = g.powerUps.filter(p => p.alive);
  g.explosions = g.explosions.filter(e => {
    e.frame++;
    return e.frame < e.maxFrames;
  });

  // Check level clear
  const enemiesCleared = g.enemies.length === 0 || g.enemies.every(e => !e.alive);
  const mothershipCleared = !g.mothership || !g.mothership.alive;
  
  if (enemiesCleared && mothershipCleared && g.state === 'playing') {
    // Level 2 has 2 sub-waves
    if (g.level === 2 && g.subWave < 1) {
      // Show "STAGE CLEAR" briefly then spawn wave 2
      g.stageClearTimer = 90; // 1.5 seconds
      playWaveComplete();
      return;
    }
    
    g.state = 'waveclear';
    g.waveTimer = 90;
    playWaveComplete();
  }
}

export function renderGame(ctx: CanvasRenderingContext2D, g: GameState, canvasW: number, canvasH: number) {
  const scale = Math.min(canvasW / GAME_W, canvasH / GAME_H);
  const offsetX = (canvasW - GAME_W * scale) / 2;
  const offsetY = (canvasH - GAME_H * scale) / 2;

  const shakeAmt = Math.max(0, g.screenShake);
  const shakeX = shakeAmt > 0.5 ? (Math.random() - 0.5) * shakeAmt * 0.15 : 0;
  const shakeY = shakeAmt > 0.5 ? (Math.random() - 0.5) * shakeAmt * 0.15 : 0;

  ctx.save();
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.translate(offsetX + shakeX * scale, offsetY + shakeY * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  for (const s of g.stars) {
    drawStar(ctx, s.x, s.y, s.brightness * (0.5 + 0.5 * Math.sin(g.frame * 0.03 + s.x * 0.5)));
  }

  if (g.state === 'title') {
    ctx.save();
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#00ff88';
    ctx.font = '12px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('PHOENIX', GAME_W / 2, 100);
    ctx.shadowColor = '#ff44ff';
    ctx.fillStyle = '#ff44ff';
    ctx.font = '8px "Press Start 2P"';
    ctx.fillText('ARCADE', GAME_W / 2, 120);
    ctx.restore();

    drawPlayer(ctx, GAME_W / 2, 200, PLAYER_PIXEL, g.frame, false, false);

    ctx.fillStyle = g.frame % 60 < 30 ? '#00ffff' : '#005555';
    ctx.font = '6px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('TAP TO START', GAME_W / 2, 280);

    ctx.fillStyle = '#888888';
    ctx.font = '5px "Press Start 2P"';
    ctx.fillText(`HI-SCORE: ${g.hiScore}`, GAME_W / 2, 320);
    ctx.restore();
    return;
  }

  // Mothership
  if (g.mothership && g.mothership.alive) {
    drawMothership(ctx, g.mothership.x, g.mothership.y, g.mothership.cells,
      g.mothership.cols, g.mothership.rows, g.mothership.cellSize, g.mothership.frame,
      g.mothership.leftArm, g.mothership.rightArm, g.mothership.center);
  }

  // Player
  if (g.player.alive && (g.invincible <= 0 || g.frame % 4 < 2)) {
    drawPlayer(ctx, g.player.x, g.player.y, PLAYER_PIXEL, g.frame, g.rapidFireTimer > 0, g.spreadShotTimer > 0);
  }

  // Enemies
  for (const e of g.enemies) {
    if (!e.alive) continue;
    if (e.type === 1) drawEnemy1(ctx, e.x, e.y, PIXEL, e.frame);
    else if (e.type === 2) drawEnemy2(ctx, e.x, e.y, PIXEL * (e.scale ?? 1), e.frame, e.diving, e.colorVariant ?? 0);
    else if (e.type === 3) drawBoss(ctx, e.x, e.y, PIXEL, e.frame, e.hp, e.maxHp);
  }

  // Power-ups
  for (const p of g.powerUps) {
    if (!p.alive) continue;
    drawPowerUp(ctx, p.x, p.y, PIXEL, p.type, p.frame);
  }

  // Bullets
  for (const b of g.bullets) {
    if (!b.alive) continue;
    if (b.isBomb) {
      drawBomb(ctx, b.x, b.y, PIXEL, g.frame);
    } else {
      drawBullet(ctx, b.x, b.y, PIXEL, b.isEnemy);
    }
  }

  // Explosions
  for (const e of g.explosions) {
    drawExplosion(ctx, e.x, e.y, PIXEL, e.frame, e.maxFrames);
  }

  // Damage flash
  if (g.damageFlash > 0) {
    drawDamageFlash(ctx, GAME_W, GAME_H, g.damageFlash / 30);
  }

  // HUD
  ctx.save();
  ctx.shadowColor = '#00ff88';
  ctx.shadowBlur = 4;
  ctx.fillStyle = '#00ff88';
  ctx.font = '6px "Press Start 2P"';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${g.score}`, 5, 12);
  ctx.textAlign = 'right';
  ctx.fillText(`R${g.round} L${g.level}`, GAME_W - 5, 12);
  ctx.restore();

  // Shot counter indicator
  const playerBullets = g.bullets.filter(b => !b.isEnemy).length;
  ctx.save();
  ctx.font = '4px "Press Start 2P"';
  ctx.textAlign = 'left';
  for (let i = 0; i < MAX_PLAYER_BULLETS; i++) {
    ctx.fillStyle = i < (MAX_PLAYER_BULLETS - playerBullets) ? '#00ffff' : '#333344';
    ctx.fillRect(5 + i * 6, GAME_H - 6, 4, 3);
  }
  ctx.restore();

  // Shield bar
  drawShieldBar(ctx, 5, GAME_H - 14, g.lives, 3);

  // Active power-up indicators
  ctx.save();
  ctx.font = '4px "Press Start 2P"';
  ctx.textAlign = 'right';
  if (g.rapidFireTimer > 0) {
    ctx.fillStyle = '#ffaa00';
    ctx.fillText('RAPID', GAME_W - 5, GAME_H - 18);
  }
  if (g.spreadShotTimer > 0) {
    ctx.fillStyle = '#00aaff';
    ctx.fillText('SPREAD', GAME_W - 5, GAME_H - 10);
  }
  ctx.restore();

  // Power-up message
  if (g.powerUpMessageTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.powerUpMessageTimer / 30);
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffff00';
    ctx.font = '7px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText(g.powerUpMessage, GAME_W / 2, GAME_H / 2 - 40);
    ctx.restore();
  }

  // Level label
  if (g.levelLabelTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.levelLabelTimer / 30);
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#00ffff';
    ctx.font = '6px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText(g.levelLabel, GAME_W / 2, GAME_H / 2 - 20);
    if (g.level === 3) {
      ctx.fillStyle = '#ff88ff';
      ctx.font = '5px "Press Start 2P"';
      ctx.fillText('MOTHERSHIP!', GAME_W / 2, GAME_H / 2 - 8);
    }
    ctx.restore();
  }

  // Stage clear (between sub-waves)
  if (g.stageClearTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.stageClearTimer / 20);
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffff00';
    ctx.font = '8px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE CLEAR', GAME_W / 2, GAME_H / 2);
    ctx.restore();
  }

  // Wave clear
  if (g.state === 'waveclear') {
    ctx.save();
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffff00';
    ctx.font = '8px "Press Start 2P"';
    ctx.textAlign = 'center';
    const clearText = g.level === 3 ? 'ROUND CLEAR!' : 'STAGE CLEAR!';
    ctx.fillText(clearText, GAME_W / 2, GAME_H / 2);
    ctx.restore();
  }

  // Game over
  if (g.state === 'gameover') {
    const t = g.gameOverTimer;
    if (t < 60) {
      const progress = t / 60;
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = progress * 0.85;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.globalAlpha = 1;
      if (progress > 0.3) {
        const lineAlpha = Math.min(1, (progress - 0.3) * 2) * (1 - progress * 0.7);
        ctx.globalAlpha = lineAlpha;
        ctx.fillStyle = '#ffffff';
        const squeeze = 1 - progress * 0.98;
        const lineH = Math.max(1, GAME_H * squeeze);
        ctx.fillRect(0, GAME_H / 2 - lineH / 2, GAME_W, lineH);
        ctx.globalAlpha = 1;
      }
    } else if (t < 90) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      const fadeProgress = (t - 60) / 30;
      const lineW = GAME_W * (1 - fadeProgress);
      ctx.globalAlpha = 1 - fadeProgress;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(GAME_W / 2 - lineW / 2, GAME_H / 2 - 0.5, lineW, 1);
      const dotSize = 2 * (1 - fadeProgress * 0.5);
      ctx.globalAlpha = 1 - fadeProgress * 0.7;
      ctx.fillRect(GAME_W / 2 - dotSize / 2, GAME_H / 2 - dotSize / 2, dotSize, dotSize);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      const textDelay = t - 120;
      if (textDelay > 0) {
        const textAlpha = Math.min(1, textDelay / 40);
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 15;
        ctx.fillStyle = '#ff0000';
        ctx.font = '10px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', GAME_W / 2, GAME_H / 2 - 20);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '6px "Press Start 2P"';
        ctx.fillText(`SCORE: ${g.score}`, GAME_W / 2, GAME_H / 2 + 10);
        if (g.score >= g.hiScore) {
          ctx.fillStyle = '#ffff00';
          ctx.fillText('NEW HI-SCORE!', GAME_W / 2, GAME_H / 2 + 25);
        }
        if (textDelay > 60) {
          ctx.fillStyle = g.frame % 60 < 30 ? '#00ffff' : '#005555';
          ctx.fillText('TAP TO RESTART', GAME_W / 2, GAME_H / 2 + 50);
        }
        ctx.restore();
      }
    }
  }

  // Victory screen
  if (g.state === 'victory') {
    const t = g.gameOverTimer;
    ctx.fillStyle = '#000000';
    ctx.globalAlpha = Math.min(0.85, t / 60);
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.globalAlpha = 1;

    if (t > 40) {
      const textAlpha = Math.min(1, (t - 40) / 40);
      ctx.save();
      ctx.globalAlpha = textAlpha;

      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#00ff88';
      ctx.font = '8px "Press Start 2P"';
      ctx.textAlign = 'center';
      ctx.fillText('CONGRATULATIONS!', GAME_W / 2, GAME_H / 2 - 50);

      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffff00';
      ctx.font = '6px "Press Start 2P"';
      ctx.fillText('YOU DEFEATED THE', GAME_W / 2, GAME_H / 2 - 30);
      ctx.fillText('PHOENIX ARMADA!', GAME_W / 2, GAME_H / 2 - 18);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = '7px "Press Start 2P"';
      ctx.fillText(`FINAL SCORE`, GAME_W / 2, GAME_H / 2 + 5);
      ctx.fillStyle = '#00ffff';
      ctx.font = '10px "Press Start 2P"';
      ctx.fillText(`${g.score}`, GAME_W / 2, GAME_H / 2 + 22);

      ctx.fillStyle = '#888888';
      ctx.font = '5px "Press Start 2P"';
      ctx.fillText(`HI-SCORE: ${g.hiScore}`, GAME_W / 2, GAME_H / 2 + 40);

      if (g.score >= g.hiScore) {
        ctx.fillStyle = '#ffff00';
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 8;
        ctx.fillText('NEW HI-SCORE!', GAME_W / 2, GAME_H / 2 + 52);
      }

      if (t > 120) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = g.frame % 60 < 30 ? '#00ffff' : '#005555';
        ctx.font = '5px "Press Start 2P"';
        ctx.fillText('TAP TO PLAY AGAIN', GAME_W / 2, GAME_H / 2 + 70);
      }
      ctx.restore();
    }
  }

  // CRT effects
  {
    ctx.globalAlpha = 0.03;
    ctx.fillStyle = '#00ff66';
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.globalAlpha = 1;

    ctx.globalAlpha = 0.04;
    const noiseCount = Math.floor(GAME_W * GAME_H * 0.003);
    for (let i = 0; i < noiseCount; i++) {
      const nx = Math.random() * GAME_W;
      const ny = Math.random() * GAME_H;
      const bright = Math.random();
      ctx.fillStyle = bright > 0.5 ? '#ffffff' : '#888888';
      ctx.fillRect(nx, ny, 1, 1);
    }
    ctx.globalAlpha = 1;

    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#000000';
    for (let sy = 0; sy < GAME_H; sy += 2) {
      ctx.fillRect(0, sy, GAME_W, 1);
    }
    ctx.globalAlpha = 1;

    ctx.globalAlpha = 0.025;
    const gradient = ctx.createRadialGradient(GAME_W / 2, GAME_H / 2, GAME_W * 0.2, GAME_W / 2, GAME_H / 2, GAME_W * 0.7);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(1, '#000000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.globalAlpha = 1;

    if (Math.random() < 0.03) {
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = '#ffffff';
      const burstY = Math.random() * GAME_H;
      ctx.fillRect(0, burstY, GAME_W, 1 + Math.random() * 2);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

export function getGameDimensions() {
  return { w: GAME_W, h: GAME_H };
}

export function startGame(g: GameState) {
  g.player = { x: GAME_W / 2, y: GAME_H - 40, w: 8 * PLAYER_PIXEL, h: 6 * PLAYER_PIXEL, alive: true };
  g.bullets = [];
  g.enemies = [];
  g.explosions = [];
  g.powerUps = [];
  g.score = 0;
  g.lives = 1;
  g.round = 1;
  g.level = 1;
  g.state = 'playing';
  g.shootCooldown = 0;
  g.invincible = 0;
  g.inputX = GAME_W / 2;
  g.targetInputX = GAME_W / 2;
  g.playerVelocity = 0;
  g.damageFlash = 0;
  g.screenShake = 0;
  g.rapidFireTimer = 0;
  g.spreadShotTimer = 0;
  g.gameOverTimer = 0;
  g.powerUpMessage = '';
  g.powerUpMessageTimer = 0;
  g.mothership = null;
  g.levelLabel = '';
  g.levelLabelTimer = 0;
  g.subWave = 0;
  g.stageClearTimer = 0;
  spawnLevel(g);
}
