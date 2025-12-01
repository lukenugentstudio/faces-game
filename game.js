// Jordan Reece: Faces – Hall of Mirrors
// Lightweight HTML5 endless runner tailored for website embed.
// Visual style: surreal gold mirror corridor, N64-ish low-fi softness.

// ===== Canvas & context =====
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// ===== Game state =====
let lastTime = 0;
let running = false;
let gameOver = false;
let reachedPhone = false;

let distance = 0;
let phase = 'Intro';

// Lanes: -1, 0, 1
const laneSpacing = 140;
const laneIndices = [-1, 0, 1];

let playerLane = 0;
let playerYBase = HEIGHT - 120;
let playerY = playerYBase;
let playerVy = 0;
const gravity = 1800;
const jumpVelocity = -850;

// speed in pixels/second
let speed = 360;

// Spawning
let fireTimer = 0;
let fireInterval = 1.4;

let ghoulTimer = 0;
let ghoulInterval = 2.6;

let phoneSpawned = false;
let phoneObject = null;
const distanceToPhone = 4200; // how far until phone appears

const obstacles = []; // { lane, y, type }

// FX
const particles = [];

// Background image (optional, falls back gracefully)
let bgImage = null;
let bgLoaded = false;
(function loadBackground() {
  const img = new Image();
  img.src = 'assets/background.png'; // Use your Faces hall-of-mirrors still here.
  img.onload = () => {
    bgImage = img;
    bgLoaded = true;
  };
})();

// ===== UI elements =====
const distanceEl = document.getElementById('distance-value');
const phaseEl = document.getElementById('phase-value');
const titleOverlay = document.getElementById('title-overlay');
const endOverlay = document.getElementById('end-overlay');
const endTitleEl = document.getElementById('end-title');
const endTextEl = document.getElementById('end-text');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');

// ===== Helpers =====
function laneToX(laneIndex) {
  return WIDTH / 2 + laneIndex * laneSpacing;
}

function resetGame() {
  running = false;
  gameOver = false;
  reachedPhone = false;
  distance = 0;
  phase = 'Intro';
  speed = 360;
  playerLane = 0;
  playerY = playerYBase;
  playerVy = 0;
  fireTimer = 0;
  ghoulTimer = 0;
  phoneSpawned = false;
  phoneObject = null;
  obstacles.length = 0;
  particles.length = 0;

  updateHUD();
  hideOverlay(endOverlay);
  showOverlay(titleOverlay);
}

function startGame() {
  if (running) return;
  running = true;
  hideOverlay(titleOverlay);
  hideOverlay(endOverlay);
}

function showOverlay(overlay) {
  overlay.classList.add('visible');
}

function hideOverlay(overlay) {
  overlay.classList.remove('visible');
}

function updateHUD() {
  distanceEl.textContent = Math.floor(distance / 10) + ' m';

  if (distance < distanceToPhone * 0.25) phase = 'Intro';
  else if (distance < distanceToPhone * 0.6) phase = 'Heat';
  else if (!phoneSpawned) phase = 'Faces';
  else phase = 'The Call';

  phaseEl.textContent = phase;
}

function endRun(success) {
  running = false;
  gameOver = !success;
  reachedPhone = !!success;

  if (success) {
    endTitleEl.textContent = 'CALL CONNECTED';
    endTextEl.innerHTML = "Every face in the glass was you.<br>But which one picked up?";
  } else {
    endTitleEl.textContent = 'CALL DROPPED';
    endTextEl.textContent = "You didn\u2019t make it to the phone.";
  }

  showOverlay(endOverlay);
}

// ===== Input =====
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && !running && !reachedPhone && !gameOver) {
    startGame();
  }

  if (!running) return;

  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    moveLane(-1);
  }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    moveLane(1);
  }
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    jump();
  }
});

// Basic touch controls: tap left/right to move, double-tap or tap top third to jump
let lastTapTime = 0;
canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (WIDTH / rect.width);
  const y = (e.clientY - rect.top) * (HEIGHT / rect.height);
  const now = performance.now();

  if (!running) {
    startGame();
    return;
  }

  const delta = now - lastTapTime;
  lastTapTime = now;

  if (y < HEIGHT * 0.3 || delta < 250) {
    // jump
    jump();
  } else {
    if (x < WIDTH / 2) moveLane(-1);
    else moveLane(1);
  }
});

function moveLane(direction) {
  let idx = laneIndices.indexOf(playerLane);
  idx = Math.max(0, Math.min(laneIndices.length - 1, idx + direction));
  playerLane = laneIndices[idx];
}

function jump() {
  if (Math.abs(playerY - playerYBase) < 2) {
    playerVy = jumpVelocity;
  }
}

// ===== Obstacle spawning =====
function spawnObstacle(type) {
  const lane = laneIndices[Math.floor(Math.random() * laneIndices.length)];
  const y = -80; // start off-screen top
  obstacles.push({ lane, y, type });
}

function spawnPhone() {
  const lane = 0; // center lane
  const y = -140;
  phoneObject = { lane, y, type: 'phone' };
  phoneSpawned = true;
}

// ===== Particles =====
function addParticle(x, y, color) {
  particles.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 40,
    vy: -60 - Math.random() * 40,
    life: 0.6,
    age: 0,
    color
  });
}

// ===== Main update & draw =====
function update(dt) {
  if (!running) return;

  const scaledSpeed = speed; // px per second
  distance += scaledSpeed * dt;
  updateHUD();

  // Gradually increase speed
  speed = Math.min(720, speed + dt * 12);

  // Jump physics
  playerVy += gravity * dt;
  playerY += playerVy * dt;
  if (playerY > playerYBase) {
    playerY = playerYBase;
    playerVy = 0;
  }

  // Spawn hazards
  if (!phoneSpawned) {
    fireTimer += dt;
    ghoulTimer += dt;

    if (fireTimer >= fireInterval) {
      fireTimer = 0;
      if (Math.random() < 0.8) spawnObstacle('fire');
    }

    if (ghoulTimer >= ghoulInterval) {
      ghoulTimer = 0;
      if (Math.random() < 0.7) spawnObstacle('ghoul');
    }

    if (distance >= distanceToPhone) {
      spawnPhone();
    }
  }

  // Move obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.y += scaledSpeed * dt;

    // Collision
    const px = laneToX(playerLane);
    const py = playerY;
    const ox = laneToX(o.lane);
    const oy = o.y;

    const horizontallyAligned = Math.abs(px - ox) < 70;
    const verticallyAligned = Math.abs(py - oy) < 70;

    let airborne = playerY < playerYBase - 30;

    if (horizontallyAligned && verticallyAligned) {
      if (o.type === 'fire') {
        if (!airborne) {
          explodeAt(px, py, '#ffb45f');
          endRun(false);
        }
      } else if (o.type === 'ghoul') {
        explodeAt(px, py - 10, '#f874ff');
        endRun(false);
      }
    }

    // Remove if off-screen
    if (o.y > HEIGHT + 120) {
      obstacles.splice(i, 1);
    }
  }

  // Move phone
  if (phoneObject) {
    phoneObject.y += scaledSpeed * dt;

    const px = laneToX(playerLane);
    const py = playerY;
    const ox = laneToX(phoneObject.lane);
    const oy = phoneObject.y;

    const horizontallyAligned = Math.abs(px - ox) < 70;
    const verticallyAligned = Math.abs(py - oy) < 70;

    if (horizontallyAligned && verticallyAligned && !reachedPhone) {
      explodeAt(px, py - 40, '#ffd1ff');
      endRun(true);
    }

    if (phoneObject.y > HEIGHT + 200) {
      phoneObject = null;
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
    }
  }
}

function explodeAt(x, y, color) {
  for (let i = 0; i < 18; i++) {
    addParticle(x, y, color);
  }
}

// ===== Drawing =====
function drawBackground() {
  // Vignette base
  const grad = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT * 0.2, 50,
    WIDTH / 2, HEIGHT * 0.5, HEIGHT * 0.9
  );
  grad.addColorStop(0, '#251032');
  grad.addColorStop(0.4, '#08030e');
  grad.addColorStop(1, '#010003');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Hall floor: simple perspective stripes
  const floorHeight = HEIGHT * 0.6;
  const floorY = HEIGHT - floorHeight * 0.1;
  const horizonY = HEIGHT * 0.22;

  // Draw base floor gradient
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, HEIGHT);
  floorGrad.addColorStop(0, 'rgba(255, 215, 160, 0.12)');
  floorGrad.addColorStop(0.4, 'rgba(250, 190, 255, 0.18)');
  floorGrad.addColorStop(1, 'rgba(10, 4, 16, 1)');
  ctx.fillStyle = floorGrad;

  ctx.beginPath();
  ctx.moveTo(-100, HEIGHT);
  ctx.lineTo(WIDTH + 100, HEIGHT);
  ctx.lineTo(WIDTH * 0.7, horizonY);
  ctx.lineTo(WIDTH * 0.3, horizonY);
  ctx.closePath();
  ctx.fill();

  // Corridor rails (gold mirror frames)
  ctx.strokeStyle = 'rgba(255, 210, 150, 0.85)';
  ctx.lineWidth = 3;

  const leftXBottom = WIDTH * 0.3;
  const rightXBottom = WIDTH * 0.7;
  const leftXTop = WIDTH * 0.36;
  const rightXTop = WIDTH * 0.64;

  ctx.beginPath();
  ctx.moveTo(leftXBottom, HEIGHT);
  ctx.lineTo(leftXTop, horizonY);
  ctx.moveTo(rightXBottom, HEIGHT);
  ctx.lineTo(rightXTop, horizonY);
  ctx.stroke();

  // Inner mirror rails for lanes
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(255, 240, 220, 0.65)';

  const midBottom = WIDTH / 2;
  const midTop = WIDTH / 2;

  ctx.beginPath();
  ctx.moveTo(midBottom, HEIGHT);
  ctx.lineTo(midTop, horizonY);
  ctx.stroke();

  // Gold sparkles
  for (let i = 0; i < 26; i++) {
    const t = Math.random();
    const x = WIDTH * 0.28 + Math.random() * WIDTH * 0.44;
    const y = horizonY + (HEIGHT - horizonY) * Math.random();
    ctx.fillStyle = `rgba(255, ${190 + Math.floor(Math.random() * 40)}, 140, ${Math.random() * 0.7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Optional: overlay stylised background still very faintly
  if (bgLoaded && bgImage) {
    const scale = Math.max(WIDTH / bgImage.width, HEIGHT / bgImage.height);
    const w = bgImage.width * scale;
    const h = bgImage.height * scale;
    const x = (WIDTH - w) / 2;
    const y = (HEIGHT - h) / 2;
    ctx.globalAlpha = 0.18;
    ctx.drawImage(bgImage, x, y, w, h);
    ctx.globalAlpha = 1.0;
  }

  // Soft frame / CRT edge
  const vignetteGrad = ctx.createRadialGradient(
    WIDTH / 2, HEIGHT / 2, WIDTH * 0.2,
    WIDTH / 2, HEIGHT / 2, WIDTH * 0.7
  );
  vignetteGrad.addColorStop(0, 'rgba(0,0,0,0)');
  vignetteGrad.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = vignetteGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawPlayer() {
  const x = laneToX(playerLane);
  const y = playerY;

  // Silhouette figure in suit
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 42, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#050309';
  ctx.fillRect(-18, -60, 36, 70);

  // Legs
  const legGrad = ctx.createLinearGradient(0, -10, 0, 40);
  legGrad.addColorStop(0, '#fce2aa');
  legGrad.addColorStop(0.4, '#e57d4b');
  legGrad.addColorStop(0.7, '#c03258');
  legGrad.addColorStop(1, '#47103b');
  ctx.fillStyle = legGrad;
  ctx.fillRect(-16, 10, 12, 40);
  ctx.fillRect(4, 10, 12, 40);

  // Tie
  const tieGrad = ctx.createLinearGradient(0, -60, 0, 0);
  tieGrad.addColorStop(0, '#ffdf9a');
  tieGrad.addColorStop(0.5, '#f15d3b');
  tieGrad.addColorStop(1, '#8b1b5a');
  ctx.fillStyle = tieGrad;
  ctx.beginPath();
  ctx.moveTo(-4, -60);
  ctx.lineTo(4, -60);
  ctx.lineTo(7, -28);
  ctx.lineTo(0, -18);
  ctx.lineTo(-7, -28);
  ctx.closePath();
  ctx.fill();

  // Collar
  ctx.fillStyle = '#f5e6ff';
  ctx.beginPath();
  ctx.moveTo(-8, -60);
  ctx.lineTo(0, -52);
  ctx.lineTo(8, -60);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#f7d9ce';
  ctx.beginPath();
  ctx.ellipse(0, -78, 14, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#e6393d';
  ctx.beginPath();
  ctx.moveTo(-13, -86);
  ctx.bezierCurveTo(-8, -96, 4, -100, 13, -88);
  ctx.bezierCurveTo(6, -90, 3, -82, -5, -80);
  ctx.bezierCurveTo(-10, -80, -12, -82, -13, -86);
  ctx.closePath();
  ctx.fill();

  // Phone receiver hint (small arc)
  ctx.strokeStyle = 'rgba(255, 192, 222, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(10, -78, 10, Math.PI * 0.2, Math.PI * 1.2);
  ctx.stroke();

  ctx.restore();
}

function drawObstacles() {
  for (const o of obstacles) {
    const x = laneToX(o.lane);
    const y = o.y;

    if (o.type === 'fire') {
      // Fire pillar
      const grad = ctx.createLinearGradient(0, y - 40, 0, y + 20);
      grad.addColorStop(0, '#ffe9b0');
      grad.addColorStop(0.4, '#ffb45f');
      grad.addColorStop(1, '#ff3260');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 24, y + 20);
      ctx.lineTo(x, y - 42);
      ctx.lineTo(x + 24, y + 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(x - 18, y - 10, 12, 6);
    } else if (o.type === 'ghoul') {
      // Mirror ghoul: stretched silhouette with glowing eyes
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#1b041f';
      ctx.fillRect(-20, -46, 40, 70);

      ctx.fillStyle = 'rgba(255, 130, 255, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-6, -30, 4, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(6, -30, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 200, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-22, -48, 44, 74);

      ctx.restore();
    }
  }
}

function drawPhone() {
  if (!phoneObject) return;
  const x = laneToX(phoneObject.lane);
  const y = phoneObject.y;

  ctx.save();
  ctx.translate(x, y);

  // Pedestal
  ctx.fillStyle = '#f5eafc';
  ctx.fillRect(-24, -16, 48, 6);
  ctx.fillStyle = '#b98ad7';
  ctx.fillRect(-4, -10, 8, 34);

  // Phone body
  const phoneGrad = ctx.createLinearGradient(-26, -34, 26, -10);
  phoneGrad.addColorStop(0, '#d8829f');
  phoneGrad.addColorStop(1, '#f2b6ce');
  ctx.fillStyle = phoneGrad;
  ctx.beginPath();
  ctx.roundRect(-26, -34, 52, 26, 6);
  ctx.fill();

  // Dial
  ctx.fillStyle = '#fbeedc';
  ctx.beginPath();
  ctx.ellipse(0, -22, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ring aura
  const t = performance.now() * 0.004;
  const pulse = (Math.sin(t) + 1) * 0.5;
  ctx.strokeStyle = `rgba(255, 210, 255, ${0.2 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -22, 26 + pulse * 10, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawParticles() {
  for (const p of particles) {
    const alpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render() {
  drawBackground();
  drawObstacles();
  drawPhone();
  drawPlayer();
  drawParticles();

  // Subtle scanlines
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#000000';
  for (let y = 0; y < HEIGHT; y += 4) {
    ctx.fillRect(0, y, WIDTH, 2);
  }
  ctx.globalAlpha = 1;
}

// ===== Main loop =====
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// ===== Buttons =====
startButton.addEventListener('click', () => {
  startGame();
});

restartButton.addEventListener('click', () => {
  resetGame();
});

// Initialise
resetGame();
