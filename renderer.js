import { assets } from './assets.js';
import { CONFIG } from './config.js';

export class GameRenderer {
    draw(ctx, bgCtx, state, width, height) {
        // 1. Draw Background (if bgCtx provided)
        if (bgCtx) {
            bgCtx.clearRect(0, 0, width, height);
            bgCtx.fillStyle = '#8B4513'; // SaddleBrown
            const floorHeight = 50;
            bgCtx.fillRect(0, height - floorHeight, width, floorHeight);
            
            // Grass
            bgCtx.fillStyle = '#4CAF50';
            bgCtx.fillRect(0, height - floorHeight, width, 10);
        }

        if (!ctx) return;
        ctx.clearRect(0, 0, width, height);

        // 2. Draw Balls
        if (state.balls) {
            Object.values(state.balls).forEach(b => {
                const asset = assets.getAsset(b.tier);
                if (asset) {
                    const useWin = b.isDragged; 
                    const sprite = useWin ? asset.win : asset.idle;
                    const img = sprite.img;
                    
                    // Use idle dimensions for consistency
                    const w = asset.idle.width;
                    const h = asset.idle.height;
                    
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate(b.angle);
                    ctx.drawImage(img, -w/2, -h/2, w, h);
                    ctx.restore();

                    // Income Indicator (Visual only, no logic)
                    // We check if credits changed recently in live game, 
                    // but for replay we might just show it if we stored the 'tick' event.
                    // For now, simpler: static rendering of what's there.
                    // To show income text in replay, we would need to record 'lastCreditTick' time relative to gameTime.
                    // We'll skip the text overlay for replay to keep it clean or add it later if needed.
                }
            });
        }

        // 3. Draw Effects
        if (state.effects) {
            const currentTime = state.time; // Current game time of the frame
            
            state.effects.forEach(eff => {
                // Calculate progress based on stored start time
                const elapsed = currentTime - eff.start;
                const p = elapsed / eff.duration;
                
                if (p >= 0 && p <= 1) {
                    const asset = assets.getAsset(eff.tier);
                    if (asset && asset.win) {
                        const img = asset.win.img;
                        const scale = 1 + Math.sin(p * Math.PI) * 0.5;
                        const alpha = 1 - p;
                        
                        const baseW = asset.idle.width;
                        const baseH = asset.idle.height;
                        const w = baseW * scale;
                        const h = baseH * scale;
                        
                        ctx.save();
                        ctx.globalAlpha = alpha;
                        ctx.drawImage(img, eff.x - w/2, eff.y - h/2 - (p * 50), w, h);
                        ctx.restore();
                    }
                }
            });
        }
    }
}

export const renderer = new GameRenderer();