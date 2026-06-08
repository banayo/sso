export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
export const AUTHENTIK_CLIENT_ID = import.meta.env.VITE_AUTHENTIK_CLIENT_ID || "";
export const AUTHENTIK_ISSUER = import.meta.env.VITE_AUTHENTIK_ISSUER || "";
export const AUTHENTIK_REDIRECT_URI = import.meta.env.VITE_AUTHENTIK_REDIRECT_URI || "http://localhost:5173/auth/callback";