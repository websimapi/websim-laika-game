const introOverlay = document.getElementById('intro-overlay');
const introText = document.getElementById('intro-text');
const tutorialContainer = document.getElementById('tutorial-container');
const tutorialBubble = document.getElementById('tutorial-bubble');

const story = [
    "Long ago, a king ruled over his kingdom as a tyrant.",
    "No one was powerful enough to stop him...",
    "until...",
    "The king suddenly died from unusual circumstances...",
    "With no one to rule his kingdom, it fell into chaos.",
    "This is the story of YOU, player, and how you brought control back to the kingdom.",
    "It is up to YOU to bring order back to this civilization."
];

let isTypewriting = false;
let skipTypewriting = false;

async function typewriter(text, element) {
    isTypewriting = true;
    skipTypewriting = false;
    element.textContent = "";
    for (let i = 0; i < text.length; i++) {
        if (skipTypewriting) {
            element.textContent = text;
            break;
        }
        element.textContent += text[i];
        await new Promise(r => setTimeout(r, 80));
    }
    isTypewriting = false;
    skipTypewriting = false;
    const prompt = document.createElement('div');
    prompt.style.fontSize = '18px';
    prompt.style.marginTop = '20px';
    prompt.style.opacity = '0.7';
    prompt.textContent = "(Click to continue)";
    element.appendChild(prompt);
}

const endingOverlay = document.getElementById('ending-overlay');
const endingSprite = document.getElementById('ending-sprite');
const endingText = document.getElementById('ending-text');

async function startIntro() {
    introOverlay.style.display = 'flex';
    setTimeout(() => introOverlay.style.opacity = '1', 50);

    let currentLine = 0;
    
    const nextLine = async () => {
        if (isTypewriting) {
            skipTypewriting = true;
            return;
        }
        if (currentLine < story.length) {
            await typewriter(story[currentLine], introText);
            currentLine++;
        } else {
            introOverlay.style.opacity = '0';
            introOverlay.removeEventListener('click', nextLine);
            setTimeout(() => {
                introOverlay.style.display = 'none';
                
                // Play music after intro
                const music = document.getElementById('bg-music');
                if (music) {
                    music.volume = 0.4;
                    music.play().catch(e => console.log("Music play blocked:", e));
                }

                window.dispatchEvent(new Event('game-start'));
                startTutorial();
            }, 1000);
        }
    };

    introOverlay.addEventListener('click', nextLine);
    nextLine(); // Start first line
}

// Tutorial State Machine
let tutorialStep = 0;
let tutorialTimeout = null;

const tutorialMessages = [
    "Hi there! I'm here to help you restore the kingdom. I remember the old days well!",
    "It's quite simple really! If we work together, we can bring back the glory of the crown.",
    "We just need to find the right combinations to bring back a King. A kind, noble King.",
    "First, why not buy one of me? I'd love to help out from down on the ground!",
    "Wonderful! See? Merging creates something even better. It's the path to progress.",
    "There are 13 unique friends to find. Each one is special in its own way!",
    "Some secrets are hidden in recipes. I'll help you remember them when the time is right.",
    "Don't forget those items! They hold so much potential for our little kingdom.",
    "I'll stay close by. Let's find our King and make everything perfect for everyone!"
];

async function updateTutorialBubble() {
    const text = tutorialMessages[tutorialStep];
    if (!text) return;
    tutorialBubble.textContent = "";
    // No async typewriter here to prevent overlap issues
    tutorialBubble.textContent = text;
}

function clearTutorialTimer() {
    if (tutorialTimeout) {
        clearTimeout(tutorialTimeout);
        tutorialTimeout = null;
    }
}

async function startTutorial() {
    tutorialContainer.style.display = 'flex';
    tutorialContainer.style.opacity = '1';
    tutorialStep = 0;
    updateTutorialBubble();

    // Fluff sequence with longer gaps
    clearTutorialTimer();
    tutorialTimeout = setTimeout(() => {
        if (tutorialStep === 0) { tutorialStep = 1; updateTutorialBubble(); }
        tutorialTimeout = setTimeout(() => {
            if (tutorialStep === 1) { tutorialStep = 2; updateTutorialBubble(); }
            tutorialTimeout = setTimeout(() => {
                if (tutorialStep === 2) { tutorialStep = 3; updateTutorialBubble(); }
            }, 6000);
        }, 6000);
    }, 6000);

    window.addEventListener('suggest-bomb-merge', () => {
        clearTutorialTimer();
        tutorialContainer.style.display = 'flex';
        tutorialContainer.style.opacity = '1';
        tutorialBubble.textContent = "DO IT! Buy another bomb! Trust me... it's the only way to... 'fix' the kingdom. Mwahahaha— I mean, yay!";
    });

    window.addEventListener('ball-bought', (e) => {
        if (tutorialStep <= 3 && e.detail.tier === 1) {
            clearTutorialTimer();
            tutorialStep = 4;
            updateTutorialBubble();
        }
    });

    window.addEventListener('ball-merged', (e) => {
        if (tutorialStep === 4 && e.detail.fromTier === 1) {
            clearTutorialTimer();
            tutorialStep = 5;
            updateTutorialBubble();
            
            const advance = () => {
                tutorialStep++;
                updateTutorialBubble();
                if (tutorialStep < 8) {
                    tutorialTimeout = setTimeout(advance, 5000);
                } else {
                    tutorialTimeout = setTimeout(() => {
                        tutorialContainer.style.opacity = '0';
                        tutorialContainer.style.transition = 'opacity 2s ease';
                        setTimeout(() => {
                            tutorialContainer.style.display = 'none';
                        }, 2000);
                    }, 6000);
                }
            };
            tutorialTimeout = setTimeout(advance, 5000);
        }
    });
}

async function startEnding() {
    // Stop music
    const music = document.getElementById('bg-music');
    if (music) {
        music.pause();
        music.currentTime = 0;
    }

    endingOverlay.style.display = 'flex';
    endingOverlay.style.opacity = '1';
    
    const flash = document.getElementById('ending-flash');

    let step = 0;
    const endStory = [
        { text: "So... the core is complete.", sprite: "/ball1-idle.png" },
        { text: "A vessel for absolute power.", sprite: "/ball1-idle.png" },
        { text: "Did you really think I wanted to restore the 'King'?", sprite: "/ball1-idle.png", shake: true },
        { text: "I am the only King this world will ever need.", sprite: "/ball1-idle.png", red: true },
        { text: "And you... you're just another fragment of history to be erased.", sprite: "/ball1-idle.png", glitch: true },
        { text: "WITNESS TRUE PERFECTION.", sprite: "/ball6-idle.png", transform: true },
        { text: "DIE.", sprite: "/ball6-win.png", boss: true }
    ];

    const nextStep = async () => {
        if (isTypewriting) {
            skipTypewriting = true;
            return;
        }

        if (step < endStory.length) {
            const current = endStory[step];
            
            if (current.transform) {
                flash.style.opacity = '1';
                setTimeout(() => flash.style.opacity = '0', 300);
            }

            endingSprite.src = current.sprite;
            
            if (current.shake) {
                endingOverlay.style.animation = 'screenGlitch 0.2s 3';
            }

            if (current.red) {
                endingOverlay.style.boxShadow = 'inset 0 0 200px rgba(255,0,0,0.8)';
            }

            if (current.glitch) {
                document.body.classList.add('glitch-effect');
                endingOverlay.classList.add('glitch-effect');
            }

            await typewriter(current.text, endingText);
            
            if (current.boss) {
                endingOverlay.removeEventListener('click', nextStep);
                setTimeout(() => {
                    endingOverlay.style.opacity = '0';
                    setTimeout(() => {
                        endingOverlay.style.display = 'none';
                        import('./bossfight.js').then(m => m.startBossFight());
                    }, 1000);
                }, 1500);
            }
            step++;
        }
    };

    endingOverlay.addEventListener('click', nextStep);
    nextStep();
}

async function startGoodEnding() {
    const music = document.getElementById('bg-music');
    if (music) {
        music.pause();
        music.currentTime = 0;
    }

    const endingOverlay = document.getElementById('ending-overlay');
    const endingSprite = document.getElementById('ending-sprite');
    const extraSprite = document.getElementById('ending-extra-sprite');
    const endingText = document.getElementById('ending-text');
    const flash = document.getElementById('ending-flash');
    
    endingOverlay.style.display = 'flex';
    endingOverlay.style.opacity = '1';
    endingOverlay.style.background = 'radial-gradient(circle, #222 0%, #000 100%)';
    
    endingSprite.src = "/ball1-idle.png";
    endingSprite.style.display = 'block';
    endingSprite.style.opacity = '1';
    endingSprite.style.transform = 'scale(1.5)';
    
    extraSprite.src = "/ball10-idle.png";
    extraSprite.style.display = 'block';
    extraSprite.style.left = '-300px';
    extraSprite.style.top = '50%';
    extraSprite.style.transform = 'translateY(-50%) scale(1.2)';
    extraSprite.style.filter = 'drop-shadow(0 0 10px red)';

    await typewriter("Wait... what is that?", endingText);
    await new Promise(r => setTimeout(r, 500));

    // Dramatic roll
    extraSprite.style.transition = 'left 1.5s cubic-bezier(0.6, -0.28, 0.735, 0.045)';
    extraSprite.style.left = 'calc(50% - 60px)';
    
    await new Promise(r => setTimeout(r, 1200));
    
    // SLOW MO IMPACT FEEL
    endingOverlay.style.transition = 'transform 0.1s';
    const shake = () => {
        endingOverlay.style.transform = `translate(${(Math.random()-0.5)*20}px, ${(Math.random()-0.5)*20}px)`;
    };
    const shakeInt = setInterval(shake, 50);

    await new Promise(r => setTimeout(r, 300));
    clearInterval(shakeInt);
    endingOverlay.style.transform = 'translate(0,0)';

    // EXPLOSION
    flash.style.opacity = '1';
    flash.style.background = 'white';
    
    setTimeout(() => {
        flash.style.transition = 'opacity 2s';
        flash.style.opacity = '0';
        endingSprite.style.display = 'none';
        extraSprite.style.display = 'none';
        endingOverlay.style.background = 'black';
    }, 100);

    await new Promise(r => setTimeout(r, 500));
    await typewriter("THE TYRANT HAS BEEN PURGED.", endingText);
    await new Promise(r => setTimeout(r, 1000));
    
    await typewriter("THE KINGDOM IS FINALLY FREE.", endingText);
    
    const finalMsg = document.createElement('div');
    finalMsg.style.fontSize = '64px';
    finalMsg.style.marginTop = '40px';
    finalMsg.style.color = '#00ff00';
    finalMsg.style.textShadow = '0 0 20px #00ff00';
    finalMsg.textContent = "TRUE ENDING";
    endingText.appendChild(finalMsg);
    
    const sub = document.createElement('div');
    sub.style.fontSize = '24px';
    sub.style.marginTop = '20px';
    sub.style.cursor = 'pointer';
    sub.textContent = "(Click to reload)";
    sub.onclick = () => location.reload();
    endingText.appendChild(sub);
}

async function startBossDefeatCinematic() {
    const endingOverlay = document.getElementById('ending-overlay');
    const endingSprite = document.getElementById('ending-sprite');
    const extraSprite = document.getElementById('ending-extra-sprite');
    const endingText = document.getElementById('ending-text');
    
    endingOverlay.style.display = 'flex';
    endingOverlay.style.opacity = '1';
    endingOverlay.style.background = 'black';
    document.body.classList.remove('glitch-effect');
    endingOverlay.classList.remove('glitch-effect');
    endingOverlay.style.boxShadow = 'none';

    endingSprite.src = "/ball8-idle.png";
    endingSprite.style.display = 'block';
    endingSprite.style.opacity = '0';
    endingSprite.style.transform = 'scale(0.5)';
    
    await new Promise(r => setTimeout(r, 1000));
    
    endingSprite.style.transition = 'all 2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    endingSprite.style.opacity = '1';
    endingSprite.style.transform = 'scale(1.5)';
    
    await typewriter("The shadow has lifted.", endingText);
    await new Promise(r => setTimeout(r, 1500));
    
    await typewriter("The tyrant's loop is broken.", endingText);
    await new Promise(r => setTimeout(r, 1500));

    // Show the "Kingdom" returning - using multiple sprites
    const ballsToSpawn = ["/ball1-idle.png", "/ball2-idle.png", "/ball3-idle.png", "/ball4-idle (1).png"];
    ballsToSpawn.forEach((src, i) => {
        const s = document.createElement('img');
        s.src = src;
        s.style.position = 'absolute';
        s.style.width = '64px';
        s.style.bottom = '-100px';
        s.style.left = (20 + i * 20) + '%';
        s.style.imageRendering = 'pixelated';
        s.style.transition = 'bottom 2s ease-out ' + (i * 0.5) + 's';
        endingOverlay.appendChild(s);
        setTimeout(() => s.style.bottom = '100px', 100);
    });

    await typewriter("A new era begins for the kingdom. One of peace, and true balance.", endingText);
    await new Promise(r => setTimeout(r, 2000));

    const finalTitle = document.createElement('div');
    finalTitle.style.fontSize = '72px';
    finalTitle.style.color = '#fff';
    finalTitle.style.marginTop = '20px';
    finalTitle.style.textShadow = '0 0 20px rgba(255,255,255,0.5)';
    finalTitle.style.opacity = '0';
    finalTitle.style.transition = 'opacity 3s';
    finalTitle.innerText = "FREEDOM ENDING";
    endingText.appendChild(finalTitle);
    
    setTimeout(() => finalTitle.style.opacity = '1', 100);

    const restartBtn = document.createElement('div');
    restartBtn.style.fontSize = '24px';
    restartBtn.style.marginTop = '30px';
    restartBtn.style.cursor = 'pointer';
    restartBtn.style.color = '#ffd700';
    restartBtn.innerText = "RETURN TO MENU";
    restartBtn.onclick = () => location.reload();
    endingText.appendChild(restartBtn);
}

window.addEventListener('start-intro', startIntro);
window.addEventListener('game-ending', startEnding);
window.addEventListener('game-good-ending', startGoodEnding);
window.addEventListener('boss-defeated-cinematic', startBossDefeatCinematic);