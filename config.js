import { CORE_BALLS } from './core_balls.js';
import { SPECIAL_BALLS } from './special_balls.js';
import { ITEMS } from './items.js';

// Aggregate for backward compatibility with systems consuming ASSETS
const ALL_BALLS = [...CORE_BALLS, ...SPECIAL_BALLS, ...ITEMS];

const ASSETS_MAP = {};
const SHOP_LIST = [];

ALL_BALLS.forEach(b => {
    // Config object for ASSETS
    ASSETS_MAP[b.tier] = {
        idle: b.idle,
        win: b.win,
        hitboxScale: b.hitboxScale,
        targetSize: b.targetSize
    };

    // Shop Item object
    SHOP_LIST.push({
        tier: b.tier,
        cost: b.cost,
        name: b.name,
        color: b.color,
        locked: b.locked
    });
});

// Recipe Logic: keys are "minTier,maxTier"
const RECIPES = {
    '6,101': 13, // Rang + Box1 -> Orange
    '3,102': 12, // Zed + Box2 -> Party
    '4,101': 23  // Reenie + Sapling -> Giant Mango
};

export const CONFIG = {
    // Scaled to 1.33333x of original 0.1 base
    BASE_SCALE: 0.13333, 
    SCALE_MULTIPLIER: 1.1,
    
    // Physics
    GRAVITY_Y: 0.32, // 20% less
    WALL_THICKNESS: 100,
    BOUNCINESS: 0.35, // Reduced by 30%
    FRICTION: 0.997, // Decreased friction (less drag)
    HITBOX_BASE_SIZE: 528, // The standard hitbox size for calculations
    
    // Gameplay
    ANIMATION_DURATION: 1900, // Longer animation
    
    // Data Sources
    CORE_BALLS,
    SPECIAL_BALLS,
    ITEMS,
    SHOP_ITEMS: SHOP_LIST,
    ASSETS: ASSETS_MAP,
    RECIPES
};