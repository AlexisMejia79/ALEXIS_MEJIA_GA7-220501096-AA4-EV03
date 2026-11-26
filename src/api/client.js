const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api')
  .replace(/\/+$/, '');
const refreshTokenKey = 'venterapp.refreshToken';
const profileKey = 'venterapp.profile';

let accessToken = null;
let refreshRequest = null;

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function saveSession(tokens, user = null) {
  accessToken = tokens.accessToken;
  // Keep the short-lived token in memory; sessionStorage is cleared when this tab closes.
  sessionStorage.setItem(refreshTokenKey, tokens.refreshToken);
  if (user) saveUserProfile(user);
}

export function saveUserProfile(user) {
  const { id, tenantId, displayName, email, role } = user;
  sessionStorage.setItem(profileKey, JSON.stringify({ id, tenantId, displayName, email, role }));
}

export function getCachedProfile() {
  const storedProfile = sessionStorage.getItem(profileKey);
  if (!storedProfile) return null;
  try {
    const user = JSON.parse(storedProfile);
    if (user && Number.isInteger(user.id) && Number.isInteger(user.tenantId) &&
        typeof user.displayName === 'string' && ['admin', 'seller'].includes(user.role)) {
      return user;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  sessionStorage.removeItem(profileKey);
  return null;
}

export function clearSession() {
  accessToken = null;
  sessionStorage.removeItem(refreshTokenKey);
  sessionStorage.removeItem(profileKey);
  window.dispatchEvent(new Event('venterapp:session-expired'));
}

async function renewSession() {
  const refreshToken = sessionStorage.getItem(refreshTokenKey);
  if (!refreshToken) {
    clearSession();
    return false;
  }

  if (!refreshRequest) {
    refreshRequest = fetch(`${apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (response.status === 401) {
            clearSession();
            return false;
          }
          throw new ApiError(
            result.error?.message || 'No fue posible renovar la sesión.',
            response.status,
            result.error?.details
          );
        }
        saveSession(result.data);
        return true;
      })
      .catch((error) => {
        if (error instanceof TypeError) {
          throw new ApiError('No fue posible conectar con VenterApp. Revisa que el backend esté disponible.', 0);
        }
        throw error;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }

  return refreshRequest;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, auth = true, retry = true, headers = {} } = options;

  if (auth && !accessToken && !(await renewSession())) {
    throw new ApiError('Tu sesión venció. Inicia sesión para continuar.', 401);
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError('No fue posible conectar con el backend. Verifica la API y tu conexión.', 0);
    }
    throw error;
  }

  if (response.status === 401 && auth && retry && await renewSession()) {
    return apiRequest(path, { ...options, retry: false });
  }

  if (response.status === 204) {
    return null;
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      result.error?.message || 'No fue posible completar la solicitud.',
      response.status,
      result.error?.details
    );
  }

  return result;
}

export function getApiBaseUrl() {
  return apiBaseUrl;
}
