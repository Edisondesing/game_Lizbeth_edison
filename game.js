// ============================================================
//  SPACE GO
//  Naves espaciales • 1P / 2P • Efectos profesionales
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ========== ESTADO ==========
let state = 'menu'; // menu | playing | gameover | controls
let mode = 1;      // 1 o 2 jugadores
let wave = 1;
let score1 = 0, score2 = 0;

// ========== INPUT ==========
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

// ========== BOTONES ==========
document.getElementById('btn-1p').onclick = () => startGame(1);
document.getElementById('btn-2p').onclick = () => startGame(2);
document.getElementById('btn-fullscreen').onclick = () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
};
document.getElementById('btn-controls').onclick = () => {
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('controls-panel').classList.remove('hidden');
  state = 'controls';
};
document.getElementById('btn-back').onclick = () => {
  document.getElementById('controls-panel').classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
  state = 'menu';
};
document.getElementById('btn-restart').onclick = () => startGame(mode);
document.getElementById('btn-menu').onclick = () => {
  document.getElementById('gameover').classList.add('hidden');
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
  state = 'menu';
};

// ========== ENTIDADES ==========
const stars = [];
const bullets = [];
const particles = [];
const enemies = [];
const asteroids = [];
const explosions = [];

let ships = [];

// Generar estrellas de fondo
function createStars() {
  stars.length = 0;
  for (let i = 0; i < 220; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      z: Math.random() * 3 + 0.3,
      size: Math.random() * 2.2 + 0.4
    });
  }
}

// ========== NAVE ==========
function createShip(id, x, y, color, controls) {
  return {
    id,
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    radius: 18,
    health: 3,
    maxHealth: 3,
    color,
    controls,
    cooldown: 0,
    thrust: false,
    invincible: 0,
    score: 0
  };
}

// ========== INICIAR JUEGO ==========
function startGame(playerCount) {
  mode = playerCount;
  state = 'playing';
  wave = 1;
  score1 = score2 = 0;

  document.getElementById('menu').classList.add('hidden');
  document.getElementById('gameover').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('p2-hud').classList.toggle('hidden', mode === 1);

  createStars();
  bullets.length = 0;
  particles.length = 0;
  enemies.length = 0;
  asteroids.length = 0;
  explosions.length = 0;

  ships = [];
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ships.push(createShip(1, cx - (mode === 2 ? 120 : 0), cy + 80, '#00f2ff', {
    up: 'w', down: 's', left: 'a', right: 'd', shoot: ' '
  }));

  if (mode === 2) {
    ships.push(createShip(2, cx + 120, cy + 80, '#ff6b81', {
      up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', shoot: 'r'
    }));
  }

  spawnWave();
  updateHUD();
  showMessage(mode === 1 ? 'MISIÓN INICIADA' : 'MODO 2 JUGADORES');
}

// ========== OLEADAS ==========
function spawnWave() {
  const count = 4 + wave * 2;
  for (let i = 0; i < count; i++) {
    const side = Math.floor(Math.random() * 4);
    let x, y;
    if (side === 0) { x = Math.random() * canvas.width; y = -40; }
    else if (side === 1) { x = canvas.width + 40; y = Math.random() * canvas.height; }
    else if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 40; }
    else { x = -40; y = Math.random() * canvas.height; }

    enemies.push({
      x, y,
      vx: (Math.random() - 0.5) * 1.8,
      vy: (Math.random() - 0.5) * 1.8,
      radius: 16 + Math.random() * 10,
      health: 2 + Math.floor(wave / 2),
      maxHealth: 2 + Math.floor(wave / 2),
      angle: Math.random() * Math.PI * 2,
      type: Math.random() < 0.3 ? 'fast' : 'normal',
      flash: 0
    });
  }

  // Asteroides
  for (let i = 0; i < 3 + wave; i++) {
    asteroids.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 1.5,
      vy: (Math.random() - 0.5) * 1.5,
      radius: 22 + Math.random() * 28,
      angle: 0,
      spin: (Math.random() - 0.5) * 0.04
    });
  }

  document.getElementById('wave-text').textContent = `OLEADA ${wave}`;
}

// ========== DISPARO ==========
function shoot(ship) {
  if (ship.cooldown > 0 || ship.health <= 0) return;
  ship.cooldown = 9;

  const speed = 14;
  const bx = ship.x + Math.cos(ship.angle) * 22;
  const by = ship.y + Math.sin(ship.angle) * 22;

  bullets.push({
    x: bx, y: by,
    vx: Math.cos(ship.angle) * speed,
    vy: Math.sin(ship.angle) * speed,
    life: 55,
    owner: ship.id,
    color: ship.color,
    radius: 3.5
  });

  // Efecto de cañón
  for (let i = 0; i < 6; i++) {
    particles.push({
      x: bx, y: by,
      vx: Math.cos(ship.angle) * (2 + Math.random() * 4) + (Math.random()-0.5)*2,
      vy: Math.sin(ship.angle) * (2 + Math.random() * 4) + (Math.random()-0.5)*2,
      life: 12 + Math.random() * 10,
      maxLife: 22,
      size: 2 + Math.random() * 2,
      color: ship.color
    });
  }
}

// ========== EXPLOSIONES ==========
function explode(x, y, color, size = 1) {
  for (let i = 0; i < 18 * size; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 5 * size;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 25 + Math.random() * 30,
      maxLife: 55,
      size: 2 + Math.random() * 4 * size,
      color: color || '#fff'
    });
  }
  explosions.push({ x, y, radius: 5, maxRadius: 45 * size, life: 20, maxLife: 20 });
}

// ========== UPDATE ==========
function update() {
  if (state !== 'playing') return;

  // Estrellas (parallax)
  stars.forEach(s => {
    s.y += s.z * 0.6;
    if (s.y > canvas.height) {
      s.y = 0;
      s.x = Math.random() * canvas.width;
    }
  });

  // Naves
  ships.forEach(ship => {
    if (ship.health <= 0) return;

    const c = ship.controls;
    let ax = 0, ay = 0;
    ship.thrust = false;

    if (keys[c.up])    { ay -= 1; ship.thrust = true; }
    if (keys[c.down])  { ay += 1; }
    if (keys[c.left])  { ax -= 1; }
    if (keys[c.right]) { ax += 1; }

    // Rotación suave hacia dirección de movimiento
    if (ax !== 0 || ay !== 0) {
      const target = Math.atan2(ay, ax);
      let diff = target - ship.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      ship.angle += diff * 0.12;
    }

    // Aceleración
    const force = 0.28;
    ship.vx += Math.cos(ship.angle) * (ship.thrust ? force : 0);
    ship.vy += Math.sin(ship.angle) * (ship.thrust ? force : 0);

    // Frenado + límites de velocidad
    ship.vx *= 0.985;
    ship.vy *= 0.985;
    const maxSpeed = 7.5;
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > maxSpeed) {
      ship.vx = (ship.vx / sp) * maxSpeed;
      ship.vy = (ship.vy / sp) * maxSpeed;
    }

    ship.x += ship.vx;
    ship.y += ship.vy;

    // Wrap
    if (ship.x < -30) ship.x = canvas.width + 30;
    if (ship.x > canvas.width + 30) ship.x = -30;
    if (ship.y < -30) ship.y = canvas.height + 30;
    if (ship.y > canvas.height + 30) ship.y = -30;

    // Disparo
    if (keys[c.shoot]) shoot(ship);
    if (ship.cooldown > 0) ship.cooldown--;
    if (ship.invincible > 0) ship.invincible--;

    // Trail de motor
    if (ship.thrust && Math.random() < 0.7) {
      particles.push({
        x: ship.x - Math.cos(ship.angle) * 16,
        y: ship.y - Math.sin(ship.angle) * 16,
        vx: -Math.cos(ship.angle) * 2 + (Math.random()-0.5),
        vy: -Math.sin(ship.angle) * 2 + (Math.random()-0.5),
        life: 15 + Math.random() * 12,
        maxLife: 27,
        size: 3 + Math.random() * 3,
        color: ship.id === 1 ? '#00f2ff' : '#ff6b81'
      });
    }
  });

  // Balas
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    b.life--;
    if (b.life <= 0 || b.x < -20 || b.x > canvas.width + 20 || b.y < -20 || b.y > canvas.height + 20) {
      bullets.splice(i, 1);
    }
  }

  // Enemigos
  enemies.forEach(e => {
    // Perseguir jugador más cercano
    let closest = null, minD = Infinity;
    ships.forEach(s => {
      if (s.health <= 0) return;
      const d = Math.hypot(s.x - e.x, s.y - e.y);
      if (d < minD) { minD = d; closest = s; }
    });

    if (closest) {
      const angle = Math.atan2(closest.y - e.y, closest.x - e.x);
      const speed = e.type === 'fast' ? 2.1 : 1.25;
      e.vx += Math.cos(angle) * 0.04;
      e.vy += Math.sin(angle) * 0.04;
      const sp = Math.hypot(e.vx, e.vy);
      if (sp > speed) {
        e.vx = (e.vx / sp) * speed;
        e.vy = (e.vy / sp) * speed;
      }
    }

    e.x += e.vx;
    e.y += e.vy;
    e.angle += 0.02;
    if (e.flash > 0) e.flash--;
  });

  // Asteroides
  asteroids.forEach(a => {
    a.x += a.vx;
    a.y += a.vy;
    a.angle += a.spin;
    if (a.x < -60) a.x = canvas.width + 60;
    if (a.x > canvas.width + 60) a.x = -60;
    if (a.y < -60) a.y = canvas.height + 60;
    if (a.y > canvas.height + 60) a.y = -60;
  });

  // Colisiones bala vs enemigo
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius) {
        e.health--;
        e.flash = 6;
        bullets.splice(i, 1);
        if (e.health <= 0) {
          explode(e.x, e.y, '#ff6b81', 1.2);
          const owner = ships.find(s => s.id === b.owner);
          if (owner) {
            owner.score += 100;
            if (owner.id === 1) score1 += 100;
            else score2 += 100;
          }
          enemies.splice(j, 1);
        }
        break;
      }
    }
  }

  // Colisiones bala vs asteroide
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    for (let j = asteroids.length - 1; j >= 0; j--) {
      const a = asteroids[j];
      if (Math.hypot(b.x - a.x, b.y - a.y) < a.radius + b.radius) {
        bullets.splice(i, 1);
        explode(a.x, a.y, '#a4b0be', 0.8);
        if (a.radius > 30) {
          // Dividir
          for (let k = 0; k < 2; k++) {
            asteroids.push({
              x: a.x, y: a.y,
              vx: (Math.random() - 0.5) * 3,
              vy: (Math.random() - 0.5) * 3,
              radius: a.radius * 0.55,
              angle: 0,
              spin: (Math.random() - 0.5) * 0.06
            });
          }
        }
        asteroids.splice(j, 1);
        break;
      }
    }
  }

  // Colisiones nave vs enemigo / asteroide
  ships.forEach(ship => {
    if (ship.health <= 0 || ship.invincible > 0) return;

    enemies.forEach((e, j) => {
      if (Math.hypot(ship.x - e.x, ship.y - e.y) < ship.radius + e.radius - 4) {
        ship.health--;
        ship.invincible = 90;
        explode(e.x, e.y, '#ff6b81', 1);
        enemies.splice(j, 1);
        updateHUD();
      }
    });

    asteroids.forEach(a => {
      if (Math.hypot(ship.x - a.x, ship.y - a.y) < ship.radius + a.radius - 6) {
        ship.health--;
        ship.invincible = 90;
        ship.vx *= -0.6;
        ship.vy *= -0.6;
        updateHUD();
      }
    });
  });

  // Partículas
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Explosiones
  for (let i = explosions.length - 1; i >= 0; i--) {
    explosions[i].life--;
    if (explosions[i].life <= 0) explosions.splice(i, 1);
  }

  // Siguiente oleada
  if (enemies.length === 0 && asteroids.length < 3) {
    wave++;
    spawnWave();
    showMessage(`OLEADA ${wave}`);
  }

  // Game Over
  const alive = ships.some(s => s.health > 0);
  if (!alive) {
    state = 'gameover';
    document.getElementById('gameover').classList.remove('hidden');
    document.getElementById('final-score').textContent =
      mode === 1 ? `Puntuación: ${score1}` : `P1: ${score1}  |  P2: ${score2}`;
  }

  updateHUD();
}

function updateHUD() {
  document.getElementById('score1').textContent = score1;
  document.getElementById('score2').textContent = score2;

  const hearts = h => '❤ '.repeat(Math.max(0, h)).trim() || '💀';
  if (ships[0]) document.getElementById('lives1').textContent = hearts(ships[0].health);
  if (ships[1]) document.getElementById('lives2').textContent = hearts(ships[1].health);
}

// ========== DRAW ==========
function draw() {
  // Fondo espacial
  ctx.fillStyle = '#03010a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Nebulosa sutil
  const grd = ctx.createRadialGradient(
    canvas.width * 0.3, canvas.height * 0.4, 0,
    canvas.width * 0.3, canvas.height * 0.4, canvas.width * 0.7
  );
  grd.addColorStop(0, 'rgba(40, 20, 80, 0.25)');
  grd.addColorStop(1, 'transparent');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Estrellas
  stars.forEach(s => {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * s.z * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${0.4 + s.z * 0.3})`;
    ctx.fill();
  });

  // Asteroides (con textura y sombra)
  asteroids.forEach(a => {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);

    // Sombra
    ctx.beginPath();
    ctx.arc(4, 4, a.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();

    // Cuerpo
    ctx.beginPath();
    ctx.arc(0, 0, a.radius, 0, Math.PI * 2);
    const ag = ctx.createRadialGradient(-a.radius*0.3, -a.radius*0.3, 0, 0, 0, a.radius);
    ag.addColorStop(0, '#57606f');
    ag.addColorStop(1, '#2f3542');
    ctx.fillStyle = ag;
    ctx.fill();

    // Cráteres
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.arc(-a.radius*0.3, -a.radius*0.2, a.radius*0.25, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(a.radius*0.25, a.radius*0.15, a.radius*0.18, 0, Math.PI*2); ctx.fill();

    ctx.restore();
  });

  // Enemigos
  enemies.forEach(e => {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);

    // Sombra
    ctx.beginPath();
    ctx.arc(3, 3, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    // Cuerpo
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.7);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.7);
    ctx.closePath();

    ctx.fillStyle = e.flash > 0 ? '#fff' : '#ff4757';
    ctx.shadowColor = '#ff4757';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  });

  // Balas con glow
  bullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = b.color + '44';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Partículas
  particles.forEach(p => {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Explosiones
  explosions.forEach(ex => {
    const t = 1 - ex.life / ex.maxLife;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, ex.maxRadius * t, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 200, 50, ${1 - t})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  // Naves
  ships.forEach(ship => {
    if (ship.health <= 0) return;
    if (ship.invincible > 0 && Math.floor(ship.invincible / 4) % 2 === 0) return;

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle + Math.PI / 2);

    // Sombra
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(14, 14);
    ctx.lineTo(0, 8);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();

    // Cuerpo de la nave
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(13, 14);
    ctx.lineTo(0, 7);
    ctx.lineTo(-13, 14);
    ctx.closePath();

    const ng = ctx.createLinearGradient(0, -20, 0, 14);
    ng.addColorStop(0, '#fff');
    ng.addColorStop(0.5, ship.color);
    ng.addColorStop(1, '#111');
    ctx.fillStyle = ng;
    ctx.shadowColor = ship.color;
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Cabina
    ctx.beginPath();
    ctx.arc(0, -4, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Motor
    if (ship.thrust) {
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 26 + Math.random() * 8);
      ctx.lineTo(6, 12);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = ship.color;
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  });
}

// ========== MENSAJE ==========
function showMessage(text) {
  const el = document.getElementById('message');
  el.textContent = text;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

// ========== LOOP ==========
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

createStars();
requestAnimationFrame(loop);