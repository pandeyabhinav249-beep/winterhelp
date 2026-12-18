const KEY = 'winterhelp'
const empty = () => ({
  users: [{ id: 'admin1', name: 'Admin', email: 'admin@winterhelp.com', password: 'admin123', role: 'admin' }],
  donations: [],
  requests: [],
})
const load = () => {
  const raw = localStorage.getItem(KEY)
  return raw ? JSON.parse(raw) : empty()
}
const save = (d) => localStorage.setItem(KEY, JSON.stringify(d))
const uid = () => Math.random().toString(36).slice(2, 9)
const wait = (v) => new Promise((r) => setTimeout(() => r(v), 80))

export const api = {
  async register({ name, email, password, role }) {
    const db = load()
    if (db.users.find((u) => u.email === email)) throw new Error('Email already registered')
    const user = { id: uid(), name, email, password, role }
    db.users.push(user)
    save(db)
    return wait(user)
  },
  async login(email, password) {
    const u = load().users.find((x) => x.email === email && x.password === password)
    if (!u) throw new Error('Wrong email or password')
    return wait(u)
  },
  async getAll(table) {
    return wait(load()[table])
  },
  async create(table, obj) {
    const db = load()
    const row = { id: uid(), createdAt: new Date().toLocaleString(), ...obj }
    db[table].push(row)
    save(db)
    return wait(row)
  },
  async update(table, id, patch) {
    const db = load()
    db[table] = db[table].map((r) => (r.id === id ? { ...r, ...patch } : r))
    save(db)
    return wait(true)
  },
  async remove(table, id) {
    const db = load()
    db[table] = db[table].filter((r) => r.id !== id)
    save(db)
    return wait(true)
  },
}