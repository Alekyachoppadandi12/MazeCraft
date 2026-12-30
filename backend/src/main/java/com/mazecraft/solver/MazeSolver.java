package com.mazecraft.solver;

import com.mazecraft.model.Cell;
import com.mazecraft.model.MazeResponse;

/**
 * Common interface for all intelligent maze-solving algorithms.
 */
public interface MazeSolver {

    /**
     * Returns the display name of the algorithm (e.g., "BFS", "DFS", "A*").
     */
    String getName();

    /**
     * Solves the given maze grid from start to end and returns full metrics
     * including visited exploration order, final path, and execution timing.
     */
    MazeResponse solve(int[][] grid, Cell start, Cell end);
}
