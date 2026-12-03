const apiOrigin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status = 0, code = null) {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${apiOrigin}/api${path}`, {
      method, headers, signal,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('EasyServ is unreachable. Check your connection and try again.')
  }

  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.success) {
    throw new ApiError(result?.message || 'EasyServ could not complete this request. Please try again.', response.status, result?.code)
  }
  return result.data
}

export function apiPath(path, parameters = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(parameters)) {
    if (value !== '' && value != null) query.set(key, value)
  }
  return query.size ? `${path}?${query}` : path
}

export function uploadUrl(path) {
  if (!path) return undefined
  return `${apiOrigin}/uploads/${path.split('/').map(encodeURIComponent).join('/')}`
}
