/* ============================================================
   MAZE CRAFT — REST API Client (Spring Boot Backend)
   ============================================================ */

const MazeAPI = (() => {
    // Default Spring Boot backend URL
    const BASE_URL = window.MAZECRAFT_API_URL || 'http://localhost:8080/api/maze';
    const REQUEST_TIMEOUT_MS = 10000;

    async function request(endpoint, options = {}) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const response = await fetch(`${BASE_URL}${endpoint}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...(options.headers || {})
                },
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            let data = null;
            try {
                data = await response.json();
            } catch {
                data = null;
            }

            if (!response.ok) {
                const msg = (data && data.message)
                    ? data.message
                    : `Server returned status ${response.status}`;
                throw new Error(msg);
            }

            return data;
        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError') {
                throw new Error('Request timed out. Make sure the Java Spring Boot server is running on port 8080.');
            }
            if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
                throw new Error('Cannot connect to Java backend at http://localhost:8080. Please start the Spring Boot server first.');
            }
            throw err;
        }
    }

    return {
        BASE_URL,

        health() {
            return request('/health', { method: 'GET' });
        },

        stats() {
            return request('/stats', { method: 'GET' });
        },

        generate(rows, cols, layout = 'classic') {
            return request('/generate', {
                method: 'POST',
                body: JSON.stringify({ rows, cols, layout })
            });
        },

        solve(grid, start, end, algorithm) {
            return request('/solve', {
                method: 'POST',
                body: JSON.stringify({ grid, start, end, algorithm })
            });
        },

        compare(grid, start, end) {
            return request('/compare', {
                method: 'POST',
                body: JSON.stringify({ grid, start, end })
            });
        }
    };
})();
