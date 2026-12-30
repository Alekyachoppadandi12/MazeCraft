package com.mazecraft.service;

import com.mazecraft.generator.MazeGenerator;
import com.mazecraft.generator.MazeGenerator.GeneratedMaze;
import com.mazecraft.model.Cell;
import com.mazecraft.model.ComparisonResponse;
import com.mazecraft.model.MazeRequest;
import com.mazecraft.model.MazeResponse;
import com.mazecraft.model.StatsResponse;
import com.mazecraft.solver.AStar;
import com.mazecraft.solver.BFS;
import com.mazecraft.solver.DFS;
import com.mazecraft.solver.MazeSolver;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.stereotype.Service;

/**
 * Core service orchestrating maze generation, solving, comparison, validation,
 * and live thread-safe application statistics.
 */
@Service
public class MazeService {

    private final MazeGenerator mazeGenerator;
    private final BFS bfsSolver;
    private final DFS dfsSolver;
    private final AStar aStarSolver;
    private final Map<String, MazeSolver> solverRegistry;

    private final AtomicLong totalMazesGenerated = new AtomicLong(0);
    private final AtomicLong totalMazesSolved = new AtomicLong(0);
    private final AtomicLong totalComparisons = new AtomicLong(0);

    private volatile String lastAlgorithm = "None";
    private volatile Integer lastVisitedNodes = 0;
    private volatile Integer lastPathLength = 0;
    private volatile Double lastExecutionTimeMs = 0.0;
    private volatile MazeResponse lastGeneratedMaze;

    public MazeService(MazeGenerator mazeGenerator, BFS bfsSolver, DFS dfsSolver, AStar aStarSolver) {
        this.mazeGenerator = mazeGenerator;
        this.bfsSolver = bfsSolver;
        this.dfsSolver = dfsSolver;
        this.aStarSolver = aStarSolver;
        this.solverRegistry = Map.of(
                "BFS", bfsSolver,
                "DFS", dfsSolver,
                "ASTAR", aStarSolver,
                "A*", aStarSolver,
                "A-STAR", aStarSolver
        );
    }

    /**
     * Generates a new random maze and updates generation statistics.
     */
    public MazeResponse generateMaze(MazeRequest request) {
        int rows = (request != null && request.getRows() != null) ? request.getRows() : 15;
        int cols = (request != null && request.getCols() != null) ? request.getCols() : 15;
        String layout = (request != null) ? request.getLayout() : "classic";

        GeneratedMaze maze = mazeGenerator.generate(rows, cols, layout);
        long generatedCount = totalMazesGenerated.incrementAndGet();

        MazeResponse response = new MazeResponse();
        response.setGrid(maze.getGrid());
        response.setRows(maze.getRows());
        response.setCols(maze.getCols());
        response.setStart(maze.getStart());
        response.setEnd(maze.getEnd());
        response.setLayout(maze.getLayout());
        response.setGenerationOrder(maze.getGenerationOrder());
        response.setStatus("SUCCESS");
        response.setMessage("Generated a " + rows + "x" + cols + " " + maze.getLayout() + " maze.");
        response.setTotalMazesGenerated(generatedCount);
        response.setTotalMazesSolved(totalMazesSolved.get());
        response.setTotalComparisons(totalComparisons.get());

        this.lastGeneratedMaze = response;
        return response;
    }

    /**
     * Solves a provided maze using the requested algorithm (BFS, DFS, or A*).
     */
    public MazeResponse solveMaze(MazeRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body cannot be empty.");
        }

        int[][] grid = validateGrid(request.getGrid());
        Cell start = resolveCell(request.getStart(), 1, 1, grid, "start");
        Cell end = resolveCell(request.getEnd(), grid.length - 2, grid[0].length - 2, grid, "end");
        MazeSolver solver = resolveSolver(request.getAlgorithm());

        MazeResponse response = solver.solve(grid, start, end);
        long solvedCount = totalMazesSolved.incrementAndGet();

        this.lastAlgorithm = response.getAlgorithm();
        this.lastVisitedNodes = response.getVisitedCount();
        this.lastPathLength = response.getPathLength();
        this.lastExecutionTimeMs = response.getExecutionTimeMs();

        response.setTotalMazesGenerated(totalMazesGenerated.get());
        response.setTotalMazesSolved(solvedCount);
        response.setTotalComparisons(totalComparisons.get());
        return response;
    }

    /**
     * Runs BFS, DFS, and A* sequentially on the exact same maze and computes winners.
     */
    public ComparisonResponse compareAlgorithms(MazeRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body cannot be empty.");
        }

        int[][] grid = validateGrid(request.getGrid());
        Cell start = resolveCell(request.getStart(), 1, 1, grid, "start");
        Cell end = resolveCell(request.getEnd(), grid.length - 2, grid[0].length - 2, grid, "end");

        List<MazeSolver> solvers = List.of(bfsSolver, dfsSolver, aStarSolver);
        List<MazeResponse> results = new ArrayList<>();

        for (MazeSolver solver : solvers) {
            MazeResponse result = solver.solve(grid, start, end);
            results.add(result);
        }

        int optimalPathLength = results.stream()
                .filter(r -> Boolean.TRUE.equals(r.getFound()))
                .mapToInt(MazeResponse::getPathLength)
                .min()
                .orElse(0);

        // Accurately mark whether DFS also happened to match the shortest path on this maze
        for (MazeResponse r : results) {
            if (Boolean.TRUE.equals(r.getFound())) {
                r.setOptimal(r.getPathLength() == optimalPathLength);
            }
        }

        String fastest = results.stream()
                .filter(r -> Boolean.TRUE.equals(r.getFound()))
                .min(Comparator.comparingLong(MazeResponse::getExecutionTimeNanos))
                .map(MazeResponse::getAlgorithm)
                .orElse("N/A");

        String fewestNodes = results.stream()
                .filter(r -> Boolean.TRUE.equals(r.getFound()))
                .min(Comparator.comparingInt(MazeResponse::getVisitedCount))
                .map(MazeResponse::getAlgorithm)
                .orElse("N/A");

        String shortestPath = results.stream()
                .filter(r -> Boolean.TRUE.equals(r.getFound()) && r.getPathLength() == optimalPathLength)
                .map(MazeResponse::getAlgorithm)
                .reduce((a, b) -> a + ", " + b)
                .orElse("N/A");

        long compCount = totalComparisons.incrementAndGet();
        long solvedCount = totalMazesSolved.addAndGet(results.size());

        MazeResponse aStarResult = results.get(2);
        this.lastAlgorithm = "Comparison (BFS / DFS / A*)";
        this.lastVisitedNodes = aStarResult.getVisitedCount();
        this.lastPathLength = aStarResult.getPathLength();
        this.lastExecutionTimeMs = aStarResult.getExecutionTimeMs();

        ComparisonResponse comparison = new ComparisonResponse();
        comparison.setRows(grid.length);
        comparison.setCols(grid[0].length);
        comparison.setStart(start);
        comparison.setEnd(end);
        comparison.setResults(results);
        comparison.setFastestAlgorithm(fastest);
        comparison.setFewestNodesAlgorithm(fewestNodes);
        comparison.setShortestPathAlgorithm(shortestPath);
        comparison.setOptimalPathLength(optimalPathLength);
        comparison.setTotalMazesGenerated(totalMazesGenerated.get());
        comparison.setTotalMazesSolved(solvedCount);
        comparison.setTotalComparisons(compCount);
        return comparison;
    }

    public StatsResponse getStats() {
        return new StatsResponse(
                totalMazesGenerated.get(),
                totalMazesSolved.get(),
                totalComparisons.get(),
                lastAlgorithm,
                lastVisitedNodes,
                lastPathLength,
                lastExecutionTimeMs
        );
    }

    public MazeResponse getLatestMaze() {
        return lastGeneratedMaze;
    }

    private MazeSolver resolveSolver(String rawAlgorithm) {
        if (rawAlgorithm == null || rawAlgorithm.isBlank()) {
            throw new IllegalArgumentException("Algorithm is required. Choose BFS, DFS, or A*.");
        }
        String key = rawAlgorithm.trim().toUpperCase();
        MazeSolver solver = solverRegistry.get(key);
        if (solver == null) {
            throw new IllegalArgumentException("Unsupported algorithm '" + rawAlgorithm + "'. Choose BFS, DFS, or A*.");
        }
        return solver;
    }

    private int[][] validateGrid(int[][] grid) {
        if (grid == null || grid.length < 5 || grid.length > 60) {
            throw new IllegalArgumentException("Grid must be provided with row count between 5 and 60.");
        }
        int cols = grid[0] != null ? grid[0].length : 0;
        if (cols < 5 || cols > 60) {
            throw new IllegalArgumentException("Grid column count must be between 5 and 60.");
        }
        int[][] copy = new int[grid.length][cols];
        for (int r = 0; r < grid.length; r++) {
            if (grid[r] == null || grid[r].length != cols) {
                throw new IllegalArgumentException("Grid must be rectangular; row " + r + " has mismatched length.");
            }
            for (int c = 0; c < cols; c++) {
                int val = grid[r][c];
                if (val != 0 && val != 1) {
                    throw new IllegalArgumentException("Grid cells must contain only 0 (path) or 1 (wall).");
                }
                copy[r][c] = val;
            }
        }
        return copy;
    }

    private Cell resolveCell(Cell provided, int defaultRow, int defaultCol, int[][] grid, String label) {
        Cell cell = (provided != null) ? provided : new Cell(defaultRow, defaultCol);
        int rows = grid.length;
        int cols = grid[0].length;
        if (cell.getRow() < 0 || cell.getRow() >= rows || cell.getCol() < 0 || cell.getCol() >= cols) {
            throw new IllegalArgumentException("Invalid " + label + " cell coordinates: " + cell);
        }
        if (grid[cell.getRow()][cell.getCol()] == 1) {
            throw new IllegalArgumentException("The " + label + " cell " + cell + " cannot be inside a wall.");
        }
        return cell;
    }
}
