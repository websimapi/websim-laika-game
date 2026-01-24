export class BehaviorSystem {
    constructor() {
        this.physics = null;
        this.container = null;
        this.bubbles = [];
        this.timer = 0; // Timestamp for next allowed speech
        this.phrases = [
            "wassup", "WTH??", "YOLO", "LAG??", "dont smoke kids.", "follow @sarge for more!", "pls like...",
            "comment ur fav char", "DRAW ME PLS", "Who dis?",
            "Bruh.", "MY EYES!!!!", "boing",
            "pov: ur the best", "ima big ball", "this game is EASY",
            "jump-line", "get gud", "what r those", "tra la lero tra la la"
        ];
    }

    init(physics) {
        this.physics = physics;
        this.container = document.createElement('div');
        this.container.id = 'bubble-layer';
        document.body.appendChild(this.container);
        this.timer = Date.now() + 5000;
    }

    update() {
        if (!this.physics) return;
        const now = Date.now();

        // 1. Random Trigger (Check Strict Timer)
        if (now >= this.timer) {
            const bodies = this.physics.bodies.filter(b => 
                !(this.physics.dragState.active && this.physics.dragState.bodyId === b.id)
            );

            if (bodies.length > 0) {
                const b = bodies[Math.floor(Math.random() * bodies.length)];
                b.vy = -1.2;
                this.speak(b.id);
            }
        }

        // 2. Update Bubbles
        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            const bub = this.bubbles[i];
            
            if (now > bub.expires) {
                bub.el.remove();
                this.bubbles.splice(i, 1);
                continue;
            }

            const body = this.physics.bodies.find(b => b.id === bub.ballId);
            if (body) {
                const x = body.x + (body.radius * 0.7);
                const y = body.y - (body.radius * 0.7);
                bub.el.style.left = `${x}px`;
                bub.el.style.top = `${y}px`;
            } else {
                bub.el.remove();
                this.bubbles.splice(i, 1);
            }
        }
    }

    speak(ballId) {
        this.timer = Date.now() + 16000; // Hard reset to 16s from NOW
        const text = this.phrases[Math.floor(Math.random() * this.phrases.length)];
        const el = document.createElement('div');
        el.className = 'chat-bubble';
        el.innerText = text;
        this.container.appendChild(el);
        
        this.bubbles.push({
            el,
            ballId,
            expires: Date.now() + 5000 // Visible for 5s
        });
    }

    onDrag(ballId) {
        // Enforce strict timer even for drag events
        if (Date.now() >= this.timer && Math.random() < 0.25) {
            this.speak(ballId);
        }
    }
}

export const behavior = new BehaviorSystem();