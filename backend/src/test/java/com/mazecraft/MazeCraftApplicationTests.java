package com.mazecraft;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.mazecraft.model.ComparisonResponse;
import com.mazecraft.model.MazeRequest;
import com.mazecraft.model.MazeResponse;
import com.mazecraft.service.MazeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class MazeCraftApplicationTests {

    @Autowired
    private MazeService mazeService;

    @Test
    void testGenerateAndSolveAllSizesAndLayouts() {
        int[] sizes = {10, 15, 20, 30};
        String[] layouts = {"classic", "braided", "chambers"};

        for (int size : sizes) {
            for (String layout : layouts) {
                MazeRequest genReq = new MazeRequest(size, size, layout);
                MazeResponse generated = mazeService.generateMaze(genReq);

                assertNotNull(generated.getGrid());
                assertEquals(size, generated.getRows());
                assertEquals(size, generated.getCols());
                assertEquals(0, generated.getGrid()[generated.getStart().getRow()][generated.getStart().getCol()]);
                assertEquals(0, generated.getGrid()[generated.getEnd().getRow()][generated.getEnd().getCol()]);

                MazeRequest cmpReq = new MazeRequest();
                cmpReq.setGrid(generated.getGrid());
                cmpReq.setStart(generated.getStart());
                cmpReq.setEnd(generated.getEnd());

                ComparisonResponse comparison = mazeService.compareAlgorithms(cmpReq);
                assertEquals(3, comparison.getResults().size());

                MazeResponse bfs = comparison.getResults().get(0);
                MazeResponse dfs = comparison.getResults().get(1);
                MazeResponse astar = comparison.getResults().get(2);

                assertTrue(bfs.getFound(), "BFS must solve " + size + "x" + size + " " + layout);
                assertTrue(dfs.getFound(), "DFS must solve " + size + "x" + size + " " + layout);
                assertTrue(astar.getFound(), "A* must solve " + size + "x" + size + " " + layout);

                // BFS and A* must both find optimal shortest path length
                assertEquals(bfs.getPathLength(), astar.getPathLength(),
                        "BFS and A* path lengths must match on " + size + "x" + size + " " + layout);
                assertTrue(dfs.getPathLength() >= bfs.getPathLength(),
                        "DFS path cannot be shorter than BFS shortest path");
            }
        }
    }
}
