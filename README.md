# 🧩 MAZE CRAFT — Procedural Maze Generator & Intelligent Solver

A futuristic, full-stack web application built from scratch using **HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas** on the frontend and **Java 21 + Spring Boot REST API + Maven** on the backend.

Generate unlimited random mazes, visualize **Randomized Depth-First Search** maze generation, watch **BFS**, **DFS**, and **A\*** solve mazes step by step, race all three algorithms side by side, and play **Manual Maze Challenge Mode** using your keyboard!

---

## ✨ Features

- **Futuristic Dark-Neon Gaming UI** — Glassmorphism cards, neon cyan/purple/blue highlights, smooth transitions, responsive mobile/tablet/desktop layout.
- **Procedural Maze Generation (Java Backend)** — Iterative Randomized DFS (Recursive Backtracker) supporting `10×10`, `15×15`, `20×20`, and `30×30` grids across 3 layouts:
  - **Classic** (Single unique path)
  - **Braided** (Loops & multiple routes — showcases why BFS & A\* beat DFS)
  - **Open Chambers** (Wide corridors — showcases how A\* drastically beats BFS)
- **3 Intelligent Pathfinding Algorithms (Java Backend)**
  - **BFS (Breadth-First Search)** — Queue-based, always finds the shortest path.
  - **DFS (Depth-First Search)** — Stack-based, deep corridor exploration.
  - **A\* Search** — Priority Queue with **Manhattan distance heuristic** `h(n) = |r₁ - r₂| + |c₁ - c₂|`, optimal and efficient.
- **Interactive HTML5 Canvas Visualization**
  - Dark navy walls, light path surface, green Start (`S`), red Destination (`E`), purple visited cells, glowing neon cyan final solution trail.
  - Animated maze generation carving & step-by-step solving exploration.
  - **Pause / Resume**, **Reset**, and **Slow / Normal / Fast** speed modes.
- **Side-by-Side Algorithm Race & Charts** — Watch BFS, DFS, and A\* race on the exact same maze with winner badges, live neon bar charts, and a detailed benchmark report.
- **Real Live Statistics** — Counters pulled directly from the Java Spring Boot backend (zero fake numbers!).
- **Extra Standout Features**
  - Manual **Maze Challenge Mode** (Arrow keys / WASD + mobile touch D-pad + live timer & step counter).
  - Optional synthesized **Web Audio API sound effects** with mute toggle.
  - **Fullscreen mode** and **Download Maze as PNG**.

---

## 📁 Project Folder Structure

```text
MazeCraft/
├── frontend/
│   ├── index.html          # Landing page with animated maze background
│   ├── maze.html           # Interactive generator, solver & challenge dashboard
│   ├── algorithms.html     # Side-by-side Algorithm Race & comparison charts
│   ├── about.html          # Theory, architecture & real-world applications
│   ├── css/
│   │   ├── style.css       # Dark neon theme, glassmorphism, navbar, hero
│   │   ├── maze.css        # Dashboard, canvas, race arena & chart styles
│   │   └── responsive.css  # Tablet & mobile breakpoints
│   └── js/
│       ├── sound.js        # Web Audio API sound effects + mute toggle
│       ├── api.js          # REST API client connecting to Spring Boot
│       ├── main.js         # Shared UI, counters & landing canvas backdrop
│       ├── animation.js    # HTML5 Canvas renderer & play/pause/speed animator
│       ├── maze.js         # Maze Dashboard & Manual Challenge controller
│       └── comparison.js   # Algorithm Race & Canvas bar chart engine
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/mazecraft/
│       │   ├── MazeCraftApplication.java
│       │   ├── config/CorsConfig.java
│       │   ├── exception/GlobalExceptionHandler.java
│       │   ├── controller/MazeController.java
│       │   ├── service/MazeService.java
│       │   ├── generator/MazeGenerator.java
│       │   ├── solver/
│       │   │   ├── MazeSolver.java
│       │   │   ├── BFS.java
│       │   │   ├── DFS.java
│       │   │   └── AStar.java
│       │   └── model/
│       │       ├── Cell.java
│       │       ├── MazeRequest.java
│       │       ├── MazeResponse.java
│       │       ├── ComparisonResponse.java
│       │       └── StatsResponse.java
│       ├── main/resources/application.properties
│       └── test/java/com/mazecraft/MazeCraftApplicationTests.java
├── start-backend.bat       # One-click Windows launcher for Java backend
├── start-frontend.bat      # One-click Windows launcher for frontend
└── README.md
```

---

## 🔌 REST API Endpoints

Base URL: `http://localhost:8080/api/maze`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Check backend server status |
| `GET` | `/stats` | Get real live statistics (generated, solved, races) |
| `POST` | `/generate` | Generate a random maze (`rows`, `cols`, `layout`) |
| `POST` | `/solve` | Solve maze with `BFS`, `DFS`, or `ASTAR` (`A*`) |
| `POST` | `/compare` | Run BFS, DFS, and A\* on the same maze and compare |

---

## 🚀 How to Run Locally on Windows (Beginner Guide)

### Prerequisites
- **Java JDK 21** (already installed at `C:\Program Files\Java\jdk-21.0.11`)
- **Apache Maven** (portable Maven 3.9.9 is pre-configured in `.tools\apache-maven-3.9.9`, or install globally)

### Method 1: One-Click Launch (Easiest!)
1. Double-click **`start-backend.bat`** — waits until you see `Started MazeCraftApplication`.
2. Double-click **`start-frontend.bat`** — starts JDK 21's built-in static web server on port `5500` and opens `http://127.0.0.1:5500/index.html` in your browser!

### Method 2: Run Manually from Terminal
**Terminal 1 — Start Java Spring Boot Backend:**
```powershell
cd "MazeCraft\backend"
mvn spring-boot:run
```
(If Maven is not on your global `PATH`, run `..\..\.tools\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run`.)

**Terminal 2 — Start Frontend:**
- Either open `MazeCraft/frontend/index.html` using **VS Code Live Server**, **OR** run JDK 21's built-in server:
```powershell
cd "MazeCraft\frontend"
& "C:\Program Files\Java\jdk-21.0.11\bin\jwebserver.exe" -b 127.0.0.1 -p 5500
```
Then visit: **`http://127.0.0.1:5500/index.html`**

### Verify Backend Tests
```powershell
cd "MazeCraft\backend"
mvn test
```

---

## 🎓 Quick Viva Explanation Cheatsheet

1. **How is the maze generated?**
   Using **Iterative Randomized Depth-First Search (Recursive Backtracker)** in `MazeGenerator.java`, carving passages from a wall-filled grid and verifying Start-to-End connectivity with BFS.
2. **Why do BFS and A\* always return the same path length?**
   Because every move costs `1` (unweighted grid), BFS explores in strict distance layers, and A\* uses an **admissible** heuristic (`Manhattan distance ≤ actual remaining distance`), so both are mathematically guaranteed to find the shortest path.
3. **Why does A\* usually visit fewer nodes than BFS?**
   A\* adds `h(n)` (Manhattan distance to the red Exit) to `g(n)` (steps taken so far), steering the search toward the goal instead of expanding blindly in all directions.
4. **Why can DFS return a longer path?**
   DFS dives down the first available corridor until hitting a dead end. In **Braided** or **Open Chamber** mazes with loops, it may reach the exit via a winding detour instead of the shortest route.
5. **How do Frontend and Backend talk?**
   The Vanilla JS frontend sends `fetch()` HTTP JSON requests to Spring Boot `@RestController` endpoints with CORS enabled via `CorsConfig.java`.

---

## 🛠 Troubleshooting
- **`API OFFLINE` red pill in top bar:** Make sure `start-backend.bat` (or `mvn spring-boot:run`) is running and shows `Tomcat started on port 8080`.
- **Port 8080 already in use:** Close any previous backend terminal window or change `server.port` in `backend/src/main/resources/application.properties` (and update `BASE_URL` in `frontend/js/api.js`).
