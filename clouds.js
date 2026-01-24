import { specialEvents } from './special_events.js';

const CLOUD_ASSETS = [
    '/cloud1.gif',
    '/cloud2.gif',
    '/cloud3.gif',
    '/cloud4.gif'
];

export function initClouds() {
    const layer = document.getElementById('cloud-layer');
    if (!layer) return;

    const clouds = Array.from({length: 6}, () => {
        const img = document.createElement('img');
        img.className = 'cloud';
        layer.appendChild(img);
        return { el: img, x: Math.random() * window.innerWidth, y: 0, s: 0, sc: 0 };
    });

    const reset = (c, init) => {
        // Reset position logic
        c.x = init ? c.x : -250;
        
        // 10% Chance for Special Event (only if not initial spawn)
        if (!init && Math.random() < 0.1) {
            specialEvents.spawn();
            c.isHidden = true;
            c.el.style.display = 'none';
        } else {
            c.isHidden = false;
            c.el.style.display = 'block';
        }

        c.y = Math.random() * (window.innerHeight * 0.15);
        c.s = (0.375 + Math.random() * 0.625);
        c.sc = 0.1 * (0.7 + Math.random() * 0.6);
        c.el.src = CLOUD_ASSETS[Math.floor(Math.random() * CLOUD_ASSETS.length)];
    };

    clouds.forEach(c => reset(c, true));

    function loop() {
        clouds.forEach(c => {
            c.x += c.s;
            if (c.x > window.innerWidth) reset(c);
            c.el.style.transform = `translate(${c.x}px, ${c.y}px) scale(${c.sc})`;
        });
        requestAnimationFrame(loop);
    }
    loop();
}