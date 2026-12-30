package com.mazecraft.model;

import jakarta.validation.constraints.Min;
import java.util.Objects;

/**
 * Represents a single cell coordinate (row, col) in the maze grid.
 */
public class Cell {

    @Min(value = 0, message = "Row must be non-negative")
    private int row;

    @Min(value = 0, message = "Column must be non-negative")
    private int col;

    public Cell() {
    }

    public Cell(int row, int col) {
        this.row = row;
        this.col = col;
    }

    public int getRow() {
        return row;
    }

    public void setRow(int row) {
        this.row = row;
    }

    public int getCol() {
        return col;
    }

    public void setCol(int col) {
        this.col = col;
    }

    /**
     * Manhattan distance between this cell and another cell.
     */
    public int manhattanDistanceTo(Cell other) {
        return Math.abs(this.row - other.row) + Math.abs(this.col - other.col);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Cell other)) return false;
        return row == other.row && col == other.col;
    }

    @Override
    public int hashCode() {
        return Objects.hash(row, col);
    }

    @Override
    public String toString() {
        return "(" + row + ", " + col + ")";
    }
}
