export const SPECIAL_BALLS = [
    // Tier 11
    { 
        tier: 11, 
        cost: 100000, 
        name: 'jumpline', 
        color: '#FFFFFF', 
        idle: '/ball11-idle.png', 
        win: '/ball11-win.png', 
        targetSize: 145, 
        hitboxScale: 0.5,
        isSpecial: true,
        locked: true
    },
    // Tier 12 (From Item 2 + Zed)
    {
        tier: 12,
        cost: 999999,
        name: 'party',
        color: '#9370DB',
        idle: '/ball12-idle.png',
        win: '/ball12-win.png',
        targetSize: 200,
        hitboxScale: 0.5,
        isSpecial: true,
        locked: true
    },
    // Tier 13 (From Item 1 + Rang)
    {
        tier: 13,
        cost: 1000,
        name: 'orange',
        color: '#FFA500',
        idle: '/ball13-idle.gif',
        win: '/ball13-win.png',
        targetSize: 110,
        hitboxScale: 0.8,
        isSpecial: true,
        locked: true
    }
];

// Placeholders for 14-22
for(let i = 14; i <= 22; i++) {
    SPECIAL_BALLS.push({
        tier: i,
        cost: 999999, 
        name: '???',
        color: '#444',
        idle: '/ball11-idle.png', // Placeholder
        win: '/ball11-win.png',
        targetSize: 145,
        hitboxScale: 0.5,
        locked: true,
        isSpecial: true
    });
}

// Tier 23: The Giant Mango
SPECIAL_BALLS.push({
    tier: 23,
    cost: 1, // Not buyable usually, but for consistency
    name: 'GIANT MANGO',
    color: '#FF8C00',
    idle: '/ball23-idle.png',
    win: '/ball23-win.png',
    targetSize: 450, // GIANT GIANT
    hitboxScale: 0.9,
    isSpecial: true,
    locked: true
});