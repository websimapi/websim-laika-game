const canvas = document.getElementById('boss-canvas');
const ctx = canvas.getContext('2d');
const layer = document.getElementById('boss-layer');
const bossAudio = document.getElementById('boss-music');
const hpFill = document.getElementById('boss-hp-fill');
const playerHpFill = document.getElementById('player-hp-fill');

let bossHp = 50;
let bossMaxHp = 50;
let playerHp = 100;
let gameActive = false;
let phase = 1;
let bossTransitioning = false;

const sprites = {
    player: new Image(),
    boss: new Image(),
    bossAngry: new Image(),
    bullet: new Image(),
    hazard: new Image()
};

sprites.player.src = '/ball8-idle.png';
sprites.boss.src = '/ball6-idle.png';
sprites.bossAngry.src = '/ball6-win.png';
sprites.bullet.src = '/ball1-win.png'; // Small yellow bullet
sprites.hazard.src = '/ball10-idle.png'; // Bombs as hazards

const player = {
    x: 200, y: 500,
    w: 32, h: 32,
    speed: 5
};

const boss = {
    x: 300, y: 150,
    targetX: 300, targetY: 150,
    size: 120,
    angle: 0
};

let bullets = [];
let hazards = [];
let enemyBullets = [];
let frame = 0;

export function startBossFight() {
    layer.style.display = 'flex';
    canvas.width = 600;
    canvas.height = 700;
    gameActive = true;

    if (bossAudio) {
        bossAudio.volume = 0.5;
        bossAudio.currentTime = 0;
        bossAudio.play().catch(e => console.log("Boss music blocked:", e));
    }
    
    // Controls
    const keys = {};
    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);

    function loop() {
        if (!gameActive) return;
        frame++;
        update(keys);
        draw();
        requestAnimationFrame(loop);
    }
    loop();
}

function update(keys) {
    if (bossTransitioning) return;

    // Player Move
    if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
    if (keys['ArrowUp'] || keys['KeyW']) player.y -= player.speed;
    if (keys['ArrowDown'] || keys['KeyS']) player.y += player.speed;

    player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.h, player.y));

    // Boss Movement Logic
    const moveFreq = phase === 1 ? 0.02 : 0.05;
    const moveDist = phase === 1 ? 150 : 250;
    boss.x = 300 + Math.sin(frame * moveFreq) * moveDist;
    boss.y = 150 + Math.cos(frame * moveFreq * 1.5) * 50;

    // Shooting (Player)
    if (frame % 8 === 0) {
        bullets.push({ x: player.x + player.w/2 - 8, y: player.y, w: 16, h: 16 });
    }

    // Update Player Bullets
    bullets.forEach((b, i) => {
        b.y -= 10;
        if (b.y < -20) bullets.splice(i, 1);
        
        // Hit Boss
        const dx = b.x - boss.x;
        const dy = b.y - boss.y;
        if (Math.sqrt(dx*dx + dy*dy) < 60) {
            bossHp -= 0.5;
            bullets.splice(i, 1);
            hpFill.style.width = (Math.max(0, bossHp) / bossMaxHp * 100) + '%';
        }
    });

    // Boss Attacks
    if (frame % (phase === 1 ? 60 : 30) === 0) {
        const count = phase === 1 ? 8 : 12;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (frame * 0.05);
            enemyBullets.push({
                x: boss.x,
                y: boss.y,
                vx: Math.cos(angle) * (phase === 1 ? 4 : 6),
                vy: Math.sin(angle) * (phase === 1 ? 4 : 6),
                size: phase === 1 ? 24 : 26
            });
        }
    }

    // Phase 2 Special Attack: Aimed shots
    if (phase === 2 && frame % 45 === 0) {
        const dx = (player.x + player.w/2) - boss.x;
        const dy = (player.y + player.h/2) - boss.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        enemyBullets.push({
            x: boss.x,
            y: boss.y,
            vx: (dx / dist) * 8,
            vy: (dy / dist) * 8,
            size: 28,
            warning: true
        });
    }

    if (frame % 45 === 0) {
        hazards.push({
            x: Math.random() * canvas.width,
            y: -50,
            vy: (phase === 1 ? 4 : 8) + Math.random() * 4,
            size: 40
        });
    }

    // Update Enemy Bullets
    enemyBullets.forEach((b, i) => {
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < -100 || b.x > canvas.width + 100 || b.y < -100 || b.y > canvas.height + 100) {
            enemyBullets.splice(i, 1);
        }
        // Hit Player
        if (checkCircleCollision(b.x, b.y, b.size/2, player.x + player.w/2, player.y + player.h/2, player.w/2)) {
            takeDamage(phase === 1 ? 5 : 10);
            enemyBullets.splice(i, 1);
        }
    });

    // Update Hazards
    hazards.forEach((h, i) => {
        h.y += h.vy;
        if (h.y > canvas.height + 50) hazards.splice(i, 1);
        // Hit Player
        if (checkCircleCollision(h.x, h.y, h.size/2, player.x + player.w/2, player.y + player.h/2, player.w/2)) {
            takeDamage(10);
            hazards.splice(i, 1);
        }
    });

    if (bossHp <= 0) {
        if (phase === 1) {
            startPhaseTwo();
        } else {
            winGame();
        }
    }
    if (playerHp <= 0) loseGame();
}

function startPhaseTwo() {
    phase = 2;
    bossHp = 10;
    bossMaxHp = 10;
    bossTransitioning = true;
    layer.classList.add('glitch-effect');
    setTimeout(() => {
        layer.classList.remove('glitch-effect');
        bossTransitioning = false;
        hpFill.style.backgroundColor = '#ff00ff';
        hpFill.style.width = '100%';
    }, 1500);
}

function takeDamage(amt = 5) {
    playerHp -= amt;
    playerHpFill.style.width = playerHp + '%';
    layer.classList.add('glitch-effect');
    setTimeout(() => layer.classList.remove('glitch-effect'), 100);
}

function checkCircleCollision(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx*dx + dy*dy) < (r1 + r2);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (bossTransitioning && frame % 10 < 5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw Player
    ctx.drawImage(sprites.player, player.x, player.y, player.w, player.h);

    // Draw Boss
    const bossImg = phase === 2 ? sprites.bossAngry : sprites.boss;
    const bossSize = (phase === 2 ? 160 : 120) + Math.sin(frame * 0.1) * 10;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    if (phase === 2) ctx.rotate(Math.sin(frame * 0.2) * 0.1);
    ctx.drawImage(bossImg, -bossSize/2, -bossSize/2, bossSize, bossSize);
    ctx.restore();

    // Draw Player Bullets
    bullets.forEach(b => ctx.drawImage(sprites.bullet, b.x, b.y, b.w, b.h));
    
    // Draw Enemy Bullets
    enemyBullets.forEach(b => {
        ctx.fillStyle = b.warning ? '#ff00ff' : '#f00';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size/2, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Draw Hazards
    hazards.forEach(h => {
        ctx.drawImage(sprites.hazard, h.x - h.size/2, h.y - h.size/2, h.size, h.size);
    });
}

async function winGame() {
    gameActive = false;
    if (bossAudio) {
        // Fade out music
        const fadeInterval = setInterval(() => {
            if (bossAudio.volume > 0.05) bossAudio.volume -= 0.05;
            else {
                bossAudio.pause();
                clearInterval(fadeInterval);
            }
        }, 100);
    }
    
    document.body.classList.remove('glitch-effect');
    bossTransitioning = true; // Stop updates

    // Create cinematic dialogue bubble in boss layer
    const diag = document.createElement('div');
    diag.className = 'chat-bubble';
    diag.style.position = 'absolute';
    diag.style.left = '50%';
    diag.style.top = '30%';
    diag.style.transform = 'translate(-50%, -50%)';
    diag.style.zIndex = '30000';
    diag.innerText = "NO... THIS... THIS WAS MY KINGDOM...";
    layer.appendChild(diag);

    await new Promise(r => setTimeout(r, 2000));
    diag.innerText = "YOU... ARE NOTHING... BUT A...";
    
    // Boss vibration intensity
    let vib = 0;
    const vibInt = setInterval(() => {
        vib += 0.5;
        boss.x = 300 + (Math.random() - 0.5) * vib;
        boss.y = 150 + (Math.random() - 0.5) * vib;
        draw();
    }, 16);

    await new Promise(r => setTimeout(r, 2000));
    diag.innerText = "GRAAAAAAAHHHHH!!!";
    layer.classList.add('glitch-effect');

    await new Promise(r => setTimeout(r, 1000));
    clearInterval(vibInt);
    
    // White out
    const flash = document.createElement('div');
    flash.style.position = 'fixed';
    flash.style.top = '0';
    flash.style.left = '0';
    flash.style.width = '100%';
    flash.style.height = '100%';
    flash.style.background = 'white';
    flash.style.zIndex = '40000';
    flash.style.opacity = '0';
    flash.style.transition = 'opacity 2s ease-in';
    document.body.appendChild(flash);
    
    setTimeout(() => flash.style.opacity = '1', 50);

    await new Promise(r => setTimeout(r, 2500));
    layer.style.display = 'none';
    
    // Trigger the final ending cinematic in intro.js
    window.dispatchEvent(new Event('boss-defeated-cinematic'));
    
    setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => flash.remove(), 2000);
    }, 500);
}

function loseGame() {
    gameActive = false;
    if (bossAudio) bossAudio.pause();
    layer.classList.add('glitch-effect');
    layer.innerHTML = `
        <div style="font-size:64px; color: red; text-shadow: 4px 4px #000; text-align:center;">
            YOU WERE ERASED<br>
            <div style="font-size:18px; margin-top:50px; cursor:pointer; color:white;" onclick="location.reload()">TRY AGAIN?</div>
        </div>
    `;
}