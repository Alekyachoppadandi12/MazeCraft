package com.mazecraft.generator;

import com.mazecraft.model.Cell;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Procedural maze generator using iterative Randomized Depth-First Search
 * (Recursive Backtracker). Supports odd and even grid sizes as well as
 * multiple layout styles ("classic", "braided", "chambers").
 *
 * Grid encoding:
 *   0 = open path
 *   1 = wall
 */
@Component
public class MazeGenerator {

    private static final int PATH = 0;
    private static final int WALL = 1;

    private static final int[][] CARVE_DIRS = {
            {-2, 0}, {2, 0}, {0, -2}, {0, 2}
    };

    private static final int[][] STEP_DIRS = {
            {-1, 0}, {1, 0}, {0, -1}, {0, 1}
    };

    private final Random random = new Random();

    /**
     * Value object containing the generated maze and its carving order.
     */
    public static class GeneratedMaze {
        private final int[][] grid;
        private final int rows;
        private final int cols;
        private final Cell start;
        private final Cell end;
        private final String layout;
        private final List<Cell> generationOrder;

        public GeneratedMaze(int[][] grid, int rows, int cols, Cell start, Cell end,
                             String layout, List<Cell> generationOrder) {
            this.grid = grid;
            this.rows = rows;
            this.cols = cols;
            this.start = start;
            this.end = end;
            this.layout = layout;
            this.generationOrder = generationOrder;
        }

        public int[][] getGrid() { return grid; }
        public int getRows() { return rows; }
        public int getCols() { return cols; }
        public Cell getStart() { return start; }
        public Cell getEnd() { return end; }
        public String getLayout() { return layout; }
        public List<Cell> getGenerationOrder() { return generationOrder; }
    }

    /**
     * Generates a random, guaranteed-solvable maze of the requested dimensions.
     */
    public GeneratedMaze generate(int rows, int cols, String rawLayout) {
        if (rows < 5 || cols < 5 || rows > 60 || cols > 60) {
            throw new IllegalArgumentException("Maze dimensions must be between 5x5 and 60x60.");
        }

        String layout = normalizeLayout(rawLayout);
        int[][] grid = new int[rows][cols];
        for (int r = 0; r < rows; r++) {
            Arrays.fill(grid[r], WALL);
        }

        List<Cell> generationOrder = new ArrayList<>();
        Set<Cell> recorded = new HashSet<>();

        Cell start = new Cell(1, 1);
        Cell end = new Cell(rows - 2, cols - 2);

        // Step 1: Iterative Randomized DFS carving in 2-cell jumps
        Deque<Cell> stack = new ArrayDeque<>();
        carve(grid, start.getRow(), start.getCol(), generationOrder, recorded);
        stack.push(start);

        while (!stack.isEmpty()) {
            Cell current = stack.peek();
            List<int[]> shuffledDirs = new ArrayList<>(Arrays.asList(CARVE_DIRS));
            Collections.shuffle(shuffledDirs, random);

            boolean carvedNext = false;
            for (int[] dir : shuffledDirs) {
                int nr = current.getRow() + dir[0];
                int nc = current.getCol() + dir[1];
                int wr = current.getRow() + dir[0] / 2;
                int wc = current.getCol() + dir[1] / 2;

                if (isInterior(nr, nc, rows, cols) && grid[nr][nc] == WALL) {
                    carve(grid, wr, wc, generationOrder, recorded);
                    carve(grid, nr, nc, generationOrder, recorded);
                    stack.push(new Cell(nr, nc));
                    carvedNext = true;
                    break;
                }
            }

            if (!carvedNext) {
                stack.pop();
            }
        }

        // Step 2: Handle even dimensions gracefully so borders look balanced
        // and the destination cell is cleanly woven into the maze corridors.
        if (rows % 2 == 0) {
            for (int c = 1; c < cols - 1; c += 2) {
                if (random.nextDouble() < 0.45) {
                    carve(grid, rows - 2, c, generationOrder, recorded);
                }
            }
        }
        if (cols % 2 == 0) {
            for (int r = 1; r < rows - 1; r += 2) {
                if (random.nextDouble() < 0.45) {
                    carve(grid, r, cols - 2, generationOrder, recorded);
                }
            }
        }

        // Ensure end cell is carved and connected to the maze
        carve(grid, end.getRow(), end.getCol(), generationOrder, recorded);
        connectCellToNearestPath(grid, end, generationOrder, recorded);

        // Step 3: Apply optional layout variation for richer algorithm comparisons
        if ("braided".equals(layout)) {
            openDeadEnds(grid, rows, cols, 0.42, generationOrder, recorded);
        } else if ("chambers".equals(layout)) {
            openRandomInteriorWalls(grid, rows, cols, 0.22, generationOrder, recorded);
        }

        // Step 4: Guarantee a valid path exists between start and end
        if (!isReachable(grid, start, end)) {
            carveGuaranteedFallbackCorridor(grid, start, end, generationOrder, recorded);
        }

        // Final safety check on start/end cells
        grid[start.getRow()][start.getCol()] = PATH;
        grid[end.getRow()][end.getCol()] = PATH;

        return new GeneratedMaze(grid, rows, cols, start, end, layout, generationOrder);
    }

    private String normalizeLayout(String rawLayout) {
        if (rawLayout == null || rawLayout.isBlank()) {
            return "classic";
        }
        String normalized = rawLayout.trim().toLowerCase();
        return switch (normalized) {
            case "braided", "loops", "multi" -> "braided";
            case "chambers", "open", "sparse" -> "chambers";
            default -> "classic";
        };
    }

    private void carve(int[][] grid, int r, int c, List<Cell> order, Set<Cell> recorded) {
        grid[r][c] = PATH;
        Cell cell = new Cell(r, c);
        if (recorded.add(cell)) {
            order.add(cell);
        }
    }

    private boolean isInterior(int r, int c, int rows, int cols) {
        return r >= 1 && r < rows - 1 && c >= 1 && c < cols - 1;
    }

    private void connectCellToNearestPath(int[][] grid, Cell target,
                                          List<Cell> order, Set<Cell> recorded) {
        int r = target.getRow();
        int c = target.getCol();
        int rows = grid.length;
        int cols = grid[0].length;

        // Already touching an open path?
        for (int[] dir : STEP_DIRS) {
            int nr = r + dir[0];
            int nc = c + dir[1];
            if (isInterior(nr, nc, rows, cols) && grid[nr][nc] == PATH) {
                return;
            }
        }

        // Connect upward or leftward towards the carved odd lattice
        if (r - 1 >= 1) {
            carve(grid, r - 1, c, order, recorded);
        }
        if (c - 1 >= 1) {
            carve(grid, r, c - 1, order, recorded);
        }
        if (r - 1 >= 1 && c - 1 >= 1 && grid[r - 1][c - 1] == PATH) {
            return;
        }
        if (r - 2 >= 1) {
            carve(grid, r - 2, c, order, recorded);
        }
        if (c - 2 >= 1) {
            carve(grid, r, c - 2, order, recorded);
        }
    }

    /**
     * Removes a fraction of dead-end walls so multiple distinct routes exist.
     * This highlights how BFS and A* guarantee shorter paths than DFS.
     */
    private void openDeadEnds(int[][] grid, int rows, int cols, double probability,
                              List<Cell> order, Set<Cell> recorded) {
        for (int r = 1; r < rows - 1; r++) {
            for (int c = 1; c < cols - 1; c++) {
                if (grid[r][c] != PATH) continue;
                int openNeighbors = countOpenNeighbors(grid, r, c);
                if (openNeighbors == 1 && random.nextDouble() < probability) {
                    List<int[]> candidates = new ArrayList<>();
                    for (int[] dir : STEP_DIRS) {
                        int wr = r + dir[0];
                        int wc = c + dir[1];
                        int br = r + dir[0] * 2;
                        int bc = c + dir[1] * 2;
                        if (isInterior(wr, wc, rows, cols) && isInterior(br, bc, rows, cols)
                                && grid[wr][wc] == WALL && grid[br][bc] == PATH) {
                            candidates.add(new int[]{wr, wc});
                        }
                    }
                    if (!candidates.isEmpty()) {
                        int[] pick = candidates.get(random.nextInt(candidates.size()));
                        carve(grid, pick[0], pick[1], order, recorded);
                    }
                }
            }
        }
    }

    /**
     * Opens random interior connector walls to create open tactical chambers
     * where A*'s Manhattan distance heuristic dramatically reduces explored nodes.
     */
    private void openRandomInteriorWalls(int[][] grid, int rows, int cols, double probability,
                                         List<Cell> order, Set<Cell> recorded) {
        for (int r = 1; r < rows - 1; r++) {
            for (int c = 1; c < cols - 1; c++) {
                if (grid[r][c] != WALL) continue;
                boolean horizontalBridge = grid[r][c - 1] == PATH && grid[r][c + 1] == PATH;
                boolean verticalBridge = grid[r - 1][c] == PATH && grid[r + 1][c] == PATH;
                if ((horizontalBridge || verticalBridge) && random.nextDouble() < probability) {
                    carve(grid, r, c, order, recorded);
                }
            }
        }
    }

    private int countOpenNeighbors(int[][] grid, int r, int c) {
        int count = 0;
        for (int[] dir : STEP_DIRS) {
            int nr = r + dir[0];
            int nc = c + dir[1];
            if (grid[nr][nc] == PATH) {
                count++;
            }
        }
        return count;
    }

    private boolean isReachable(int[][] grid, Cell start, Cell end) {
        int rows = grid.length;
        int cols = grid[0].length;
        boolean[][] visited = new boolean[rows][cols];
        Deque<Cell> queue = new ArrayDeque<>();
        queue.add(start);
        visited[start.getRow()][start.getCol()] = true;

        while (!queue.isEmpty()) {
            Cell curr = queue.poll();
            if (curr.equals(end)) {
                return true;
            }
            for (int[] dir : STEP_DIRS) {
                int nr = curr.getRow() + dir[0];
                int nc = curr.getCol() + dir[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols
                        && !visited[nr][nc] && grid[nr][nc] == PATH) {
                    visited[nr][nc] = true;
                    queue.add(new Cell(nr, nc));
                }
            }
        }
        return false;
    }

    private void carveGuaranteedFallbackCorridor(int[][] grid, Cell start, Cell end,
                                                 List<Cell> order, Set<Cell> recorded) {
        int r = start.getRow();
        int c = start.getCol();
        while (c < end.getCol()) {
            carve(grid, r, c, order, recorded);
            c++;
        }
        while (r < end.getRow()) {
            carve(grid, r, c, order, recorded);
            r++;
        }
        carve(grid, end.getRow(), end.getCol(), order, recorded);
    }
}
