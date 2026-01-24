const canvas = document.getElementById('menu-canvas');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('main-menu');
let width, height;

// Assets
const images = [
    '/ball1-idle.png', '/ball2-idle.png', '/ball3-idle.png', 
    '/ball4-idle (1).png', '/ball5-idle.png', '/ball6-idle.png', 
    '/ball7-idle.png', '/ball8-idle.png', '/ball9-idle.png', 
    '/ball10-idle.png'
].map(src => { const img = new Image(); img.src = src; return img; });
const sammy = new Image(); sammy.src = '/sammy.png';

// Setup
const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
};
window.addEventListener('resize', resize);
resize();

// Drop System
const resetDrop = (d = {}) => {
    d.x = Math.random() * width;
    d.y = d.y ? -50 : Math.random() * height; // Initial random placement vs reset to top
    d.size = 32 + Math.random() * 32;
    d.speed = 2 + Math.random() * 4;
    d.rot = Math.random() * 6;
    d.rotSpeed = (Math.random() - 0.5) * 0.1;
    d.img = Math.random() < 0.02 ? sammy : images[Math.floor(Math.random() * images.length)];
    return d;
};
const drops = Array.from({length: 20}, () => resetDrop({y: 1})); // y:1 signals initial random placement

// Loop
function loop() {
    if (menu.style.display === 'none') return;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 0.6;
    
    for (let d of drops) {
        d.y += d.speed;
        d.rot += d.rotSpeed;
        if (d.y > height + 50) resetDrop(d);
        
        if (d.img.complete && d.y + d.size > 0) {
            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(d.rot);
            ctx.drawImage(d.img, -d.size/2, -d.size/2, d.size, d.size);
            ctx.restore();
        }
    }
    
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
}
loop();

// Sequence
let gameReady = false, timeReady = false;
const check = () => {
    const playBtn = document.getElementById('menu-logo');
    if (gameReady && timeReady) {
        playBtn.style.opacity = '1';
        playBtn.classList.add('ready');
        playBtn.onclick = (e) => {
            e.stopPropagation();
            menu.style.opacity = '0';
            setTimeout(() => { 
                menu.style.display = 'none'; 
                window.dispatchEvent(new Event('start-intro')); 
            }, 1000);
        };
    }
};

window.addEventListener('game-loaded', () => { gameReady = true; check(); });
setTimeout(() => {
    timeReady = true; 
    check();
}, 1000);