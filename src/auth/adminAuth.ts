const STORAGE_KEY = "lepra-admin-session";

export const ADMIN_EMAIL = "admin@gmail.com";
export const ADMIN_PASSWORD = "pass343";

type Listener = (active: boolean) => void;
const listeners = new Set<Listener>();

export function isAdminSession(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function tryAdminLogin(email: string, password: string): boolean {
  if (email.trim().toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore — fall through and still notify in-memory listeners
    }
    listeners.forEach((l) => l(true));
    return true;
  }
  return false;
}

export function signOutAdmin(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l(false));
}

export function subscribeAdmin(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
