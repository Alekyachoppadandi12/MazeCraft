package com.mazecraft.controller;

import com.mazecraft.model.ComparisonResponse;
import com.mazecraft.model.MazeRequest;
import com.mazecraft.model.MazeResponse;
import com.mazecraft.model.StatsResponse;
import com.mazecraft.service.MazeService;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST Controller exposing endpoints for Maze Craft generation, solving,
 * algorithm comparison, live statistics, and server health checks.
 */
@RestController
@RequestMapping("/api/maze")
@CrossOrigin(originPatterns = "*")
public class MazeController {

    private final MazeService mazeService;

    public MazeController(MazeService mazeService) {
        this.mazeService = mazeService;
    }

    /**
     * Generates a random procedural maze using Randomized DFS.
     */
    @PostMapping("/generate")
    public ResponseEntity<MazeResponse> generateMaze(@Valid @RequestBody(required = false) MazeRequest request) {
        return ResponseEntity.ok(mazeService.generateMaze(request));
    }

    /**
     * Solves the given maze using BFS, DFS, or A*.
     */
    @PostMapping("/solve")
    public ResponseEntity<MazeResponse> solveMaze(@Valid @RequestBody MazeRequest request) {
        return ResponseEntity.ok(mazeService.solveMaze(request));
    }

    /**
     * Runs BFS, DFS, and A* on the exact same maze and returns comparison metrics.
     */
    @PostMapping("/compare")
    public ResponseEntity<ComparisonResponse> compareAlgorithms(@Valid @RequestBody MazeRequest request) {
        return ResponseEntity.ok(mazeService.compareAlgorithms(request));
    }

    /**
     * Returns live backend statistics (real counters, no fake numbers).
     */
    @GetMapping("/stats")
    public ResponseEntity<StatsResponse> getStats() {
        return ResponseEntity.ok(mazeService.getStats());
    }

    /**
     * Checks backend server health and availability.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("status", "UP");
        status.put("service", "Maze Craft Backend API");
        status.put("version", "1.0.0");
        status.put("algorithms", new String[]{"BFS", "DFS", "A*"});
        status.put("timestamp", Instant.now().toString());
        return ResponseEntity.ok(status);
    }
}
