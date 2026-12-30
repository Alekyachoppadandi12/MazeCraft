package com.mazecraft.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * Unified request payload for maze generation, solving, and comparison APIs.
 */
public class MazeRequest {

    @Min(value = 5, message = "Rows must be at least 5")
    @Max(value = 60, message = "Rows cannot exceed 60")
    private Integer rows;

    @Min(value = 5, message = "Columns must be at least 5")
    @Max(value = 60, message = "Columns cannot exceed 60")
    private Integer cols;

    /**
     * Optional layout style: "classic", "braided", or "chambers".
     */
    private String layout = "classic";

    /**
     * Optional 2D maze grid (0 = path, 1 = wall) used by /solve and /compare.
     */
    private int[][] grid;

    @Valid
    private Cell start;

    @Valid
    private Cell end;

    /**
     * Algorithm name for /solve: "BFS", "DFS", or "ASTAR" ("A*").
     */
    private String algorithm;

    public MazeRequest() {
    }

    public MazeRequest(Integer rows, Integer cols, String layout) {
        this.rows = rows;
        this.cols = cols;
        this.layout = layout;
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

    public String getLayout() {
        return layout;
    }

    public void setLayout(String layout) {
        this.layout = layout;
    }

    public int[][] getGrid() {
        return grid;
    }

    public void setGrid(int[][] grid) {
        this.grid = grid;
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

    public String getAlgorithm() {
        return algorithm;
    }

    public void setAlgorithm(String algorithm) {
        this.algorithm = algorithm;
    }
}
