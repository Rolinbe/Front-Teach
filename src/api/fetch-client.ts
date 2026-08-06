// src/api/fetch-client.ts
// Client fetch partagé : relance automatiquement la requête une fois après
// un refresh des tokens (access token 15 min / refresh token 7 jours).
const API_URL = import.meta.env.VITE_API_URL;

let refreshing: Promise<boolean> | null = null;
let unauthorizedNotified = false;

function notifyUnauthorized() {
  if (typeof window === "undefined" || unauthorizedNotified) return;
  unauthorizedNotified = true;
  window.dispatchEvent(new CustomEvent("teach:unauthorized"));
  setTimeout(() => {
    unauthorizedNotified = false;
  }, 5000);
}

async function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const doFetch = () => fetch(`${API_URL}${path}`, { credentials: "include", ...init });

  let response = await doFetch();

  if (response.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await doFetch();
    } else {
      notifyUnauthorized();
    }
  }

  return response;
}
