/* ============================================================
   MAZE CRAFT — Web Audio API Futuristic Sound Synthesizer
   Zero external audio files required; supports mute toggle.
   ============================================================ */

const SoundFX = (() => {
    const STORAGE_KEY = 'mazecraft_muted';
    let audioCtx = null;
    let muted = localStorage.getItem(STORAGE_KEY) === 'true';

    function getContext() {
        if (muted) return null;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, duration = 0.08, type = 'sine', volume = 0.06, endFreq = null) {
        const ctx = getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
    }

    return {
        isMuted() {
            return muted;
        },

        toggleMute() {
            muted = !muted;
            localStorage.setItem(STORAGE_KEY, String(muted));
            if (!muted) {
                playTone(540, 0.07, 'triangle', 0.05, 760);
            }
            return muted;
        },

        click() {
            playTone(620, 0.055, 'triangle', 0.045, 420);
        },

        generate() {
            playTone(220, 0.14, 'sawtooth', 0.03, 520);
            setTimeout(() => playTone(440, 0.12, 'triangle', 0.035, 740), 70);
        },

        solveStart() {
            playTone(360, 0.09, 'sine', 0.04, 620);
        },

        step() {
            playTone(420 + Math.random() * 140, 0.03, 'sine', 0.018);
        },

        bump() {
            playTone(135, 0.09, 'square', 0.035, 85);
        },

        complete() {
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((n, idx) => {
                setTimeout(() => playTone(n, 0.22, 'triangle', 0.055), idx * 85);
            });
        },

        error() {
            playTone(210, 0.18, 'sawtooth', 0.045, 130);
        }
    };
})();
