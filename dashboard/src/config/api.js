/**
 * API Configuration
 * Determines the correct backend API base URL
 *
 * For development:
 * - Vite dev server proxies /rapid-stack--backend/api to http://localhost/rapid-stack--backend/api
 * - This allows us to use relative paths without CORS issues
 *
 * For production:
 * - Uses the full backend domain/path
 */

export const getApiBaseUrl = () => {
  // In development (Vite), use relative path - proxy will handle forwarding
  if (window.location.port === "5173" || window.location.port === "5174") {
    console.log(
      "Development environment - using proxy path /rapid-stack--backend/api",
    );
    return "/rapid-stack--backend/api";
  }

  // In production, use the same origin
  if (window.location.pathname.includes("rapid-stack--backend")) {
    return "/rapid-stack--backend/api";
  }

  // Fallback for other deployments
  return "/api";
};

export const API_BASE = getApiBaseUrl();
console.log("API_BASE configured as:", API_BASE);
