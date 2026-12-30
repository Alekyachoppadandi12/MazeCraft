package com.mazecraft.model;

/**
 * Live backend statistics payload for dashboards and landing page counters.
 */
public class StatsResponse {

    private long totalMazesGenerated;
    private long totalMazesSolved;
    private long totalComparisons;
    private String lastAlgorithm;
    private Integer lastVisitedNodes;
    private Integer lastPathLength;
    private Double lastExecutionTimeMs;

    public StatsResponse() {
    }

    public StatsResponse(long totalMazesGenerated,
                         long totalMazesSolved,
                         long totalComparisons,
                         String lastAlgorithm,
                         Integer lastVisitedNodes,
                         Integer lastPathLength,
                         Double lastExecutionTimeMs) {
        this.totalMazesGenerated = totalMazesGenerated;
        this.totalMazesSolved = totalMazesSolved;
        this.totalComparisons = totalComparisons;
        this.lastAlgorithm = lastAlgorithm;
        this.lastVisitedNodes = lastVisitedNodes;
        this.lastPathLength = lastPathLength;
        this.lastExecutionTimeMs = lastExecutionTimeMs;
    }

    public long getTotalMazesGenerated() {
        return totalMazesGenerated;
    }

    public long getTotalMazesSolved() {
        return totalMazesSolved;
    }

    public long getTotalComparisons() {
        return totalComparisons;
    }

    public String getLastAlgorithm() {
        return lastAlgorithm;
    }

    public Integer getLastVisitedNodes() {
        return lastVisitedNodes;
    }

    public Integer getLastPathLength() {
        return lastPathLength;
    }

    public Double getLastExecutionTimeMs() {
        return lastExecutionTimeMs;
    }
}
