package com.mazecraft.solver;

import com.mazecraft.model.Cell;
import com.mazecraft.model.MazeResponse;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Depth-First Search (DFS) maze solver.
 * Uses an explicit stack (iterative DFS) to plunge down corridors before
 * backtracking. Does not guarantee the shortest path when loops exist.
 */
@Component("dfsSolver")
public class DFS implements MazeSolver {

    // Pushed in reverse order so the stack explores Down, Right, Left, Up naturally.
    private static final int[][] DIRS = {
            {-1, 0}, {0, -1}, {0, 1}, {1, 0}
    };

    @Override
    public String getName() {
        return "DFS";
    }

    @Override
    public MazeResponse solve(int[][] grid, Cell start, Cell end) {
        int rows = grid.length;
        int cols = grid[0].length;

        boolean[][] visited = new boolean[rows][cols];
        Cell[][] parent = new Cell[rows][cols];
        List<Cell> visitedOrder = new ArrayList<>();
        Deque<Cell> stack = new ArrayDeque<>();

        long startNanos = System.nanoTime();

        stack.push(start);
        boolean found = false;

        while (!stack.isEmpty()) {
            Cell current = stack.pop();
            int r = current.getRow();
            int c = current.getCol();

            if (visited[r][c]) {
                continue;
            }

            visited[r][c] = true;
            visitedOrder.add(current);

            if (current.equals(end)) {
                found = true;
                break;
            }

            for (int[] dir : DIRS) {
                int nr = r + dir[0];
                int nc = c + dir[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols
                        && !visited[nr][nc] && grid[nr][nc] == 0) {
                    if (parent[nr][nc] == null && !(nr == start.getRow() && nc == start.getCol())) {
                        parent[nr][nc] = current;
                    }
                    stack.push(new Cell(nr, nc));
                }
            }
        }

        List<Cell> path = found ? BFS.reconstructPath(parent, start, end) : Collections.emptyList();
        long elapsedNanos = System.nanoTime() - startNanos;

        // DFS does not inherently guarantee optimality (MazeService compares actual length in /compare).
        return BFS.buildResponse(getName(), rows, cols, start, end, visitedOrder, path, found, false, elapsedNanos);
    }
}
