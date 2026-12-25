export const environment = {
  production: true,
  /**
   * Empty apiBaseUrl for static GitHub Pages demo hosting.
   * All views cleanly run with clearly labeled SIMULATED DEMO data and zero failed network calls.
   * When deploying behind a live FastAPI backend, set apiBaseUrl to your HTTPS API endpoint
   * and enableLocalMockFallback to false.
   */
  apiBaseUrl: '',
  enableLocalMockFallback: true,
  adminRoleHeader: 'admin',
};
