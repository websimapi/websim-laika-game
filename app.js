import { CONFIG } from './config.js';
import { assets } from './assets.js';
import { PhysicsEngine } from './physics.js';
import { initClouds } from './clouds.js';
import { behavior } from './behavior.js';
import { specialEvents } from './special_events.js';
import { renderer } from './renderer.js';
import { replaySystem } from './replay_system.js';

// --- Global State ---
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const bgCanvas = document.getElementById('bg-canvas');
const bgCtx = bgCanvas.getContext('2d');

let credits = 0;
let displayCredits = 0;
let maxUnlockedTier = 1;
let unlockedSpecialTiers = new Set();
let gameStarted = false;

// Game Objects
let balls = {}; // Client-side mirror of state: { id: {x, y, angle, tier} }
let effects = []; // Visual effects (merges)
let gameTime = 0; // Monotonic game time for replay/sync

// Physics (Only active if Host)
let physics = null; 

// Interaction
let currentDrag = null; // { gameId, dragging: bool }
let lastCreditTick = 0; // Timestamp of the last income burst

// --- Initialization ---

async function init() {
    resize();
    window.addEventListener('resize', resize);
    
    window.addEventListener('game-start', () => {
        gameStarted = true;
        canvas.style.pointerEvents = 'auto';
        document.getElementById('ui-layer').style.display = 'flex';
    });

    window.addEventListener('add-credits', (e) => {
        credits += e.detail;
        updateShopButtonStates();
    });

    await assets.loadAll();
    window.dispatchEvent(new Event('game-loaded'));
    setupUI();
    setupInput();
    initClouds();
    
    // Init Special Events
    // We pass a callback to spawn a ball and a getter for max tier
    specialEvents.init(document.body, (tier, x, y) => {
        updateUnlockedTier(tier);
        const id = Math.random().toString(36).substr(2, 9);
        physics.spawnBall(tier, x, y, id);
    }, () => maxUnlockedTier);

    // Init Physics Engine (Singleplayer)
    physics = new PhysicsEngine({
        onMerge: handleMerge
    });
    physics.init(canvas.width, canvas.height);
    
    behavior.init(physics);
    replaySystem.start();

    // Replay UI
    const replayBtn = document.getElementById('replay-btn');
    const closeReplayBtn = document.getElementById('close-replay');
    const replayOverlay = document.getElementById('replay-overlay');

    replayBtn.onclick = () => {
        if (!gameStarted) return;
        gameStarted = false;
        replayOverlay.style.display = 'flex';
        
        // Pass data to React
        const event = new CustomEvent('mount-replay', { detail: replaySystem.getData() });
        window.dispatchEvent(event);
    };

    closeReplayBtn.onclick = () => {
        replayOverlay.style.display = 'none';
        window.dispatchEvent(new Event('unmount-replay'));
        gameStarted = true;
    };

    // Start Loops
    requestAnimationFrame(renderLoop);
    setInterval(logicLoop, 1000/60);
    setInterval(creditLoop, 1000);
    setInterval(treyLoop, 1000);
}

function treyLoop() {
    if (!gameStarted) return;
    // 9% chance for Mango (Tier 23) to be EATEN BY TREY
    if (Math.random() < 0.09) {
        const mangoId = Object.keys(balls).find(id => balls[id].tier === 23);
        if (mangoId && physics) {
            const mango = balls[mangoId];
            physics.removeBodyByGameId(mangoId);
            
            // Show message
            const bubble = document.createElement('div');
            bubble.className = 'chat-bubble';
            bubble.innerText = "EATEN BY TREY";
            bubble.style.left = mango.x + 'px';
            bubble.style.top = (mango.y - 50) + 'px';
            bubble.style.zIndex = '10000';
            document.body.appendChild(bubble);
            setTimeout(() => {
                bubble.style.transition = 'opacity 1s, transform 1s';
                bubble.style.opacity = '0';
                bubble.style.transform = 'translateY(-30px)';
                setTimeout(() => bubble.remove(), 1000);
            }, 1000);
        }
    }
}

let bombPromptTriggered = false;
function checkBombPrompt() {
    if (bombPromptTriggered) return;
    const bombCount = Object.values(balls).filter(b => b.tier === 10).length;
    const bombItem = CONFIG.CORE_BALLS.find(b => b.tier === 10);
    if (bombCount === 1 && credits >= bombItem.cost) {
        bombPromptTriggered = true;
        window.dispatchEvent(new Event('suggest-bomb-merge'));
    }
}

// --- Logic ---



function logicLoop() {
    if (!gameStarted) return;
    if (physics) {
        physics.update();
        balls = physics.getState();
        specialEvents.update(balls);
        
        gameTime += 16.666; // Advance game time
        
        // Record Frame
        replaySystem.record(balls, effects, gameTime, canvas.width, canvas.height);
    }
}

function handleMerge(data) {
    // 1. Remove old balls
    physics.removeBodyByGameId(data.id1);
    physics.removeBodyByGameId(data.id2);
    
    // 2. Handle Ending (10+10 merge)
    if (data.tier === 10) {
        gameStarted = false; // Pause logic
        window.dispatchEvent(new Event('game-ending'));
        return;
    }

    // 3. Spawn new ball
    const newId = Math.random().toString(36).substr(2, 9);
    physics.spawnBall(data.newTier, data.x, data.y, newId);
    
    // 4. Effect & Unlock
    spawnEffect(data.x, data.y, data.tier);
    updateUnlockedTier(data.newTier);

    window.dispatchEvent(new CustomEvent('ball-merged', { detail: { fromTier: data.tier, toTier: data.newTier } }));
}

function updateUnlockedTier(tier) {
    let updated = false;
    
    // Core unlocking logic
    if (tier <= 10 && tier > maxUnlockedTier) {
        maxUnlockedTier = tier;
        updated = true;
    } 
    // Special unlocking logic
    else if (tier > 10 && !unlockedSpecialTiers.has(tier)) {
        unlockedSpecialTiers.add(tier);
        updated = true;
    }

    if (updated) {
        setupUI();
        checkGoodEnding();
    }
}

function checkGoodEnding() {
    // Check for Good Ending: Unlocked all 13 balls (1-10 and special 11, 12, 13)
    const specialsUnlocked = [11, 12, 13].every(t => unlockedSpecialTiers.has(t));
    if (maxUnlockedTier === 10 && specialsUnlocked && gameStarted) {
        gameStarted = false;
        window.dispatchEvent(new Event('game-good-ending'));
    }
}

// --- Interaction ---

function setupInput() {
    // Debug toggle handled in debug.js now

    const start = (x, y) => {
        // Find ball under mouse
        // Since balls is just state, we iterate
        // Reverse iterate to find top-most (roughly)
        const allBalls = Object.values(balls);
        for (let i = allBalls.length - 1; i >= 0; i--) {
            const b = allBalls[i];
            const asset = assets.getAsset(b.tier);
            // Use hit radius for selection
            const r = asset ? asset.idle.radius : 20;
            
            // Simple circular hit test
            if (Math.hypot(b.x - x, b.y - y) < r) {
                currentDrag = { gameId: b.id };
                physics.startDrag('local', b.id, x, y);
                behavior.onDrag(b.id);
                return; // Only pick up one
            }
        }
    };

    const move = (x, y) => {
        if (currentDrag) {
            physics.updateDrag('local', x, y);
        }
    };

    const end = () => {
        if (currentDrag) {
            physics.endDrag('local');
            currentDrag = null;
        }
    };

    canvas.addEventListener('mousedown', e => start(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', end);
    
    canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        start(e.touches[0].clientX, e.touches[0].clientY);
    }, {passive: false});
    window.addEventListener('touchmove', e => {
        e.preventDefault(); // Prevent scrolling on mobile while dragging
        move(e.touches[0].clientX, e.touches[0].clientY);
    }, {passive: false});
    window.addEventListener('touchend', end);
}

// --- UI ---

function setupUI() {
    const coreContainer = document.getElementById('shop-core');
    const specialGrid = document.getElementById('special-grid');
    const sidebar = document.getElementById('shop-sidebar');
    const toggleBtn = document.getElementById('shop-toggle');
    const itemsSidebar = document.getElementById('items-sidebar');
    const itemsToggle = document.getElementById('items-toggle');
    const itemsContainer = document.getElementById('items-container');

    // Shop Toggle Logic
    toggleBtn.onclick = () => {
        sidebar.classList.toggle('expanded');
        toggleBtn.innerText = sidebar.classList.contains('expanded') ? '➤' : '◀'; // Arrow direction
        toggleBtn.style.transform = sidebar.classList.contains('expanded') ? 'rotate(180deg)' : 'rotate(0deg)';
    };

    // Items Toggle Logic
    itemsToggle.onclick = () => {
        itemsSidebar.classList.toggle('expanded');
        itemsToggle.innerText = itemsSidebar.classList.contains('expanded') ? '◀' : '➤';
        itemsToggle.style.transform = itemsSidebar.classList.contains('expanded') ? 'rotate(180deg)' : 'rotate(0deg)';
    };

    // Render Core Balls (Vertical List)
    coreContainer.innerHTML = '';
    CONFIG.CORE_BALLS.forEach(item => {
        if (item.tier > maxUnlockedTier) return; // Only show unlocked

        const btn = createShopButton(item);
        coreContainer.appendChild(btn);
    });

    // Render Special Balls (Grid)
    specialGrid.innerHTML = '';
    CONFIG.SPECIAL_BALLS.forEach(item => {
        const btn = createShopButton(item);
        
        // Special logic for locked items
        const isLocked = item.locked && !unlockedSpecialTiers.has(item.tier);

        if (isLocked) {
            btn.classList.add('disabled');
            btn.style.opacity = '0.5';
            btn.onclick = null;
        }
        specialGrid.appendChild(btn);
    });

    // Render Items (Left Sidebar)
    itemsContainer.innerHTML = '';
    if (maxUnlockedTier >= 3) {
        CONFIG.ITEMS.forEach(item => {
            const btn = createShopButton(item);
            itemsContainer.appendChild(btn);
        });
    }
}

function createShopButton(item) {
    const btn = document.createElement('div');
    btn.className = 'shop-btn';
    btn.dataset.cost = item.cost;
    btn.dataset.tier = item.tier;

    const asset = assets.getAsset(item.tier);
    // Use asset paths from CONFIG directly as fallback or primary
    // Note: special balls config object structure matches core balls in our new setup
    const idleSrc = item.idle;
    const winSrc = item.win;

    const zoomClass = [2, 5, 8].includes(item.tier) ? 'shop-img-zoomed' : '';

    btn.innerHTML = `
        <div class="img-container">
            <img src="${idleSrc}" class="img-idle ${zoomClass}">
            <img src="${winSrc}" class="img-win ${zoomClass}">
        </div>
        <div class="shop-name" style="color: ${item.color}">${item.name}</div>
        <div class="shop-cost">${item.cost}c</div>
    `;
    btn.onclick = () => buyBall(item.tier, item.cost);
    
    // Check funds immediately
    if (credits < item.cost) btn.classList.add('disabled');

    return btn;
}

function creditLoop() {
    if (!gameStarted) return;
    
    lastCreditTick = Date.now();
    // Base credits
    credits += 10;
    
    // Extra credits per ball based on tier
    const allBalls = Object.values(balls);
    allBalls.forEach(b => {
        if (b.tier === 23) {
            credits -= 1; // Mango penalty
        } else if (b.tier <= 22) {
            credits += b.tier;
        }
    });

    updateShopButtonStates();
}

function updateShopButtonStates() {
    const btns = document.querySelectorAll('.shop-btn');
    btns.forEach((btn) => {
        const cost = parseInt(btn.dataset.cost);
        if (!isNaN(cost)) {
            if (credits < cost) {
                btn.classList.add('disabled');
            } else {
                btn.classList.remove('disabled');
            }
        }
    });
    checkBombPrompt();
}

function buyBall(tier, cost) {
    // Prevent buying items before tier 3 (Zed)
    if (tier > 100 && maxUnlockedTier < 3) return;

    if (credits >= cost) {
        credits -= cost;
        
        // Spawn at random X at top
        const pad = 100;
        const x = pad + Math.random() * (canvas.width - pad*2);
        
        physics.spawnBall(tier, x, 100, Math.random().toString(36).substr(2, 9));

        window.dispatchEvent(new CustomEvent('ball-bought', { detail: { tier } }));

        // Force UI update immediately to prevent "lag" feeling
        updateShopButtonStates();
    }
}

// --- Render ---

function spawnEffect(x, y, tier) {
    effects.push({
        x, y, tier,
        start: gameTime, // Use gameTime instead of Date.now()
        duration: CONFIG.ANIMATION_DURATION
    });
}

function renderLoop() {
    behavior.update();
    
    // Update Credits UI with sine wave and smooth counter
    const creditEl = document.getElementById('credits-count');
    const creditCont = document.getElementById('credits-container');
    if (creditEl && creditCont) {
        displayCredits += (credits - displayCredits) * 0.15;
        creditEl.innerText = Math.round(displayCredits);
        
        const time = Date.now() * 0.003;
        const yOff = Math.sin(time) * 8;
        const scale = 1 + Math.cos(time * 0.7) * 0.05;
        creditCont.style.transform = `translateX(-50%) translateY(${yOff}px) scale(${scale})`;
    }

    // Clean up expired effects
    // We check against gameTime now
    for (let i = effects.length - 1; i >= 0; i--) {
        const eff = effects[i];
        if (gameTime - eff.start >= eff.duration) {
            effects.splice(i, 1);
        }
    }

    if (assets.isLoaded) {
        // Construct a temporary state object for the renderer
        // We use the current gameTime
        const currentState = {
            balls: balls,
            effects: effects,
            time: gameTime
        };
        
        renderer.draw(ctx, bgCtx, currentState, canvas.width, canvas.height);

        // Draw Income Indicators (UI overlay, kept in app.js as it's specific logic)
        // This is not in the shared renderer because it's transient UI
        Object.values(balls).forEach(b => {
             const showIncome = (Date.now() - lastCreditTick) < 600; 
             const asset = assets.getAsset(b.tier);
             if (asset && (b.tier <= 23) && showIncome) {
                 const height = asset.idle.height;
                 ctx.save();
                 ctx.font = '24px VT323';
                 ctx.fillStyle = b.tier === 23 ? '#FF4500' : '#FFD700';
                 ctx.textAlign = 'center';
                 ctx.shadowColor = 'black';
                 ctx.shadowBlur = 4;
                 
                 let val = 0;
                 if (b.tier === 23) val = -1;
                 else if (b.tier <= 22) val = b.tier;

                 if (val !== 0) {
                     ctx.fillText(`${val > 0 ? '+' : ''}${val} a sec`, b.x, b.y - (height / 2) - 10);
                 }
                 ctx.restore();
             }
        });
    }

    requestAnimationFrame(renderLoop);
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    
    ctx.imageSmoothingEnabled = false; // Keep it pixely
    bgCtx.imageSmoothingEnabled = false;

    if (physics) physics.init(canvas.width, canvas.height);
}

init();