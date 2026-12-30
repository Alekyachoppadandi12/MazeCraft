/* ============================================================
   MAZE CRAFT — Reusable HTML5 Canvas Renderer & Animator
   Draws the maze dynamically with exact requested colors:
     - Walls: Dark navy
     - Paths: Light background
     - Start: Green
     - Destination: Red
     - Visited cells: Purple
     - Final solution: Neon cyan
   ============================================================ */

class MazeCanvasRenderer {
    constructor(canvas, options = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.maxSize = options.maxSize || 620;
        this.grid = null;
        this.rows = 0;
        this.cols = 0;
        this.start = null;
        this.end = null;
        this.cellSize = 24;

        // Visual state sets (key: "r,c")
        this.carvedMask = null;      // null = show full grid; Set = generation animation
        this.visitedSet = new Set();
        this.visitedHead = null;
        this.solutionList = [];
        this.playerPos = null;
        this.playerTrail = [];
        this.particles = [];
        this.showGridLines = options.showGridLines !== false;

        this.colors = {
            wall: '#0b1530',
            wallBevel: '#172a57',
            path: '#e2e8f0',
            pathGrid: 'rgba(15, 23, 42, 0.08)',
            start: '#10b981',
            end: '#f43f5e',
            visited: '#a855f7',
            visitedGlow: 'rgba(168, 85, 247, 0.55)',
            visitedHead: '#f0abfc',
            solution: '#00f5ff',
            solutionCore: '#e0ffff',
            player: '#f59e0b',
            playerTrail: 'rgba(245, 158, 11, 0.35)'
        };
    }

    setMaze(grid, start, end) {
        this.grid = grid;
        this.rows = grid.length;
        this.cols = grid[0].length;
        this.start = start;
        this.end = end;
        this.carvedMask = null;
        this.clearOverlay();
        this.resize();
        this.draw();
    }

    clearOverlay() {
        this.visitedSet.clear();
        this.visitedHead = null;
        this.solutionList = [];
        this.playerPos = null;
        this.playerTrail = [];
        this.particles = [];
    }

    resize(customMaxSize) {
        if (!this.grid) return;
        const parent = this.canvas.parentElement;
        const availW = parent ? Math.max(180, parent.clientWidth - 20) : this.maxSize;
        const availH = parent ? Math.max(180, parent.clientHeight - 20) : this.maxSize;
        const target = customMaxSize ? Math.min(availW, customMaxSize) : Math.min(availW, availH, this.maxSize);

        const maxDim = Math.max(this.rows, this.cols);
        this.cellSize = Math.max(6, Math.floor(target / maxDim));

        const cssW = this.cellSize * this.cols;
        const cssH = this.cellSize * this.rows;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.canvas.width = Math.round(cssW * dpr);
        this.canvas.height = Math.round(cssH * dpr);
        this.canvas.style.width = `${cssW}px`;
        this.canvas.style.height = `${cssH}px`;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    key(r, c) {
        return `${r},${c}`;
    }

    draw() {
        if (!this.grid) return;
        const ctx = this.ctx;
        const cs = this.cellSize;
        const w = cs * this.cols;
        const h = cs * this.rows;

        // Fill base with dark navy walls
        ctx.fillStyle = this.colors.wall;
        ctx.fillRect(0, 0, w, h);

        // Draw cells
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const x = c * cs;
                const y = r * cs;
                const k = this.key(r, c);
                const isPath = this.grid[r][c] === 0 && (!this.carvedMask || this.carvedMask.has(k));

                if (isPath) {
                    ctx.fillStyle = this.colors.path;
                    ctx.fillRect(x, y, cs, cs);

                    if (this.showGridLines && cs >= 12) {
                        ctx.strokeStyle = this.colors.pathGrid;
                        ctx.lineWidth = 0.7;
                        ctx.strokeRect(x + 0.35, y + 0.35, cs - 0.7, cs - 0.7);
                    }

                    // Player manual trail
                    if (this.playerTrail.length > 0 && this.playerTrail.some(p => p.row === r && p.col === c)) {
                        ctx.fillStyle = this.colors.playerTrail;
                        ctx.fillRect(x, y, cs, cs);
                    }

                    // Visited cell (Purple)
                    if (this.visitedSet.has(k)) {
                        const isHead = this.visitedHead && this.visitedHead.row === r && this.visitedHead.col === c;
                        ctx.fillStyle = isHead ? this.colors.visitedHead : this.colors.visited;
                        ctx.fillRect(x + 0.5, y + 0.5, cs - 1, cs - 1);

                        if (isHead && cs >= 10) {
                            ctx.save();
                            ctx.shadowColor = this.colors.visited;
                            ctx.shadowBlur = 12;
                            ctx.fillStyle = '#fdf4ff';
                            ctx.fillRect(x + cs * 0.22, y + cs * 0.22, cs * 0.56, cs * 0.56);
                            ctx.restore();
                        }
                    }
                } else {
                    // Subtle cyber bevel on wall cells
                    if (cs >= 10) {
                        ctx.strokeStyle = this.colors.wallBevel;
                        ctx.lineWidth = 0.8;
                        ctx.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);
                    }
                }
            }
        }

        // Draw final solution cells + electric glowing neon cyan line
        if (this.solutionList.length > 0) {
            ctx.save();
            for (const cell of this.solutionList) {
                const x = cell.col * cs;
                const y = cell.row * cs;
                ctx.fillStyle = 'rgba(0, 245, 255, 0.72)';
                ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
            }

            if (this.solutionList.length > 1) {
                ctx.strokeStyle = this.colors.solution;
                ctx.lineWidth = Math.max(2.2, cs * 0.34);
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.shadowColor = this.colors.solution;
                ctx.shadowBlur = 14;
                ctx.beginPath();
                this.solutionList.forEach((cell, i) => {
                    const cx = cell.col * cs + cs / 2;
                    const cy = cell.row * cs + cs / 2;
                    if (i === 0) ctx.moveTo(cx, cy);
                    else ctx.lineTo(cx, cy);
                });
                ctx.stroke();

                // Bright inner energy core
                ctx.strokeStyle = this.colors.solutionCore;
                ctx.lineWidth = Math.max(1, cs * 0.12);
                ctx.shadowBlur = 0;
                ctx.stroke();
            }
            ctx.restore();
        }

        // Draw Start marker (Green)
        if (this.start) {
            this.drawMarker(this.start.row, this.start.col, this.colors.start, 'S');
        }

        // Draw Destination marker (Red)
        if (this.end) {
            this.drawMarker(this.end.row, this.end.col, this.colors.end, 'E');
        }

        // Draw Manual Challenge Player orb
        if (this.playerPos) {
            const px = this.playerPos.col * cs + cs / 2;
            const py = this.playerPos.row * cs + cs / 2;
            ctx.save();
            ctx.shadowColor = this.colors.player;
            ctx.shadowBlur = 14;
            ctx.fillStyle = this.colors.player;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(3, cs * 0.34), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(px - cs * 0.08, py - cs * 0.08, Math.max(1.2, cs * 0.12), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Draw optional celebration particles
        if (this.particles.length > 0) {
            ctx.save();
            for (const p of this.particles) {
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    drawMarker(r, c, color, letter) {
        const ctx = this.ctx;
        const cs = this.cellSize;
        const x = c * cs;
        const y = r * cs;
        const cx = x + cs / 2;
        const cy = y + cs / 2;

        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        ctx.restore();

        if (cs >= 16) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.font = `700 ${Math.max(10, Math.floor(cs * 0.48))}px Orbitron, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(letter, cx, cy + 0.5);
            ctx.restore();
        }
    }

    spawnVictoryBurst() {
        if (!this.end) return;
        const cx = this.end.col * this.cellSize + this.cellSize / 2;
        const cy = this.end.row * this.cellSize + this.cellSize / 2;
        const palette = ['#00f5ff', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#ffffff'];

        this.particles = Array.from({ length: 42 }, () => {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.6 + Math.random() * 4.2;
            return {
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 2 + Math.random() * 3.5,
                alpha: 1,
                color: palette[Math.floor(Math.random() * palette.length)]
            };
        });

        const step = () => {
            let alive = false;
            for (const p of this.particles) {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.06;
                p.alpha -= 0.018;
                if (p.alpha > 0) alive = true;
            }
            this.draw();
            if (alive) {
                requestAnimationFrame(step);
            } else {
                this.particles = [];
                this.draw();
            }
        };
        requestAnimationFrame(step);
    }

    exportPNG(filename = 'mazecraft-maze.png') {
        const link = document.createElement('a');
        link.download = filename;
        link.href = this.canvas.toDataURL('image/png');
        link.click();
    }
}

/**
 * Reusable frame-controlled animator supporting Play / Pause / Resume / Reset
 * and Slow / Normal / Fast speeds.
 */
class MazeAnimator {
    constructor(onFrameComplete) {
        this.timerId = null;
        this.running = false;
        this.paused = false;
        this.speed = 'normal'; // slow | normal | fast
        this.stepFn = null;
        this.onFrameComplete = onFrameComplete || null;
    }

    setSpeed(speed) {
        this.speed = speed;
    }

    getIntervalMs() {
        switch (this.speed) {
            case 'slow': return 68;
            case 'fast': return 10;
            default: return 26;
        }
    }

    getBatchSize(totalItems) {
        if (this.speed === 'fast') {
            return Math.max(2, Math.ceil(totalItems / 55));
        }
        if (this.speed === 'normal') {
            return totalItems > 260 ? 3 : totalItems > 120 ? 2 : 1;
        }
        return 1;
    }

    start(stepFn) {
        this.stop();
        this.stepFn = stepFn;
        this.running = true;
        this.paused = false;
        this._schedule();
    }

    _schedule() {
        if (!this.running || this.paused) return;
        this.timerId = setTimeout(() => {
            if (!this.running || this.paused) return;
            const keepGoing = this.stepFn ? this.stepFn() : false;
            if (keepGoing) {
                this._schedule();
            } else {
                this.running = false;
                this.paused = false;
                if (this.onFrameComplete) this.onFrameComplete();
            }
        }, this.getIntervalMs());
    }

    pause() {
        if (!this.running || this.paused) return;
        this.paused = true;
        clearTimeout(this.timerId);
        this.timerId = null;
    }

    resume() {
        if (!this.running || !this.paused) return;
        this.paused = false;
        this._schedule();
    }

    stop() {
        this.running = false;
        this.paused = false;
        clearTimeout(this.timerId);
        this.timerId = null;
        this.stepFn = null;
    }

    isActive() {
        return this.running;
    }

    isPaused() {
        return this.paused;
    }
}
