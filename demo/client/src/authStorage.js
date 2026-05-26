/**
 * Small helper — no React here.
 * The token survives page refresh because we save it in localStorage.
 */
const TOKEN_KEY = 'auth_demo_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
