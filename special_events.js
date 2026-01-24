import { assets } from './assets.js';
import { CONFIG } from './config.js';

export class SpecialEventManager {
    constructor() {
        this.activeEntity = null; // { el, x, y, speed, bubbles: [] }
        this.layer = null;
        this.spawnCallback = null;
        this.isCompleted = false; // Ensures ball 11 event happens only once successfully
    }

    init(layerElement, spawnBallFn, getMaxTierFn) {
        this.layer = layerElement;
        this.spawnCallback = spawnBallFn;
        this.getMaxTier = getMaxTierFn || (() => 1);
        this.startItemTimer();
    }

    startItemTimer() {
        setInterval(() => {
            // Only spawn items if player has reached tier 3 (Zed)
            // 45 seconds interval, 39% chance
            if (this.getMaxTier() >= 3 && Math.random() < 0.39) {
                this.spawnRandomItem();
            }
        }, 45000);
    }

    spawnRandomItem() {
        const items = CONFIG.ITEMS;
        const item = items[Math.floor(Math.random() * items.length)];
        const x = 50 + Math.random() * (window.innerWidth - 100);
        
        if (this.spawnCallback) {
            this.spawnCallback(item.tier, x, -50);
            this.showBanner(`${item.name.toUpperCase()} SPAWNED!`);
        }
    }

    showBanner(text) {
        const banner = document.createElement('div');
        banner.className = 'event-banner';
        banner.innerText = text;
        document.body.appendChild(banner);
        
        setTimeout(() => {
            banner.classList.add('fade-out');
            setTimeout(() => banner.remove(), 1000);
        }, 3000);
    }

    spawn() {
        if (this.activeEntity || this.isCompleted) return; // Only one at a time, and only if not completed

        const el = document.createElement('img');
        el.src = '/ball11-baloon.gif';
        el.style.position = 'absolute';
        el.style.width = '150px'; 
        el.style.height = 'auto';
        el.style.imageRendering = 'pixelated';
        el.style.zIndex = '10'; // Above clouds
        el.style.transform = 'translate(-200px, 0)';
        
        this.layer.appendChild(el);

        const yPos = 50 + Math.random() * 100;

        this.activeEntity = {
            el: el,
            x: -200,
            y: yPos,
            width: 150,
            height: 150, // Approximate
            speed: (2 + Math.random() * 1.5) * 0.5, // 50% slower
            bubbles: [],
            startTime: Date.now()
        };

        // Schedule Dialogue
        setTimeout(() => {
            if (this.activeEntity) this.say("help me");
        }, 500);

        setTimeout(() => {
            if (this.activeEntity) this.say("throw a ball at me to get me down");
        }, 2000);
    }

    update(physicsBodies) {
        if (!this.activeEntity) return;

        const ent = this.activeEntity;
        
        // Move
        ent.x += ent.speed;
        ent.el.style.transform = `translate(${ent.x}px, ${ent.y}px)`;
        
        // Update Bubbles
        this.updateBubbles();

        // Check Bounds
        if (ent.x > window.innerWidth) {
            this.despawn();
            return;
        }

        // Check Collision with Physics Bodies
        // Simple circle/box check
        const cx = ent.x + ent.width / 2;
        const cy = ent.y + ent.height / 2;
        const radius = ent.width / 2;

        for (const body of Object.values(physicsBodies)) {
            // Check if body is roughly hitting the entity
            // We use the body's physics coordinates
            const dx = body.x - cx;
            const dy = body.y - cy;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Allow some leniency
            const hitDist = radius + 30; // 30 is approx radius of small balls

            if (dist < hitDist) {
                // Hit!
                this.triggerHit();
                break;
            }
        }
    }

    triggerHit() {
        if (!this.activeEntity) return;
        
        // Spawn real ball 11
        if (this.spawnCallback) {
            const ent = this.activeEntity;
            const centerX = ent.x + ent.width / 2;
            const centerY = ent.y + ent.height / 2;
            
            // Tier 11
            this.spawnCallback(11, centerX, centerY);
            
            // Mark as completed so it doesn't spawn again
            this.isCompleted = true;
        }

        this.despawn();
    }

    say(text) {
        if (!this.activeEntity) return;
        
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        bubble.innerText = text;
        bubble.style.zIndex = '11';
        this.layer.appendChild(bubble);

        this.activeEntity.bubbles.push({
            el: bubble,
            offsetX: 40,
            offsetY: -10
        });
        
        // Remove after 3s
        setTimeout(() => {
            bubble.remove();
            if (this.activeEntity) {
                this.activeEntity.bubbles = this.activeEntity.bubbles.filter(b => b.el !== bubble);
            }
        }, 3000);
    }

    updateBubbles() {
        if (!this.activeEntity) return;
        const ent = this.activeEntity;
        
        ent.bubbles.forEach(b => {
            b.el.style.left = (ent.x + b.offsetX) + 'px';
            b.el.style.top = (ent.y + b.offsetY) + 'px';
        });
    }

    despawn() {
        if (!this.activeEntity) return;
        
        this.activeEntity.el.remove();
        this.activeEntity.bubbles.forEach(b => b.el.remove());
        this.activeEntity = null;
    }
}

export const specialEvents = new SpecialEventManager();