/* ============================================================
   MAZE CRAFT — Interactive Maze Generator & Solver Controller
   Powers maze.html
   ============================================================ */

(() => {
    const ALGO_INFO = {
        BFS: {
            label: 'Breadth-First Search (BFS)',
            badge: 'Guaranteed Shortest Path',
            desc: 'Explores layer by layer using a FIFO Queue. Guarantees the optimal shortest path in an unweighted maze.'
        },
        DFS: {
            label: 'Depth-First Search (DFS)',
            badge: 'Deep Corridor Explorer',
            desc: 'Explores deeply down each corridor using a Stack before backtracking. Fast to dive, but path may not be shortest.'
        },
        ASTAR: {
            label: 'A* Search (Manhattan Heuristic)',
            badge: 'Intelligent Optimal Search',
            desc: 'Uses f(n) = g(n) + h(n) with Manhattan distance heuristic to steer directly toward the destination optimally.'
        }
    };

    const state = {
        size: 15,
        layout: 'classic',
        algorithm: 'BFS',
        speed: 'normal',
        animateGen: true,
        currentMaze: null,
        lastSolution: null,
        isBusy: false,
        challengeActive: false,
        challengeSteps: 0,
        challengeStartTime: 0,
        challengeTimerId: null
    };

    let renderer;
    let animator;

    // DOM References
    const el = {};

    function cacheElements() {
        el.canvas = document.getElementById('mazeCanvas');
        el.canvasFrame = document.getElementById('canvasFrame');
        el.overlay = document.getElementById('canvasOverlay');
        el.overlayTitle = document.getElementById('overlayTitle');
        el.overlayMsg = document.getElementById('overlayMsg');
        el.overlaySpinner = document.getElementById('overlaySpinner');
        el.overlayAction = document.getElementById('overlayAction');

        el.layoutSelect = document.getElementById('layoutSelect');
        el.animateGenToggle = document.getElementById('animateGenToggle');
        el.generateBtn = document.getElementById('generateBtn');
        el.solveBtn = document.getElementById('solveBtn');
        el.pauseResumeBtn = document.getElementById('pauseResumeBtn');
        el.resetBtn = document.getElementById('resetBtn');
        el.challengeBtn = document.getElementById('challengeBtn');
        el.randomChallengeBtn = document.getElementById('randomChallengeBtn');
        el.compareLinkBtn = document.getElementById('compareLinkBtn');
        el.fullscreenBtn = document.getElementById('fullscreenBtn');
        el.downloadBtn = document.getElementById('downloadBtn');

        // Live stats strip
        el.statGenerated = document.getElementById('statTotalGenerated');
        el.statSolved = document.getElementById('statTotalSolved');
        el.statAlgo = document.getElementById('statSelectedAlgo');
        el.statVisited = document.getElementById('statVisitedNodes');
        el.statPath = document.getElementById('statPathLength');
        el.statTime = document.getElementById('statExecTime');

        // Stage & explorer
        el.stageBadge = document.getElementById('stageSizeBadge');
        el.explorerAlgoTitle = document.getElementById('explorerAlgoTitle');
        el.explorerAlgoDesc = document.getElementById('explorerAlgoDesc');
        el.explorerStatus = document.getElementById('explorerStatus');
        el.explorerProgress = document.getElementById('explorerProgress');

        // Challenge HUD
        el.challengeHud = document.getElementById('challengeHud');
        el.challengeSteps = document.getElementById('challengeSteps');
        el.challengeTime = document.getElementById('challengeTime');
        el.stopChallengeBtn = document.getElementById('stopChallengeBtn');
        el.dpad = document.getElementById('touchDpad');
    }

    function showOverlay(title, message, { loading = false, buttonText = null, onButton = null } = {}) {
        el.overlayTitle.textContent = title;
        el.overlayMsg.textContent = message;
        el.overlaySpinner.classList.toggle('hidden', !loading);
        if (buttonText && onButton) {
            el.overlayAction.textContent = buttonText;
            el.overlayAction.classList.remove('hidden');
            el.overlayAction.onclick = onButton;
        } else {
            el.overlayAction.classList.add('hidden');
            el.overlayAction.onclick = null;
        }
        el.overlay.classList.remove('hidden');
    }

    function hideOverlay() {
        el.overlay.classList.add('hidden');
    }

    function setControlsBusy(busy) {
        state.isBusy = busy;
        el.generateBtn.disabled = busy;
        el.solveBtn.disabled = busy || !state.currentMaze;
        el.randomChallengeBtn.disabled = busy;
    }

    function updatePauseButton() {
        if (!animator.isActive()) {
            el.pauseResumeBtn.disabled = true;
            el.pauseResumeBtn.textContent = '⏸ Pause';
        } else if (animator.isPaused()) {
            el.pauseResumeBtn.disabled = false;
            el.pauseResumeBtn.textContent = '▶ Resume';
        } else {
            el.pauseResumeBtn.disabled = false;
            el.pauseResumeBtn.textContent = '⏸ Pause';
        }
    }

    function updateAlgoInfo() {
        const info = ALGO_INFO[state.algorithm] || ALGO_INFO.BFS;
        el.explorerAlgoTitle.textContent = info.label;
        el.explorerAlgoDesc.textContent = info.desc;
        el.statAlgo.textContent = state.algorithm === 'ASTAR' ? 'A*' : state.algorithm;
    }

    function updateStatsFromResponse(res) {
        if (res.totalMazesGenerated !== undefined) {
            MazeUI.animateCounter(el.statGenerated, res.totalMazesGenerated);
        }
        if (res.totalMazesSolved !== undefined) {
            MazeUI.animateCounter(el.statSolved, res.totalMazesSolved);
        }
        if (res.visitedCount !== undefined) {
            MazeUI.animateCounter(el.statVisited, res.visitedCount);
        }
        if (res.pathLength !== undefined) {
            MazeUI.animateCounter(el.statPath, res.pathLength);
        }
        if (res.executionTimeMs !== undefined) {
            MazeUI.animateCounter(el.statTime, res.executionTimeMs, 500, 3, ' ms');
        }
    }

    async function loadInitialStats() {
        try {
            const stats = await MazeAPI.stats();
            MazeUI.animateCounter(el.statGenerated, stats.totalMazesGenerated || 0);
            MazeUI.animateCounter(el.statSolved, stats.totalMazesSolved || 0);
        } catch {
            // Backend offline handled gracefully during generation
        }
    }

    async function generateNewMaze({ startChallengeAfter = false } = {}) {
        stopChallenge();
        animator.stop();
        updatePauseButton();
        hideOverlay();
        setControlsBusy(true);
        SoundFX.generate();

        el.explorerStatus.textContent = `Requesting ${state.size}×${state.size} ${state.layout} maze from Java backend...`;
        el.explorerProgress.style.width = '0%';
        showOverlay('Generating Maze', 'Running Randomized DFS on the Java Spring Boot backend...', { loading: true });

        try {
            const res = await MazeAPI.generate(state.size, state.size, state.layout);
            hideOverlay();
            state.currentMaze = res;
            state.lastSolution = null;
            MazeUI.saveCurrentMaze(res);
            MazeUI.checkBackendHealth();

            el.stageBadge.textContent = `${res.rows}×${res.cols} • ${res.layout.toUpperCase()}`;
            el.statVisited.textContent = '0';
            el.statPath.textContent = '0';
            el.statTime.textContent = '0.000 ms';
            updateStatsFromResponse(res);

            renderer.setMaze(res.grid, res.start, res.end);

            if (state.animateGen && Array.isArray(res.generationOrder) && res.generationOrder.length > 0) {
                await animateGeneration(res.generationOrder);
            } else {
                renderer.carvedMask = null;
                renderer.draw();
                el.explorerProgress.style.width = '100%';
            }

            el.explorerStatus.textContent = startChallengeAfter
                ? 'Challenge active! Use Arrow keys / WASD to reach the red destination.'
                : `Ready! Select BFS, DFS, or A* and click Solve Maze.`;

            if (startChallengeAfter) {
                startChallengeMode();
            } else {
                MazeUI.showToast(`Generated ${res.rows}×${res.cols} ${res.layout} maze.`, 'success', 2400);
            }
        } catch (err) {
            SoundFX.error();
            el.explorerStatus.textContent = err.message;
            showOverlay('Backend Unavailable', err.message, {
                buttonText: 'Retry Connection',
                onButton: () => generateNewMaze({ startChallengeAfter })
            });
            MazeUI.showToast(err.message, 'error', 5000);
            MazeUI.checkBackendHealth();
        } finally {
            setControlsBusy(false);
            updatePauseButton();
        }
    }

    function animateGeneration(order) {
        return new Promise(resolve => {
            renderer.carvedMask = new Set();
            renderer.draw();
            let idx = 0;
            const total = order.length;

            el.explorerStatus.textContent = 'Animating procedural maze carving (Randomized DFS)...';
            animator.onFrameComplete = () => {
                renderer.carvedMask = null;
                renderer.draw();
                el.explorerProgress.style.width = '100%';
                updatePauseButton();
                resolve();
            };

            animator.start(() => {
                const batch = Math.max(2, animator.getBatchSize(total) * 2);
                for (let i = 0; i < batch && idx < total; i++, idx++) {
                    const cell = order[idx];
                    renderer.carvedMask.add(renderer.key(cell.row, cell.col));
                }
                renderer.draw();
                el.explorerProgress.style.width = `${Math.round((idx / total) * 100)}%`;
                return idx < total;
            });
            updatePauseButton();
        });
    }

    async function solveCurrentMaze() {
        if (!state.currentMaze) {
            MazeUI.showToast('Generate a maze first!', 'warning');
            return;
        }
        stopChallenge();
        animator.stop();
        hideOverlay();
        renderer.carvedMask = null;
        renderer.clearOverlay();
        renderer.draw();

        setControlsBusy(true);
        SoundFX.solveStart();
        const algoLabel = state.algorithm === 'ASTAR' ? 'A*' : state.algorithm;
        el.explorerStatus.textContent = `Executing ${algoLabel} on Java backend...`;
        el.explorerProgress.style.width = '0%';

        try {
            const res = await MazeAPI.solve(
                state.currentMaze.grid,
                state.currentMaze.start,
                state.currentMaze.end,
                state.algorithm
            );
            state.lastSolution = res;
            updateStatsFromResponse(res);
            animateSolve(res);
        } catch (err) {
            SoundFX.error();
            el.explorerStatus.textContent = err.message;
            MazeUI.showToast(err.message, 'error', 5000);
            setControlsBusy(false);
            updatePauseButton();
        }
    }

    function animateSolve(res) {
        const visited = res.visitedCells || [];
        const solution = res.solutionPath || [];
        const total = visited.length + solution.length;
        let vIdx = 0;
        let sIdx = 0;
        let phase = 'visit';

        el.explorerStatus.textContent = `Exploring maze with ${res.algorithm}...`;
        setControlsBusy(false); // allow pause/reset/generate while animating

        animator.onFrameComplete = () => {
            renderer.visitedHead = null;
            renderer.draw();
            updatePauseButton();
            el.explorerProgress.style.width = '100%';

            if (res.found) {
                SoundFX.complete();
                renderer.spawnVictoryBurst();
                el.explorerStatus.textContent =
                    `${res.algorithm} complete! Explored ${res.visitedCount} nodes • Path length: ${res.pathLength} • Time: ${res.executionTimeMs.toFixed(3)} ms.`;
                MazeUI.showToast(`${res.algorithm} solved the maze in ${res.pathLength} steps!`, 'success');
            } else {
                SoundFX.error();
                el.explorerStatus.textContent = `${res.algorithm} found no valid path.`;
                MazeUI.showToast('No path found for this maze.', 'warning');
            }
        };

        animator.start(() => {
            if (phase === 'visit') {
                const batch = animator.getBatchSize(visited.length);
                for (let i = 0; i < batch && vIdx < visited.length; i++, vIdx++) {
                    const cell = visited[vIdx];
                    renderer.visitedSet.add(renderer.key(cell.row, cell.col));
                    renderer.visitedHead = cell;
                }
                if (vIdx >= visited.length) {
                    renderer.visitedHead = null;
                    phase = 'solution';
                }
            } else if (phase === 'solution') {
                const solBatch = state.speed === 'fast' ? 2 : 1;
                for (let i = 0; i < solBatch && sIdx < solution.length; i++, sIdx++) {
                    renderer.solutionList.push(solution[sIdx]);
                }
            }

            renderer.draw();
            const pct = total > 0 ? Math.round(((vIdx + sIdx) / total) * 100) : 100;
            el.explorerProgress.style.width = `${pct}%`;
            return phase === 'visit' || sIdx < solution.length;
        });
        updatePauseButton();
    }

    function resetMazeOverlay() {
        stopChallenge();
        animator.stop();
        hideOverlay();
        updatePauseButton();
        if (!state.currentMaze) return;
        renderer.carvedMask = null;
        renderer.clearOverlay();
        renderer.draw();
        el.statVisited.textContent = '0';
        el.statPath.textContent = '0';
        el.statTime.textContent = '0.000 ms';
        el.explorerProgress.style.width = '0%';
        el.explorerStatus.textContent = 'Maze reset. Choose an algorithm to solve or start Challenge Mode.';
        SoundFX.click();
    }

    /* ============================================================
       Manual Maze Challenge Mode (Arrow Keys / WASD / Touch D-pad)
       ============================================================ */
    function startChallengeMode() {
        if (!state.currentMaze) {
            generateNewMaze({ startChallengeAfter: true });
            return;
        }
        animator.stop();
        hideOverlay();
        updatePauseButton();
        renderer.carvedMask = null;
        renderer.clearOverlay();

        state.challengeActive = true;
        state.challengeSteps = 0;
        state.challengeStartTime = performance.now();

        renderer.playerPos = {
            row: state.currentMaze.start.row,
            col: state.currentMaze.start.col
        };
        renderer.playerTrail = [{ ...renderer.playerPos }];
        renderer.draw();

        el.challengeSteps.textContent = '0';
        el.challengeTime.textContent = '0.0s';
        el.challengeHud.classList.remove('hidden');
        el.dpad.classList.add('visible');
        el.explorerStatus.textContent = 'Challenge Mode ON — Navigate from Green (S) to Red (E) using Arrow keys or WASD!';
        SoundFX.solveStart();

        clearInterval(state.challengeTimerId);
        state.challengeTimerId = setInterval(() => {
            if (!state.challengeActive) return;
            const elapsed = (performance.now() - state.challengeStartTime) / 1000;
            el.challengeTime.textContent = `${elapsed.toFixed(1)}s`;
        }, 100);
    }

    function stopChallenge() {
        state.challengeActive = false;
        clearInterval(state.challengeTimerId);
        state.challengeTimerId = null;
        if (el.challengeHud) el.challengeHud.classList.add('hidden');
        if (el.dpad) el.dpad.classList.remove('visible');
    }

    function movePlayer(dr, dc) {
        if (!state.challengeActive || !state.currentMaze || !renderer.playerPos) return;
        const nr = renderer.playerPos.row + dr;
        const nc = renderer.playerPos.col + dc;
        const grid = state.currentMaze.grid;

        if (nr < 0 || nr >= grid.length || nc < 0 || nc >= grid[0].length || grid[nr][nc] === 1) {
            SoundFX.bump();
            return;
        }

        renderer.playerPos = { row: nr, col: nc };
        renderer.playerTrail.push({ row: nr, col: nc });
        state.challengeSteps++;
        el.challengeSteps.textContent = String(state.challengeSteps);
        SoundFX.step();
        renderer.draw();

        if (nr === state.currentMaze.end.row && nc === state.currentMaze.end.col) {
            const elapsed = ((performance.now() - state.challengeStartTime) / 1000).toFixed(1);
            stopChallenge();
            SoundFX.complete();
            renderer.spawnVictoryBurst();
            showOverlay(
                'Maze Conquered! 🎉',
                `You solved the ${state.currentMaze.rows}×${state.currentMaze.cols} maze in ${state.challengeSteps} steps (${elapsed}s)!`,
                {
                    buttonText: 'New Random Challenge',
                    onButton: () => generateNewMaze({ startChallengeAfter: true })
                }
            );
            MazeUI.showToast(`Challenge complete in ${state.challengeSteps} steps (${elapsed}s)!`, 'success', 4500);
        }
    }

    function handleKeyDown(e) {
        if (!state.challengeActive) return;
        const keyMap = {
            ArrowUp: [-1, 0], w: [-1, 0], W: [-1, 0],
            ArrowDown: [1, 0], s: [1, 0], S: [1, 0],
            ArrowLeft: [0, -1], a: [0, -1], A: [0, -1],
            ArrowRight: [0, 1], d: [0, 1], D: [0, 1]
        };
        const delta = keyMap[e.key];
        if (!delta) return;
        e.preventDefault();
        movePlayer(delta[0], delta[1]);
    }

    function bindEvents() {
        // Size buttons
        document.querySelectorAll('[data-size]').forEach(btn => {
            btn.addEventListener('click', () => {
                SoundFX.click();
                document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.size = Number(btn.dataset.size);
            });
        });

        // Algorithm buttons
        document.querySelectorAll('[data-algo]').forEach(btn => {
            btn.addEventListener('click', () => {
                SoundFX.click();
                document.querySelectorAll('[data-algo]').forEach(b => {
                    b.classList.remove('active', 'algo-active-dfs', 'algo-active-astar');
                });
                state.algorithm = btn.dataset.algo;
                if (state.algorithm === 'DFS') btn.classList.add('algo-active-dfs');
                else if (state.algorithm === 'ASTAR') btn.classList.add('algo-active-astar');
                else btn.classList.add('active');
                updateAlgoInfo();
            });
        });

        // Speed buttons
        document.querySelectorAll('[data-speed]').forEach(btn => {
            btn.addEventListener('click', () => {
                SoundFX.click();
                document.querySelectorAll('[data-speed]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.speed = btn.dataset.speed;
                animator.setSpeed(state.speed);
            });
        });

        el.layoutSelect.addEventListener('change', () => {
            SoundFX.click();
            state.layout = el.layoutSelect.value;
        });

        el.animateGenToggle.addEventListener('change', () => {
            state.animateGen = el.animateGenToggle.checked;
        });

        el.generateBtn.addEventListener('click', () => generateNewMaze());
        el.solveBtn.addEventListener('click', solveCurrentMaze);
        el.resetBtn.addEventListener('click', resetMazeOverlay);
        el.challengeBtn.addEventListener('click', startChallengeMode);
        el.randomChallengeBtn.addEventListener('click', () => generateNewMaze({ startChallengeAfter: true }));
        el.stopChallengeBtn.addEventListener('click', () => {
            stopChallenge();
            resetMazeOverlay();
        });

        el.pauseResumeBtn.addEventListener('click', () => {
            SoundFX.click();
            if (!animator.isActive()) return;
            if (animator.isPaused()) animator.resume();
            else animator.pause();
            updatePauseButton();
        });

        el.fullscreenBtn.addEventListener('click', () => {
            SoundFX.click();
            if (!document.fullscreenElement) {
                el.canvasFrame.requestFullscreen?.().catch(() => {
                    MazeUI.showToast('Fullscreen mode is not supported in this browser.', 'warning');
                });
            } else {
                document.exitFullscreen?.();
            }
        });

        document.addEventListener('fullscreenchange', () => {
            renderer.resize(document.fullscreenElement ? Math.min(window.innerWidth, window.innerHeight) - 80 : null);
            renderer.draw();
        });

        el.downloadBtn.addEventListener('click', () => {
            if (!state.currentMaze) {
                MazeUI.showToast('Generate a maze before downloading!', 'warning');
                return;
            }
            SoundFX.click();
            const algo = state.lastSolution ? `-${state.lastSolution.algorithm.replace('*', 'star')}` : '';
            renderer.exportPNG(`mazecraft-${state.currentMaze.rows}x${state.currentMaze.cols}${algo}.png`);
            MazeUI.showToast('Maze exported as PNG image!', 'success', 2200);
        });

        el.compareLinkBtn.addEventListener('click', () => {
            if (state.currentMaze) {
                MazeUI.saveCurrentMaze(state.currentMaze);
            }
        });

        // Keyboard + Touch D-pad
        document.addEventListener('keydown', handleKeyDown);
        document.querySelectorAll('[data-dir]').forEach(btn => {
            btn.addEventListener('click', () => {
                const [dr, dc] = btn.dataset.dir.split(',').map(Number);
                movePlayer(dr, dc);
            });
        });

        // Responsive canvas resize
        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                renderer.resize();
                renderer.draw();
            }, 140);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        cacheElements();
        renderer = new MazeCanvasRenderer(el.canvas, { maxSize: 640 });
        animator = new MazeAnimator();
        animator.setSpeed(state.speed);
        updateAlgoInfo();
        bindEvents();
        loadInitialStats();

        // Check URL params (e.g., ?mode=challenge)
        const params = new URLSearchParams(window.location.search);
        const startChallenge = params.get('mode') === 'challenge';
        generateNewMaze({ startChallengeAfter: startChallenge });
    });
})();
