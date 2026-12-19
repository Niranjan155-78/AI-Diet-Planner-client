const configuredApiUrl = process.env.REACT_APP_API_URL?.trim();

export const API_URL =
  configuredApiUrl ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000"
    : window.location.origin);

export const apiUrl = (path = "") =>
  `${API_URL.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
