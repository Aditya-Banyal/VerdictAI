// Single place that talks to the backend.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '')

const TOKEN_KEY = 'verdictai-token'
export const UNAUTHORIZED_EVENT = 'verdictai:unauthorized'

// "Remember me" -> localStorage (survives closing the browser, token lives 30 days).
// Otherwise    -> sessionStorage (cleared when the tab/browser closes, token lives 1 day).
export const getToken = () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)

export function setToken(token, remember = false) {
  clearToken()
  ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

export const isTokenRemembered = () => !!localStorage.getItem(TOKEN_KEY)

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Endpoints where a 401 means "wrong credentials", not "your session expired".
const CREDENTIAL_PATHS = ['/auth/login', '/auth/register']

async function request(path, { method = 'GET', body, formData, signal } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      // FormData: let the browser set the multipart boundary itself (never set Content-Type by hand)
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0)
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (res.status === 401 && token && !CREDENTIAL_PATHS.includes(path)) {
      // session expired / revoked: drop the token and tell the app to go to the login page
      clearToken()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(data.message || 'Something went wrong.', res.status)
  }
  return res
}

// JSON helper:  api('/documents', { method: 'POST', formData })
export async function api(path, options) {
  const res = await request(path, options)
  return res.json().catch(() => ({}))
}

// For files (PDF viewer, downloads): the Authorization header can't be sent by <iframe src>,
// so fetch the bytes with the token and hand the browser a blob.
export async function apiBlob(path, options) {
  const res = await request(path, options)
  return res.blob()
}
