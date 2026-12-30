/* ============================================================
   MAZE CRAFT — Algorithm Comparison & Side-by-Side Race
   Powers algorithms.html
   ============================================================ */

(() => {
    const state = {
        maze: null,
        comparison: null,
        speed: 'normal',
        raceRunning: false
    };

    const renderers = {};
    const animators = {};
    const el = {};

    function cacheElements() {
        el.sizeSelect = document.getElementById('cmpSizeSelect');
        el.layoutSelect = document.getElementById('cmpLayoutSelect');
        el.useCurrentBtn = document.getElementById('useCurrentMazeBtn');
        el.newMazeBtn = document.getElementById('cmpGenerateBtn');
        el.runCompareBtn = document.getElementById('runCompareBtn');
        el.pauseRaceBtn = document.getElementById('pauseRaceBtn');
        el.replayRaceBtn = document.getElementById('replayRaceBtn');

        el.mazeLabel = document.getElementById('cmpMazeLabel');
        el.fastestWinner = document.getElementById('winnerFastest');
        el.fewestWinner = document.getElementById('winnerFewest');
        el.shortestWinner = document.getElementById('winnerShortest');

        el.tableBody = document.getElementById('comparisonTableBody');
        el.insightBanner = document.getElementById('insightBanner');

        el.chartVisited = document.getElementById('chartVisited');
        el.chartTime = document.getElementById('chartTime');
        el.chartPath = document.getElementById('chartPath');

        el.statGen = document.getElementById('cmpStatGen');
        el.statSolved = document.getElementById('cmpStatSolved');
        el.statTotal = document.getElementById('cmpStatTotal');
    }

    function keyOf(algoName) {
        if (algoName === 'A*' || algoName === 'ASTAR') return 'ASTAR';
        return algoName.toUpperCase();
    }

    function stopAllRaces() {
        Object.values(animators).forEach(a => a.stop());
        state.raceRunning = false;
        updatePauseBtn();
    }

    function updatePauseBtn() {
        const active = Object.values(animators).some(a => a.isActive());
        const paused = Object.values(animators).some(a => a.isPaused());
        el.pauseRaceBtn.disabled = !active;
        el.pauseRaceBtn.textContent = paused ? '▶ Resume Race' : '⏸ Pause Race';
    }

    function renderMazeAcrossCanvases(maze) {
        state.maze = maze;
        el.mazeLabel.textContent = `${maze.rows}×${maze.cols} • ${(maze.layout || 'classic').toUpperCase()}`;
        ['BFS', 'DFS', 'ASTAR'].forEach(k => {
            renderers[k].setMaze(maze.grid, maze.start, maze.end);
            document.getElementById(`raceVisited-${k}`).textContent = '0';
            document.getElementById(`racePath-${k}`).textContent = '0';
            document.getElementById(`raceTime-${k}`).textContent = '0 ms';
            document.getElementById(`raceStatus-${k}`).textContent = 'READY';
        });
    }

    async function generateAndCompare() {
        stopAllRaces();
        const size = Number(el.sizeSelect.value);
        const layout = el.layoutSelect.value;

        el.newMazeBtn.disabled = true;
        el.runCompareBtn.disabled = true;
        SoundFX.generate();

        try {
            const maze = await MazeAPI.generate(size, size, layout);
            MazeUI.saveCurrentMaze(maze);
            renderMazeAcrossCanvases(maze);
            await runComparison();
        } catch (err) {
            SoundFX.error();
            el.insightBanner.innerHTML = `<strong style="color:#fda4af">Backend Connection Error:</strong> ${err.message}`;
            MazeUI.showToast(err.message, 'error', 5000);
        } finally {
            el.newMazeBtn.disabled = false;
            el.runCompareBtn.disabled = false;
        }
    }

    async function runComparison() {
        if (!state.maze) {
            await generateAndCompare();
            return;
        }
        stopAllRaces();
        renderMazeAcrossCanvases(state.maze);
        el.runCompareBtn.disabled = true;
        SoundFX.solveStart();

        try {
            const cmp = await MazeAPI.compare(state.maze.grid, state.maze.start, state.maze.end);
            state.comparison = cmp;
            MazeUI.checkBackendHealth();

            // Update global stats counters
            MazeUI.animateCounter(el.statGen, cmp.totalMazesGenerated);
            MazeUI.animateCounter(el.statSolved, cmp.totalMazesSolved);
            MazeUI.animateCounter(el.statTotal, cmp.totalComparisons);

            // Update winner strip
            el.fastestWinner.textContent = cmp.fastestAlgorithm;
            el.fewestWinner.textContent = cmp.fewestNodesAlgorithm;
            el.shortestWinner.textContent = cmp.shortestPathAlgorithm;

            renderSummaryTable(cmp);
            renderInsight(cmp);
            drawAllCharts(cmp.results);
            startSynchronizedRace(cmp.results);
            el.replayRaceBtn.disabled = false;
        } catch (err) {
            SoundFX.error();
            el.insightBanner.innerHTML = `<strong style="color:#fda4af">Backend Connection Error:</strong> ${err.message}`;
            MazeUI.showToast(err.message, 'error', 5000);
        } finally {
            el.runCompareBtn.disabled = false;
        }
    }

    function startSynchronizedRace(results) {
        stopAllRaces();
        state.raceRunning = true;

        results.forEach(res => {
            const k = keyOf(res.algorithm);
            const r = renderers[k];
            const anim = animators[k];
            anim.setSpeed(state.speed);
            r.clearOverlay();
            r.draw();

            const visited = res.visitedCells || [];
            const solution = res.solutionPath || [];
            let vIdx = 0;
            let sIdx = 0;
            let phase = 'visit';

            const statusEl = document.getElementById(`raceStatus-${k}`);
            const visEl = document.getElementById(`raceVisited-${k}`);
            const pathEl = document.getElementById(`racePath-${k}`);
            const timeEl = document.getElementById(`raceTime-${k}`);

            statusEl.textContent = 'RACING';
            statusEl.className = 'algo-badge amber';
            timeEl.textContent = `${res.executionTimeMs.toFixed(3)} ms`;

            anim.onFrameComplete = () => {
                r.visitedHead = null;
                r.draw();
                statusEl.textContent = res.found ? (res.optimal ? 'OPTIMAL ✔' : 'SOLVED') : 'FAILED';
                statusEl.className = res.found
                    ? (res.optimal ? 'algo-badge green' : 'algo-badge purple')
                    : 'algo-badge red';
                visEl.textContent = String(res.visitedCount);
                pathEl.textContent = String(res.pathLength);
                updatePauseBtn();

                // Play completion sound once all 3 finish
                const stillRunning = Object.values(animators).some(a => a.isActive());
                if (!stillRunning) {
                    SoundFX.complete();
                    MazeUI.showToast('Algorithm Race finished! Check the comparison charts below.', 'success');
                }
            };

            anim.start(() => {
                if (phase === 'visit') {
                    const batch = anim.getBatchSize(Math.max(visited.length, 60));
                    for (let i = 0; i < batch && vIdx < visited.length; i++, vIdx++) {
                        const c = visited[vIdx];
                        r.visitedSet.add(r.key(c.row, c.col));
                        r.visitedHead = c;
                    }
                    visEl.textContent = String(vIdx);
                    if (vIdx >= visited.length) {
                        r.visitedHead = null;
                        phase = 'solution';
                    }
                } else {
                    const solBatch = state.speed === 'fast' ? 2 : 1;
                    for (let i = 0; i < solBatch && sIdx < solution.length; i++, sIdx++) {
                        r.solutionList.push(solution[sIdx]);
                    }
                    pathEl.textContent = String(Math.max(0, sIdx - 1));
                }
                r.draw();
                return phase === 'visit' || sIdx < solution.length;
            });
        });

        updatePauseBtn();
    }

    function renderSummaryTable(cmp) {
        const rows = cmp.results.map(res => {
            const isFastest = res.algorithm === cmp.fastestAlgorithm;
            const isFewest = res.algorithm === cmp.fewestNodesAlgorithm;
            const badgeClass = res.algorithm === 'BFS' ? 'cyan' : res.algorithm === 'DFS' ? 'purple' : 'green';
            const statusClass = res.found ? 'green' : 'red';
            return `
                <tr>
                    <td>
                        <span class="algo-badge ${badgeClass}">${res.algorithm}</span>
                        ${isFastest ? ' <span title="Fastest Execution">⚡</span>' : ''}
                        ${isFewest ? ' <span title="Fewest Visited Nodes">🎯</span>' : ''}
                    </td>
                    <td><span class="algo-badge ${statusClass}">${res.status}</span></td>
                    <td style="font-family:var(--font-mono)">${res.executionTimeMs.toFixed(4)} ms</td>
                    <td style="font-family:var(--font-mono)">${res.visitedCount.toLocaleString()}</td>
                    <td style="font-family:var(--font-mono)">${res.pathLength}</td>
                    <td>${res.optimal ? '<span class="algo-badge green">Optimal</span>' : '<span class="algo-badge amber">Non-Optimal</span>'}</td>
                </tr>
            `;
        }).join('');
        el.tableBody.innerHTML = rows;
    }

    function renderInsight(cmp) {
        const bfs = cmp.results.find(r => r.algorithm === 'BFS');
        const dfs = cmp.results.find(r => r.algorithm === 'DFS');
        const astar = cmp.results.find(r => r.algorithm === 'A*');

        if (!bfs || !dfs || !astar) return;

        const savedVsBfs = bfs.visitedCount - astar.visitedCount;
        const pctSaved = bfs.visitedCount > 0 ? Math.round((savedVsBfs / bfs.visitedCount) * 100) : 0;
        const pathDiff = dfs.pathLength - bfs.pathLength;

        let msg = `<strong>AI Analysis:</strong> On this ${cmp.rows}×${cmp.cols} maze, `;
        if (savedVsBfs > 0) {
            msg += `<strong>A*</strong> used its Manhattan heuristic to explore <strong>${savedVsBfs} fewer nodes (${pctSaved}% reduction)</strong> than BFS while still guaranteeing the optimal path of <strong>${bfs.pathLength} steps</strong>. `;
        } else {
            msg += `<strong>BFS</strong> and <strong>A*</strong> both found the exact optimal path of <strong>${bfs.pathLength} steps</strong>. `;
        }

        if (pathDiff > 0) {
            msg += `Meanwhile, <strong>DFS</strong> returned a path that was <strong>${pathDiff} steps longer</strong> (${dfs.pathLength} steps) because DFS does not guarantee shortest paths when loops exist!`;
        } else {
            msg += `Tip: Try switching layout to <strong>Braided (Loops)</strong> or <strong>Open Chambers</strong> to see DFS take longer detours and A* dramatically outperform BFS!`;
        }

        el.insightBanner.innerHTML = msg;
    }

    /* ============================================================
       Crisp Neon Bar Charts Drawn Directly on HTML5 Canvas
       ============================================================ */
    function drawBarChart(canvas, data, unit, decimals = 0) {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = canvas.parentElement.clientWidth - 40;
        const cssH = 220;
        canvas.width = Math.max(220, cssW) * dpr;
        canvas.height = cssH * dpr;
        canvas.style.width = `${Math.max(220, cssW)}px`;
        canvas.style.height = `${cssH}px`;

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const w = Math.max(220, cssW);
        const h = cssH;
        const padTop = 34;
        const padBottom = 38;
        const padLeft = 18;
        const padRight = 18;
        const plotW = w - padLeft - padRight;
        const plotH = h - padTop - padBottom;

        ctx.clearRect(0, 0, w, h);

        // Subtle horizontal grid lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padTop + (plotH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padLeft, y);
            ctx.lineTo(w - padRight, y);
            ctx.stroke();
        }

        const maxVal = Math.max(...data.map(d => d.value), 0.0001);
        const barSlot = plotW / data.length;
        const barW = Math.min(68, barSlot * 0.56);

        data.forEach((item, idx) => {
            const cx = padLeft + barSlot * idx + barSlot / 2;
            const ratio = Math.max(0.03, item.value / maxVal);
            const barH = ratio * plotH;
            const x = cx - barW / 2;
            const y = padTop + plotH - barH;

            // Bar gradient with glow
            const grad = ctx.createLinearGradient(0, y, 0, y + barH);
            grad.addColorStop(0, item.color);
            grad.addColorStop(1, item.colorEnd);

            ctx.save();
            ctx.shadowColor = item.color;
            ctx.shadowBlur = 14;
            ctx.fillStyle = grad;
            roundRect(ctx, x, y, barW, barH, 8);
            ctx.fill();
            ctx.restore();

            // Value label on top
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            const formatted = decimals > 0 ? item.value.toFixed(decimals) : Math.round(item.value).toLocaleString();
            ctx.fillText(`${formatted}${unit}`, cx, y - 9);

            // Algorithm label below
            ctx.fillStyle = item.color;
            ctx.font = '700 13px Orbitron, sans-serif';
            ctx.fillText(item.label, cx, h - 12);
        });
    }

    function roundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, 0);
        ctx.arcTo(x, y + h, x, y, 0);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function drawAllCharts(results) {
        const palette = {
            BFS: { color: '#00f5ff', colorEnd: 'rgba(0, 245, 255, 0.22)' },
            DFS: { color: '#a855f7', colorEnd: 'rgba(168, 85, 247, 0.22)' },
            'A*': { color: '#10b981', colorEnd: 'rgba(16, 185, 129, 0.22)' }
        };

        drawBarChart(
            el.chartVisited,
            results.map(r => ({ label: r.algorithm, value: r.visitedCount, ...palette[r.algorithm] })),
            '',
            0
        );

        drawBarChart(
            el.chartTime,
            results.map(r => ({ label: r.algorithm, value: r.executionTimeMs, ...palette[r.algorithm] })),
            'ms',
            3
        );

        drawBarChart(
            el.chartPath,
            results.map(r => ({ label: r.algorithm, value: r.pathLength, ...palette[r.algorithm] })),
            '',
            0
        );
    }

    function bindEvents() {
        el.newMazeBtn.addEventListener('click', generateAndCompare);
        el.runCompareBtn.addEventListener('click', runComparison);
        el.replayRaceBtn.addEventListener('click', () => {
            if (state.comparison) {
                SoundFX.solveStart();
                startSynchronizedRace(state.comparison.results);
            }
        });

        el.useCurrentBtn.addEventListener('click', () => {
            const saved = MazeUI.loadCurrentMaze();
            if (!saved) {
                MazeUI.showToast('No saved maze found. Generating a new maze instead!', 'warning');
                generateAndCompare();
                return;
            }
            el.sizeSelect.value = String(saved.rows);
            el.layoutSelect.value = saved.layout || 'classic';
            renderMazeAcrossCanvases(saved);
            runComparison();
        });

        el.pauseRaceBtn.addEventListener('click', () => {
            SoundFX.click();
            const paused = Object.values(animators).some(a => a.isPaused());
            Object.values(animators).forEach(a => {
                if (paused) a.resume();
                else a.pause();
            });
            updatePauseBtn();
        });

        document.querySelectorAll('[data-race-speed]').forEach(btn => {
            btn.addEventListener('click', () => {
                SoundFX.click();
                document.querySelectorAll('[data-race-speed]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.speed = btn.dataset.raceSpeed;
                Object.values(animators).forEach(a => a.setSpeed(state.speed));
            });
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                ['BFS', 'DFS', 'ASTAR'].forEach(k => {
                    renderers[k].resize(360);
                    renderers[k].draw();
                });
                if (state.comparison) {
                    drawAllCharts(state.comparison.results);
                }
            }, 160);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        cacheElements();
        ['BFS', 'DFS', 'ASTAR'].forEach(k => {
            renderers[k] = new MazeCanvasRenderer(document.getElementById(`raceCanvas-${k}`), {
                maxSize: 360,
                showGridLines: false
            });
            animators[k] = new MazeAnimator();
        });

        bindEvents();

        // Automatically reuse the maze from Maze Dashboard if available, else generate a braided 15x15 maze!
        const saved = MazeUI.loadCurrentMaze();
        if (saved && saved.grid) {
            el.sizeSelect.value = [10, 15, 20, 30].includes(saved.rows) ? String(saved.rows) : '15';
            el.layoutSelect.value = saved.layout || 'classic';
            renderMazeAcrossCanvases(saved);
            runComparison();
        } else {
            el.layoutSelect.value = 'braided';
            generateAndCompare();
        }
    });
})();
