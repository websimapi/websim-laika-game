import { CONFIG } from './config.js';
import { assets } from './assets.js';

export class PhysicsEngine {
    constructor(callbacks) {
        this.bodies = []; // Array of { id, x, y, vx, vy, radius, tier, angle, va }
        this.width = 100;
        this.height = 100;
        this.callbacks = callbacks || {};
        
        // Dragging
        this.dragState = {
            active: false,
            clientId: null,
            bodyId: null,
            targetX: 0,
            targetY: 0
        };
        this.dragHistory = [];
    }

    init(width, height) {
        this.width = width;
        this.height = height;
    }

    reset() {
        this.bodies = [];
        this.dragState.active = false;
    }

    // API Compatibility with app.js
    // We don't use 'bodyData' map anymore, but we can access properties directly on body objects
    // The main loop calls update(), getState(), spawnBall()

    spawnBall(tier, x, y, id) {
        const asset = assets.getAsset(tier);
        if (!asset) return;

        const radius = asset.idle.radius;
        const body = {
            id: id,
            tier: tier,
            x: x,
            y: y,
            vx: 0,
            vy: 0,
            angle: 0,
            va: 0, // Angular velocity
            radius: radius,
            mass: radius * radius, // Mass proportional to area
            restitution: CONFIG.BOUNCINESS
        };

        this.bodies.push(body);
        return body;
    }

    removeBodyByGameId(gameId) {
        const idx = this.bodies.findIndex(b => b.id === gameId);
        if (idx !== -1) {
            this.bodies.splice(idx, 1);
        }
    }

    // --- Physics Loop ---

    update() {
        if (this.dragState.active) {
            this.dragHistory.push({ x: this.dragState.targetX, y: this.dragState.targetY });
            if (this.dragHistory.length > 17) this.dragHistory.shift();
        } else {
            this.dragHistory = [];
        }

        const subSteps = 8; // Multiple steps for stability
        const dt = 1 / subSteps;
        
        for (let s = 0; s < subSteps; s++) {
            this.step(dt);
        }
    }

    step(dt) {
        // 1. Apply Forces & Movement
        this.bodies.forEach(b => {
            // Dragging overrides physics for the dragged body
            if (this.dragState.active && this.dragState.bodyId === b.id) {
                // Higher spring constant for better tracking and momentum
                const spring = 0.3; 
                b.vx = (this.dragState.targetX - b.x) * spring;
                b.vy = (this.dragState.targetY - b.y) * spring;
                // No gravity while dragging
            } else {
                b.vy += CONFIG.GRAVITY_Y * dt;
                b.vx *= CONFIG.FRICTION;
                b.vy *= CONFIG.FRICTION;
            }

            b.x += b.vx;
            b.y += b.vy;
            b.angle += b.vx / b.radius; // Simple rolling approximation
        });

        // 2. Constraints (Walls/Floor)
        this.bodies.forEach(b => {
            const r = b.radius;
            
            // Floor
            // Floor visual height is 50px from bottom in app.js
            const floorY = this.height - 50;
            if (b.y + r > floorY) {
                b.y = floorY - r;
                b.vy *= -0.32; // Bounce/Dampen (Ground bounciness reduced)
            }

            // Walls
            if (b.x - r < 0) {
                b.x = r;
                b.vx *= -0.35;
            }
            if (b.x + r > this.width) {
                b.x = this.width - r;
                b.vx *= -0.35;
            }
        });

        // 3. Collisions (Spatial Hash Optimization)
        this.solveCollisions();
    }

    solveCollisions() {
        // Grid size slightly larger than largest typical ball
        const cellSize = 150;
        const grid = {};

        // Place bodies in grid
        for (let i = 0; i < this.bodies.length; i++) {
            const b = this.bodies[i];
            const cx = (b.x / cellSize) | 0;
            const cy = (b.y / cellSize) | 0;
            const key = cx + ',' + cy;
            
            if (!grid[key]) grid[key] = [];
            grid[key].push(b);
        }

        // Iterate bodies and check neighbors
        for (let i = 0; i < this.bodies.length; i++) {
            const b1 = this.bodies[i];
            const cx = (b1.x / cellSize) | 0;
            const cy = (b1.y / cellSize) | 0;

            // Check 3x3 neighbors
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    const key = (cx + dx) + ',' + (cy + dy);
                    const cell = grid[key];
                    if (!cell) continue;

                    for (let j = 0; j < cell.length; j++) {
                        const b2 = cell[j];
                        // Simple unique check: ID string comparison
                        if (b1.id < b2.id) {
                            this.resolveCollision(b1, b2);
                        }
                    }
                }
            }
        }
    }

    resolveCollision(b1, b2) {
        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const distSq = dx*dx + dy*dy;
        const radSum = b1.radius + b2.radius;

        if (distSq < radSum * radSum && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            
            // Check Merge & Recipes
            let newTier = null;
            
            // 1. Recipe Check
            if (b1.tier !== b2.tier) {
                const k = b1.tier < b2.tier ? `${b1.tier},${b2.tier}` : `${b2.tier},${b1.tier}`;
                if (CONFIG.RECIPES[k]) {
                    newTier = CONFIG.RECIPES[k];
                }
            } 
            // 2. Standard Merge
            // Balls 1-10 merge up to 10. 
            // 10 + 10 triggers the ending.
            else if (b1.tier === b2.tier && b1.tier <= 10) {
                newTier = b1.tier + 1;
            }

            if (newTier) { 
                if (this.callbacks.onMerge) {
                    this.callbacks.onMerge({
                        id1: b1.id,
                        id2: b2.id,
                        tier: b1.tier, // Used for effect (might want to use newTier or mix)
                        newTier: newTier,
                        x: (b1.x + b2.x) / 2,
                        y: (b1.y + b2.y) / 2
                    });
                }
                return; // Stop physics for these two
            }

            // Resolve Overlap (Position Correction)
            const overlap = radSum - dist;
            const nx = dx / dist;
            const ny = dy / dist;
            
            // Move apart proportional to inverse mass (approximated by radius/mass)
            // Heavier things move less
            const totalMass = b1.mass + b2.mass;
            const m1Ratio = b2.mass / totalMass;
            const m2Ratio = b1.mass / totalMass;

            b1.x -= nx * overlap * m1Ratio;
            b1.y -= ny * overlap * m1Ratio;
            b2.x += nx * overlap * m2Ratio;
            b2.y += ny * overlap * m2Ratio;

            // Resolve Velocity (Elastic)
            // Relative velocity
            const rvx = b2.vx - b1.vx;
            const rvy = b2.vy - b1.vy;
            
            // Vel along normal
            const velAlongNormal = rvx * nx + rvy * ny;

            // Do not resolve if velocities are separating
            if (velAlongNormal > 0) return;

            const restitution = Math.min(b1.restitution, b2.restitution);
            const j = -(1 + restitution) * velAlongNormal;
            const impulse = j / (1/b1.mass + 1/b2.mass);
            
            // Apply impulse
            const ix = impulse * nx;
            const iy = impulse * ny;

            b1.vx -= ix / b1.mass;
            b1.vy -= iy / b1.mass;
            b2.vx += ix / b2.mass;
            b2.vy += iy / b2.mass;
        }
    }

    // --- State & Interaction ---

    getState() {
        const state = {};
        this.bodies.forEach(b => {
            state[b.id] = {
                x: b.x,
                y: b.y,
                angle: b.angle,
                tier: b.tier,
                id: b.id,
                isDragged: (this.dragState.active && this.dragState.bodyId === b.id)
            };
        });
        return state;
    }

    startDrag(clientId, gameId, x, y) {
        // If it's a new drag or overriding
        const body = this.bodies.find(b => b.id === gameId);
        if (body) {
            this.dragState = {
                active: true,
                clientId: clientId,
                bodyId: gameId,
                targetX: x,
                targetY: y
            };
            this.dragHistory = [];
            // Wake up body if needed (reset velocity slightly to smooth pickup)
            body.vx *= 0.1;
            body.vy *= 0.1;
        }
    }

    updateDrag(clientId, x, y) {
        if (this.dragState.active && this.dragState.clientId === clientId) {
            this.dragState.targetX = x;
            this.dragState.targetY = y;
        }
    }

    endDrag(clientId) {
        if (this.dragState.active && this.dragState.clientId === clientId) {
            const body = this.bodies.find(b => b.id === this.dragState.bodyId);
            
            // Throw prediction: Average velocity of recent history
            if (body && this.dragHistory.length >= 2) {
                let totalVx = 0;
                let totalVy = 0;
                
                for (let i = 0; i < this.dragHistory.length - 1; i++) {
                    totalVx += this.dragHistory[i+1].x - this.dragHistory[i].x;
                    totalVy += this.dragHistory[i+1].y - this.dragHistory[i].y;
                }
                
                const count = this.dragHistory.length - 1;
                if (count > 0) {
                    body.vx = totalVx / count;
                    body.vy = totalVy / count;
                }
            }

            this.dragState.active = false;
            this.dragState.bodyId = null;
            this.dragHistory = [];
        }
    }
}