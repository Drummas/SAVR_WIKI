/**
 * Token storage for the studio.
 *
 * `sessionStorage`, not `localStorage`: closing the tab signs the editor out,
 * and the token is never picked up by another site on the origin. There is no
 * server-side session to revoke — revoke the token on GitHub instead.
 */
const TOKEN_KEY = "savr.cms.token";

export function readToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(TOKEN_KEY);
    return value && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function writeToken(token: string) {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token.trim());
  } catch {
    // Private-mode browsers can refuse storage; the in-memory session still works.
  }
}

export function clearToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
}
