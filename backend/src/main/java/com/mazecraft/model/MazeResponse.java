package com.mazecraft.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

/**
 * Response payload for both maze generation and single-algorithm solving.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class MazeResponse {

    private int[][] grid;
    private Integer rows;
    private Integer cols;
    private Cell start;
    private Cell end;
    private String layout;
    private List<Cell> generationOrder;

    private String algorithm;
    private List<Cell> visitedCells;
    private List<Cell> solutionPath;
    private Integer visitedCount;
    private Integer pathLength;
    private Double executionTimeMs;
    private Long executionTimeNanos;
    private Boolean found;
    private Boolean optimal;
    private String status;
    private String message;

    private Long totalMazesGenerated;
    private Long totalMazesSolved;
    private Long totalComparisons;

    public MazeResponse() {
    }

    public int[][] getGrid() {
        return grid;
    }

    public void setGrid(int[][] grid) {
        this.grid = grid;
    }

    public Integer getRows() {
        return rows;
    }

    public void setRows(Integer rows) {
        this.rows = rows;
    }

    public Integer getCols() {
        return cols;
    }

    public void setCols(Integer cols) {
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

    public String getLayout() {
        return layout;
    }

    public void setLayout(String layout) {
        this.layout = layout;
    }

    public List<Cell> getGenerationOrder() {
        return generationOrder;
    }

    public void setGenerationOrder(List<Cell> generationOrder) {
        this.generationOrder = generationOrder;
    }

    public String getAlgorithm() {
        return algorithm;
    }

    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }

    public List<Cell> getVisitedCells() {
        return visitedCells;
    }

    public void setVisitedCells(List<Cell> visitedCells) {
        this.visitedCells = visitedCells;
    }

    public List<Cell> getSolutionPath() {
        return solutionPath;
    }

    public void setSolutionPath(List<Cell> solutionPath) {
        this.solutionPath = solutionPath;
    }

    public Integer getVisitedCount() {
        return visitedCount;
    }

    public void setVisitedCount(Integer visitedCount) {
        this.visitedCount = visitedCount;
    }

    public Integer getPathLength() {
        return pathLength;
    }

    public void setPathLength(Integer pathLength) {
        this.pathLength = pathLength;
    }

    public Double getExecutionTimeMs() {
        return executionTimeMs;
    }

    public void setExecutionTimeMs(Double executionTimeMs) {
        this.executionTimeMs = executionTimeMs;
    }

    public Long getExecutionTimeNanos() {
        return executionTimeNanos;
    }

    public void setExecutionTimeNanos(Long executionTimeNanos) {
        this.executionTimeNanos = executionTimeNanos;
    }

    public Boolean getFound() {
        return found;
    }

    public void setFound(Boolean found) {
        this.found = found;
    }

    public Boolean getOptimal() {
        return optimal;
    }

    public void setOptimal(Boolean optimal) {
        this.optimal = optimal;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Long getTotalMazesGenerated() {
        return totalMazesGenerated;
    }

    public void setTotalMazesGenerated(Long totalMazesGenerated) {
        this.totalMazesGenerated = totalMazesGenerated;
    }

    public Long getTotalMazesSolved() {
        return totalMazesSolved;
    }

    public void setTotalMazesSolved(Long totalMazesSolved) {
        this.totalMazesSolved = totalMazesSolved;
    }

    public Long getTotalComparisons() {
        return totalComparisons;
    }

    public void setTotalComparisons(Long totalComparisons) {
        this.totalComparisons = totalComparisons;
    }
}
