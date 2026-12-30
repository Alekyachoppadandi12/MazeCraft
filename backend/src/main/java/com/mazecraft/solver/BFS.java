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
 * Breadth-First Search (BFS) maze solver.
 * Explores the maze level by level using a FIFO queue, guaranteeing the
 * shortest path in an unweighted grid maze.
 */
@Component("bfsSolver")
public class BFS implements MazeSolver {

    private static final int[][] DIRS = {
            {0, 1}, {1, 0}, {0, -1}, {-1, 0}
    };

    @Override
    public String getName() {
        return "BFS";
    }

    @Override
    public MazeResponse solve(int[][] grid, Cell start, Cell end) {
        int rows = grid.length;
        int cols = grid[0].length;

        boolean[][] visited = new boolean[rows][cols];
        Cell[][] parent = new Cell[rows][cols];
        List<Cell> visitedOrder = new ArrayList<>();
        Deque<Cell> queue = new ArrayDeque<>();

        long startNanos = System.nanoTime();

        queue.offer(start);
        visited[start.getRow()][start.getCol()] = true;
        boolean found = false;

        while (!queue.isEmpty()) {
            Cell current = queue.poll();
            visitedOrder.add(current);

            if (current.equals(end)) {
                found = true;
                break;
            }

            for (int[] dir : DIRS) {
                int nr = current.getRow() + dir[0];
                int nc = current.getCol() + dir[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols
                        && !visited[nr][nc] && grid[nr][nc] == 0) {
                    visited[nr][nc] = true;
                    parent[nr][nc] = current;
                    queue.offer(new Cell(nr, nc));
                }
            }
        }

        List<Cell> path = found ? reconstructPath(parent, start, end) : Collections.emptyList();
        long elapsedNanos = System.nanoTime() - startNanos;

        return buildResponse(getName(), rows, cols, start, end, visitedOrder, path, found, found, elapsedNanos);
    }

    static List<Cell> reconstructPath(Cell[][] parent, Cell start, Cell end) {
        List<Cell> path = new ArrayList<>();
        Cell curr = end;
        while (curr != null) {
            path.add(curr);
            if (curr.equals(start)) {
                break;
            }
            curr = parent[curr.getRow()][curr.getCol()];
        }
        Collections.reverse(path);
        return path;
    }

    static MazeResponse buildResponse(String algorithm, int rows, int cols,
                                      Cell start, Cell end,
                                      List<Cell> visitedOrder, List<Cell> path,
                                      boolean found, boolean optimal, long elapsedNanos) {
        MazeResponse response = new MazeResponse();
        response.setAlgorithm(algorithm);
        response.setRows(rows);
        response.setCols(cols);
        response.setStart(start);
        response.setEnd(end);
        response.setVisitedCells(visitedOrder);
        response.setSolutionPath(path);
        response.setVisitedCount(visitedOrder.size());
        response.setPathLength(found ? Math.max(0, path.size() - 1) : 0);
        response.setExecutionTimeNanos(elapsedNanos);
        response.setExecutionTimeMs(Math.round((elapsedNanos / 1_000_000.0) * 10000.0) / 10000.0);
        response.setFound(found);
        response.setOptimal(optimal);
        response.setStatus(found ? "SUCCESS" : "FAILED");
        response.setMessage(found
                ? algorithm + " found a valid path of " + response.getPathLength()
                  + " steps after exploring " + response.getVisitedCount() + " cells."
                : algorithm + " could not find a path from start to destination.");
        return response;
    }
}
