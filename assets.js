import { CONFIG } from './config.js';

export class AssetManager {
    constructor() {
        this.cache = {}; // tier -> { idle: { img, r, w, h }, win: { img } }
        this.isLoaded = false;
    }

    async loadAll() {
        const promises = [];
        
        for (const [tierStr, paths] of Object.entries(CONFIG.ASSETS)) {
            const tier = parseInt(tierStr);
            this.cache[tier] = {};

            // Load Idle
            promises.push(new Promise((resolve) => {
                const img = new Image();
                img.src = paths.idle;
                img.onload = () => {
                    // Calculate physics size based on scale
                    let scale, width, height, radius;
                    const config = CONFIG.ASSETS[tier];

                    if (config.targetSize) {
                        // Fixed size logic (pixel art overrides)
                        scale = config.targetSize / img.width;
                        width = config.targetSize;
                        height = img.height * scale;
                        radius = (Math.max(width, height) / 2) * 0.95;
                        if (config.hitboxScale) {
                            radius *= config.hitboxScale;
                        }
                    } else {
                        // Standard scaling logic
                        scale = CONFIG.BASE_SCALE * Math.pow(CONFIG.SCALE_MULTIPLIER, tier - 1);
                        width = img.width * scale;
                        height = img.height * scale;
                        
                        // Hitbox logic: Based on the base size (528px) scaled up
                        let hitboxRadius = (CONFIG.HITBOX_BASE_SIZE * scale) / 2;
                        if (config.hitboxScale) {
                            hitboxRadius *= config.hitboxScale;
                        }
                        radius = hitboxRadius;
                    }

                    this.cache[tier].idle = {
                        img: img,
                        width: width,
                        height: height,
                        radius: radius
                    };
                    resolve();
                };
                img.onerror = () => {
                    console.error("Failed to load asset:", paths.idle);
                    resolve(); // Resolve to prevent hang
                };
            }));

            // Load Win (for effects)
            promises.push(new Promise((resolve) => {
                const img = new Image();
                img.src = paths.win;
                img.onload = () => {
                    this.cache[tier].win = { img: img };
                    resolve();
                };
                img.onerror = () => {
                    console.error("Failed to load asset:", paths.win);
                    resolve();
                };
            }));
        }

        await Promise.all(promises);
        this.isLoaded = true;
        console.log("Assets Loaded", this.cache);
    }

    getAsset(tier) {
        return this.cache[tier];
    }
}

export const assets = new AssetManager();