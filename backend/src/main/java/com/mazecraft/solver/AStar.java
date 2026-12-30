package com.mazecraft.solver;

import com.mazecraft.model.Cell;
import com.mazecraft.model.MazeResponse;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import org.springframework.stereotype.Component;

/**
 * A* (A-Star) intelligent maze solver.
 * Minimizes f(n) = g(n) + h(n), where g(n) is the cost from start and h(n) is
 * the admissible Manhattan distance heuristic to the destination.
 */
@Component("astarSolver")
public class AStar implements MazeSolver {

    private static final int[][] DIRS = {
            {0, 1}, {1, 0}, {0, -1}, {-1, 0}
    };

    private static class Node {
        final Cell cell;
        final int gScore;
        final int hScore;
        final int fScore;
        final long order;

        Node(Cell cell, int gScore, int hScore, long order) {
            this.cell = cell;
            this.gScore = gScore;
            this.hScore = hScore;
            this.fScore = gScore + hScore;
            this.order = order;
        }
    }

    @Override
    public String getName() {
        return "A*";
    }

    @Override
    public MazeResponse solve(int[][] grid, Cell start, Cell end) {
        int rows = grid.length;
        int cols = grid[0].length;

        int[][] bestG = new int[rows][cols];
        for (int[] row : bestG) {
            Arrays.fill(row, Integer.MAX_VALUE);
        }

        boolean[][] closed = new boolean[rows][cols];
        Cell[][] parent = new Cell[rows][cols];
        List<Cell> visitedOrder = new ArrayList<>();

        // Prefer lowest f-score, then lowest h-score (closer to goal), then FIFO tie-breaker
        PriorityQueue<Node> openSet = new PriorityQueue<>(
                Comparator.comparingInt((Node n) -> n.fScore)
                        .thenComparingInt(n -> n.hScore)
                        .thenComparingLong(n -> n.order)
        );

        long startNanos = System.nanoTime();
        long sequence = 0;

        bestG[start.getRow()][start.getCol()] = 0;
        openSet.offer(new Node(start, 0, start.manhattanDistanceTo(end), sequence++));
        boolean found = false;

        while (!openSet.isEmpty()) {
            Node current = openSet.poll();
            int r = current.cell.getRow();
            int c = current.cell.getCol();

            if (closed[r][c]) {
                continue;
            }

            closed[r][c] = true;
            visitedOrder.add(current.cell);

            if (current.cell.equals(end)) {
                found = true;
                break;
            }

            for (int[] dir : DIRS) {
                int nr = r + dir[0];
                int nc = c + dir[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols
                        && !closed[nr][nc] && grid[nr][nc] == 0) {
                    int tentativeG = current.gScore + 1;
                    if (tentativeG < bestG[nr][nc]) {
                        bestG[nr][nc] = tentativeG;
                        parent[nr][nc] = current.cell;
                        Cell next = new Cell(nr, nc);
                        openSet.offer(new Node(next, tentativeG, next.manhattanDistanceTo(end), sequence++));
                    }
                }
            }
        }

        List<Cell> path = found ? BFS.reconstructPath(parent, start, end) : Collections.emptyList();
        long elapsedNanos = System.nanoTime() - startNanos;

        return BFS.buildResponse(getName(), rows, cols, start, end, visitedOrder, path, found, found, elapsedNanos);
    }
}
