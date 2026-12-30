/* ============================================================
   MAZE CRAFT — Shared UI Utilities, Live Counters & Hero Maze
   ============================================================ */

const MazeUI = (() => {
    const CURRENT_MAZE_KEY = 'mazecraft_current_maze';

    function showToast(message, type = 'info', duration = 3600) {
        let container = document.getElementById('toastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = type === 'success' ? '✔' : type === 'error' ? '✖' : type === 'warning' ? '⚠' : '◈';
        toast.innerHTML = `<span style="font-weight:700">${icon}</span><span>${escapeHtml(message)}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(30px)';
            toast.style.transition = 'all 0.25s ease';
            setTimeout(() => toast.remove(), 260);
        }, duration);
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function animateCounter(el, target, duration = 650, decimals = 0, suffix = '') {
        if (!el) return;
        const end = Number(target) || 0;
        const startText = el.dataset.currentValue;
        const start = startText !== undefined ? Number(startText) : 0;
        el.dataset.currentValue = String(end);

        if (start === end && el.textContent.trim() !== '') {
            el.textContent = decimals > 0 ? end.toFixed(decimals) + suffix : Math.round(end).toLocaleString() + suffix;
            return;
        }

        const startTime = performance.now();
        function frame(now) {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const val = start + (end - start) * eased;
            el.textContent = decimals > 0
                ? val.toFixed(decimals) + suffix
                : Math.round(val).toLocaleString() + suffix;
            if (progress < 1) {
                requestAnimationFrame(frame);
            }
        }
        requestAnimationFrame(frame);
    }

    function saveCurrentMaze(mazeData) {
        try {
            sessionStorage.setItem(CURRENT_MAZE_KEY, JSON.stringify({
                grid: mazeData.grid,
                rows: mazeData.rows,
                cols: mazeData.cols,
                start: mazeData.start,
                end: mazeData.end,
                layout: mazeData.layout || 'classic'
            }));
        } catch {
            // Ignore storage quota issues silently
        }
    }

    function loadCurrentMaze() {
        try {
            const raw = sessionStorage.getItem(CURRENT_MAZE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }

    function initNavbar() {
        const navbar = document.querySelector('.navbar');
        const toggle = document.getElementById('navToggle');
        const links = document.getElementById('navLinks');

        window.addEventListener('scroll', () => {
            if (!navbar) return;
            navbar.classList.toggle('scrolled', window.scrollY > 24);
        });

        if (toggle && links) {
            toggle.addEventListener('click', () => {
                SoundFX.click();
                links.classList.toggle('open');
            });

            links.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    links.classList.remove('open');
                });
            });
        }
    }

    function initSoundToggle() {
        const btn = document.getElementById('soundToggleBtn');
        if (!btn) return;

        function renderIcon() {
            const muted = SoundFX.isMuted();
            btn.classList.toggle('muted', muted);
            btn.title = muted ? 'Unmute Sound Effects' : 'Mute Sound Effects';
            btn.setAttribute('aria-label', btn.title);
            btn.innerHTML = muted
                ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
                : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
        }

        renderIcon();
        btn.addEventListener('click', () => {
            SoundFX.toggleMute();
            renderIcon();
        });
    }

    async function checkBackendHealth() {
        const pill = document.getElementById('backendStatusPill');
        if (!pill) return false;

        try {
            await MazeAPI.health();
            pill.classList.remove('offline');
            pill.classList.add('online');
            pill.innerHTML = '<span class="status-dot"></span><span class="status-text-long">API </span>ONLINE';
            return true;
        } catch {
            pill.classList.remove('online');
            pill.classList.add('offline');
            pill.innerHTML = '<span class="status-dot"></span><span class="status-text-long">API </span>OFFLINE';
            return false;
        }
    }

    async function refreshLandingStats() {
        const genEl = document.getElementById('heroTotalGenerated');
        const solvedEl = document.getElementById('heroTotalSolved');
        if (!genEl && !solvedEl) return;

        try {
            const stats = await MazeAPI.stats();
            animateCounter(genEl, stats.totalMazesGenerated || 0);
            animateCounter(solvedEl, stats.totalMazesSolved || 0);
            const cmpEl = document.getElementById('heroTotalCompared');
            animateCounter(cmpEl, stats.totalComparisons || 0);
        } catch {
            // Keep real zeros if backend isn't running yet (never fake stats!)
        }
    }

    // Animated procedural neon maze background for Landing Page
    function initHeroMazeBackground() {
        const canvas = document.getElementById('heroMazeCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        let cols = 0;
        let rows = 0;
        let cellSize = 36;
        let walls = [];
        let walker = { r: 0, c: 0, trail: [] };
        let animFrame = null;
        let lastTime = 0;

        function buildBackdropMaze() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = window.innerWidth;
            const h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            cellSize = w < 680 ? 32 : 42;
            cols = Math.ceil(w / cellSize);
            rows = Math.ceil(h / cellSize);

            // Generate simple spanning maze wall flags using randomized DFS
            walls = Array.from({ length: rows }, () =>
                Array.from({ length: cols }, () => ({ top: true, right: true, bottom: true, left: true, visited: false }))
            );
            const stack = [];
            const start = { r: 0, c: 0 };
            walls[0][0].visited = true;
            stack.push(start);

            while (stack.length) {
                const cur = stack[stack.length - 1];
                const neighbors = [];
                if (cur.r > 0 && !walls[cur.r - 1][cur.c].visited) neighbors.push({ r: cur.r - 1, c: cur.c, dir: 'top', opp: 'bottom' });
                if (cur.c < cols - 1 && !walls[cur.r][cur.c + 1].visited) neighbors.push({ r: cur.r, c: cur.c + 1, dir: 'right', opp: 'left' });
                if (cur.r < rows - 1 && !walls[cur.r + 1][cur.c].visited) neighbors.push({ r: cur.r + 1, c: cur.c, dir: 'bottom', opp: 'top' });
                if (cur.c > 0 && !walls[cur.r][cur.c - 1].visited) neighbors.push({ r: cur.r, c: cur.c - 1, dir: 'left', opp: 'right' });

                if (neighbors.length) {
                    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
                    walls[cur.r][cur.c][pick.dir] = false;
                    walls[pick.r][pick.c][pick.opp] = false;
                    walls[pick.r][pick.c].visited = true;
                    stack.push({ r: pick.r, c: pick.c });
                } else {
                    stack.pop();
                }
            }

            walker = { r: Math.floor(rows / 2), c: 0, trail: [] };
        }

        function stepWalker() {
            const cell = walls[walker.r][walker.c];
            const options = [];
            if (!cell.top && walker.r > 0) options.push({ r: walker.r - 1, c: walker.c });
            if (!cell.right && walker.c < cols - 1) options.push({ r: walker.r, c: walker.c + 1 });
            if (!cell.bottom && walker.r < rows - 1) options.push({ r: walker.r + 1, c: walker.c });
            if (!cell.left && walker.c > 0) options.push({ r: walker.r, c: walker.c - 1 });

            if (!options.length) return;
            const prev = walker.trail.length > 1 ? walker.trail[walker.trail.length - 2] : null;
            const forward = prev ? options.filter(o => o.r !== prev.r || o.c !== prev.c) : options;
            const next = (forward.length ? forward : options)[Math.floor(Math.random() * (forward.length || options.length))];

            walker.trail.push({ r: walker.r, c: walker.c });
            if (walker.trail.length > 34) walker.trail.shift();
            walker.r = next.r;
            walker.c = next.c;
        }

        function draw(now) {
            if (now - lastTime > 95) {
                stepWalker();
                lastTime = now;
            }

            const w = window.innerWidth;
            const h = window.innerHeight;
            ctx.clearRect(0, 0, w, h);

            // Subtle maze edges
            ctx.strokeStyle = 'rgba(0, 245, 255, 0.22)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const x = c * cellSize;
                    const y = r * cellSize;
                    const cell = walls[r][c];
                    if (cell.top) { ctx.moveTo(x, y); ctx.lineTo(x + cellSize, y); }
                    if (cell.left) { ctx.moveTo(x, y); ctx.lineTo(x, y + cellSize); }
                }
            }
            ctx.stroke();

            // Glowing AI light trail wandering through the maze
            if (walker.trail.length > 1) {
                for (let i = 1; i < walker.trail.length; i++) {
                    const a = walker.trail[i - 1];
                    const b = walker.trail[i];
                    const alpha = (i / walker.trail.length) * 0.9;
                    ctx.strokeStyle = i > walker.trail.length * 0.55
                        ? `rgba(0, 245, 255, ${alpha})`
                        : `rgba(168, 85, 247, ${alpha})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(a.c * cellSize + cellSize / 2, a.r * cellSize + cellSize / 2);
                    ctx.lineTo(b.c * cellSize + cellSize / 2, b.r * cellSize + cellSize / 2);
                    ctx.stroke();
                }
            }

            // Head spark
            const hx = walker.c * cellSize + cellSize / 2;
            const hy = walker.r * cellSize + cellSize / 2;
            const grad = ctx.createRadialGradient(hx, hy, 2, hx, hy, 22);
            grad.addColorStop(0, 'rgba(0, 245, 255, 1)');
            grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.4)');
            grad.addColorStop(1, 'rgba(0, 245, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(hx, hy, 22, 0, Math.PI * 2);
            ctx.fill();

            animFrame = requestAnimationFrame(draw);
        }

        buildBackdropMaze();
        animFrame = requestAnimationFrame(draw);

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                cancelAnimationFrame(animFrame);
                buildBackdropMaze();
                animFrame = requestAnimationFrame(draw);
            }, 180);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        initNavbar();
        initSoundToggle();
        checkBackendHealth();
        refreshLandingStats();
        initHeroMazeBackground();
    });

    return {
        showToast,
        animateCounter,
        saveCurrentMaze,
        loadCurrentMaze,
        checkBackendHealth
    };
})();
