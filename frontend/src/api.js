const BASE = 'http://127.0.0.1:3000'

async function call(path, method = 'GET', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || 'Something went wrong')
  return data
}

export const api = {
  register: (u) => call('/register', 'POST', u),
  login: (email, password) => call('/login', 'POST', { email, password }),
  getAll: (table) => call('/items/' + table),
  create: (table, obj) => call('/items/' + table, 'POST', obj),
  update: (table, id, patch) => call('/items/' + table + '/' + id, 'PUT', patch),
  remove: (table, id) => call('/items/' + table + '/' + id, 'DELETE'),
}