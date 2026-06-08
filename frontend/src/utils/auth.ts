import { AUTHENTIK_CLIENT_ID, AUTHENTIK_ISSUER, AUTHENTIK_REDIRECT_URI } from "../config";

export interface UserProfile {
  id: number;
  line_user_id: string;
  name: string;
  emp_id: string;
  phone?: string | null;
  profile_image_url?: string | null;
  role: "ADMIN" | "TECH" | "USER";
}

const TOKEN_KEY = "sso_auth_token";
const USER_KEY = "sso_auth_user";

export const getToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const getUser = (): UserProfile | null => {
  const userJson = localStorage.getItem(USER_KEY);
  if (!userJson) return null;
  try {
    return JSON.parse(userJson) as UserProfile;
  } catch {
    return null;
  }
};

export const setUser = (user: UserProfile): void => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const logout = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const isAuthenticated = (): boolean => {
  return !!getToken() && !!getUser();
};

/**
 * Constructs the Authentik SSO authorization URL.
 * If AUTHENTIK_CLIENT_ID is not configured, it returns a local mock callback path
 * to allow testing the flow without an active Authentik installation.
 */
export const getAuthentikLoginUrl = (roleType: "user" | "admin" | "tech" = "user", state?: string): string => {
  if (!AUTHENTIK_CLIENT_ID || !AUTHENTIK_ISSUER) {
    // Development Mock Callback Redirect
    const stateParam = state ? `&state=${encodeURIComponent(state)}` : "";
    return `${AUTHENTIK_REDIRECT_URI}?code=mock-${roleType}${stateParam}`;
  }

  const issuer = AUTHENTIK_ISSUER.replace(/\/$/, "");
  const stateVal = state || Math.random().toString(36).substring(2, 15);
  
  // Save state to sessionStorage for verification
  sessionStorage.setItem("sso_auth_state", stateVal);

  // Authentik's authorize endpoint is at the base: /application/o/authorize/
  // Extract base URL from issuer (e.g. https://auth.example.com/application/o/my-app/ -> https://auth.example.com)
  const issuerUrl = new URL(issuer);
  const authorizeEndpoint = `${issuerUrl.origin}/application/o/authorize/`;

  const authUrl = authorizeEndpoint +
    `?response_type=code` +
    `&client_id=${encodeURIComponent(AUTHENTIK_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(AUTHENTIK_REDIRECT_URI)}` +
    `&scope=openid%20profile%20email` +
    `&state=${encodeURIComponent(stateVal)}`;

  return authUrl;
};
