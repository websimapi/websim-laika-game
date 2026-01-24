export class ReplaySystem {
    constructor() {
        this.frames = []; // Array of state snapshots
        this.startTime = 0;
        this.isRecording = false;
    }

    start() {
        this.frames = [];
        this.startTime = Date.now();
        this.isRecording = true;
    }

    record(balls, effects, time, width, height) {
        if (!this.isRecording) return;

        // Deep copy balls to avoid reference issues
        // Optimized: only store necessary properties
        const ballsSnapshot = {};
        for (const id in balls) {
            const b = balls[id];
            ballsSnapshot[id] = {
                x: b.x,
                y: b.y,
                angle: b.angle,
                tier: b.tier,
                id: b.id,
                isDragged: b.isDragged
            };
        }

        // Snapshot effects
        // We only need the list. Effects objects themselves are simple POJOs in app.js
        const effectsSnapshot = effects.map(e => ({...e}));

        this.frames.push({
            time: time,
            balls: ballsSnapshot,
            effects: effectsSnapshot,
            width: width,
            height: height
        });
    }

    getData() {
        return {
            durationInFrames: this.frames.length,
            frames: this.frames,
            fps: 60 // Assumed logic rate
        };
    }
}

export const replaySystem = new ReplaySystem();