package com.mazecraft.model;

import java.time.Instant;
import java.util.List;

/**
 * Response payload returned when comparing BFS, DFS, and A* on the same maze.
 */
public class ComparisonResponse {

    private int rows;
    private int cols;
    private Cell start;
    private Cell end;
    private List<MazeResponse> results;

    private String fastestAlgorithm;
    private String fewestNodesAlgorithm;
    private String shortestPathAlgorithm;
    private int optimalPathLength;

    private long totalMazesGenerated;
    private long totalMazesSolved;
    private long totalComparisons;
    private String timestamp;

    public ComparisonResponse() {
        this.timestamp = Instant.now().toString();
    }

    public int getRows() {
        return rows;
    }

    public void setRows(int rows) {
        this.rows = rows;
    }

    public int getCols() {
        return cols;
    }

    public void setCols(int cols) {
        this.cols = cols;
    }

    public Cell getStart() {
        return start;
    }

    public void setStart(Cell start) {
        this.start = start;
    }

    public Cell getEnd() {
        return end;
    }

    public void setEnd(Cell end) {
        this.end = end;
    }

    public List<MazeResponse> getResults() {
        return results;
    }

    public void setResults(List<MazeResponse> results) {
        this.results = results;
    }

    public String getFastestAlgorithm() {
        return fastestAlgorithm;
    }

    public void setFastestAlgorithm(String fastestAlgorithm) {
        this.fastestAlgorithm = fastestAlgorithm;
    }

    public String getFewestNodesAlgorithm() {
        return fewestNodesAlgorithm;
    }

    public void setFewestNodesAlgorithm(String fewestNodesAlgorithm) {
        this.fewestNodesAlgorithm = fewestNodesAlgorithm;
    }

    public String getShortestPathAlgorithm() {
        return shortestPathAlgorithm;
    }

    public void setShortestPathAlgorithm(String shortestPathAlgorithm) {
        this.shortestPathAlgorithm = shortestPathAlgorithm;
    }

    public int getOptimalPathLength() {
        return optimalPathLength;
    }

    public void setOptimalPathLength(int optimalPathLength) {
        this.optimalPathLength = optimalPathLength;
    }

    public long getTotalMazesGenerated() {
        return totalMazesGenerated;
    }

    public void setTotalMazesGenerated(long totalMazesGenerated) {
        this.totalMazesGenerated = totalMazesGenerated;
    }

    public long getTotalMazesSolved() {
        return totalMazesSolved;
    }

    public void setTotalMazesSolved(long totalMazesSolved) {
        this.totalMazesSolved = totalMazesSolved;
    }

    public long getTotalComparisons() {
        return totalComparisons;
    }

    public void setTotalComparisons(long totalComparisons) {
        this.totalComparisons = totalComparisons;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }
}
