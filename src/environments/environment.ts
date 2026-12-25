export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8000/api',
  /**
   * Default simulated-fallback flag.
   * When the FastAPI backend at localhost:8000 is reachable, live API responses
   * are always used. When unreachable, the UI falls back to clearly labeled
   * SIMULATED demo data so the frontend POC can still be reviewed standalone.
   */
  enableLocalMockFallback: true,
  /**
   * Demo admin header sent to backend PUT /api/configuration.
   * In production, replace with proper JWT / SSO authentication.
   */
  adminRoleHeader: 'admin',
};
