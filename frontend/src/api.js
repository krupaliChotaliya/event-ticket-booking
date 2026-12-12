const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

/** Call the backend. Returns the JSON body, or throws an Error with the server's message. */
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const response = await fetch(`${BASE_URL}/api${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  if (response.status === 204) return null

  const data = await response.json()
  if (!response.ok) {
    // Validation errors (422) come as a list; other errors as a string.
    throw new Error(Array.isArray(data.detail) ? data.detail[0].msg : data.detail)
  }
  return data
}
