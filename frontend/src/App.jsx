import { useEffect, useState } from 'react'
import { api } from './api'
import './App.css'

const CATEGORIES = ['Blankets', 'Jackets', 'Sweaters', 'Shoes', 'Food', 'Other']

function Table({ cols, rows, actions }) {
  if (!rows.length) return <p className="empty">Nothing here yet.</p>
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((c) => <th key={c.k}>{c.h}</th>)}
            {actions && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cols.map((c) => (
                <td key={c.k}>
                  {c.k === 'status' ? <span className={'badge ' + String(r.status).replace(' ', '')}>{r.status}</span> : r[c.k]}
                </td>
              ))}
              {actions && <td>{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Auth({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'donor' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    try {
      const u = mode === 'login' ? await api.login(f.email, f.password) : await api.register(f)
      onLogin(u)
    } catch (x) {
      setErr(x.message)
    }
  }
  return (
    <div className="hero">
      <h1>❄️ WinterHelp</h1>
      <p>Helping people stay warm, one donation at a time.</p>
      <form className="card auth" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Login' : 'Register'}</h2>
        {mode === 'register' && (
          <>
            <input placeholder="Full name / NGO name" value={f.name} onChange={set('name')} required />
            <select value={f.role} onChange={set('role')}>
              <option value="donor">Donor</option>
              <option value="ngo">NGO</option>
              <option value="volunteer">Volunteer</option>
            </select>
          </>
        )}
        <input type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
        <input type="password" placeholder="Password" value={f.password} onChange={set('password')} required />
        {err && <p className="err">{err}</p>}
        <button>{mode === 'login' ? 'Login' : 'Create account'}</button>
        <p className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr('') }}>
          {mode === 'login' ? 'New here? Register' : 'Already have an account? Login'}
        </p>
        <small>Admin demo: admin@winterhelp.com / admin123</small>
      </form>
    </div>
  )
}

function Donor({ user }) {
  const [list, setList] = useState([])
  const [f, setF] = useState({ item: '', category: 'Blankets', qty: 1, city: '' })
  const load = async () => setList((await api.getAll('donations')).filter((d) => d.donorId === user.id))
  useEffect(() => { load() }, [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const add = async (e) => {
    e.preventDefault()
    await api.create('donations', { ...f, qty: Number(f.qty), donorId: user.id, donorName: user.name, status: 'Available' })
    setF({ ...f, item: '' })
    load()
  }
  return (
    <>
      <form className="card row" onSubmit={add}>
        <h3>Add a donation</h3>
        <input placeholder="Item (e.g. Woolen blanket)" value={f.item} onChange={set('item')} required />
        <select value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="number" min="1" value={f.qty} onChange={set('qty')} />
        <input placeholder="City" value={f.city} onChange={set('city')} required />
        <button>Donate</button>
      </form>
      <div className="card">
        <h3>My donation history</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'category', h: 'Category' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }, { k: 'createdAt', h: 'Date' }]} rows={list} />
      </div>
    </>
  )
}

function Ngo({ user }) {
  const [reqs, setReqs] = useState([])
  const [dons, setDons] = useState([])
  const [f, setF] = useState({ item: '', qty: 1, city: '' })
  const load = async () => {
    setReqs((await api.getAll('requests')).filter((r) => r.ngoId === user.id))
    setDons(await api.getAll('donations'))
  }
  useEffect(() => { load() }, [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const post = async (e) => {
    e.preventDefault()
    await api.create('requests', { ...f, qty: Number(f.qty), ngoId: user.id, ngoName: user.name, status: 'Open' })
    setF({ item: '', qty: 1, city: '' })
    load()
  }
  const accept = async (d) => { await api.update('donations', d.id, { status: 'Accepted', ngoId: user.id, ngoName: user.name }); load() }
  const closeReq = async (r) => { await api.update('requests', r.id, { status: 'Fulfilled' }); load() }
  const available = dons.filter((d) => d.status === 'Available')
  const mine = dons.filter((d) => d.ngoId === user.id)
  return (
    <>
      <form className="card row" onSubmit={post}>
        <h3>Post a requirement</h3>
        <input placeholder="What do you need?" value={f.item} onChange={set('item')} required />
        <input type="number" min="1" value={f.qty} onChange={set('qty')} />
        <input placeholder="City" value={f.city} onChange={set('city')} required />
        <button>Post</button>
      </form>
      <div className="card">
        <h3>My requirements</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }]} rows={reqs}
          actions={(r) => r.status === 'Open' && <button className="sm" onClick={() => closeReq(r)}>Mark fulfilled</button>} />
      </div>
      <div className="card">
        <h3>Available donations</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'category', h: 'Category' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'Donor' }]} rows={available}
          actions={(d) => <button className="sm" onClick={() => accept(d)}>Accept</button>} />
      </div>
      <div className="card">
        <h3>Donations I accepted</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }]} rows={mine} />
      </div>
    </>
  )
}

function Volunteer() {
  const [dons, setDons] = useState([])
  const load = async () => setDons((await api.getAll('donations')).filter((d) => ['Accepted', 'Picked Up', 'Delivered'].includes(d.status)))
  useEffect(() => { load() }, [])
  const next = { Accepted: 'Picked Up', 'Picked Up': 'Delivered' }
  const move = async (d) => { await api.update('donations', d.id, { status: next[d.status] }); load() }
  return (
    <div className="card">
      <h3>Deliveries</h3>
      <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'From' }, { k: 'ngoName', h: 'To NGO' }, { k: 'status', h: 'Status' }]} rows={dons}
        actions={(d) => next[d.status] && <button className="sm" onClick={() => move(d)}>Mark {next[d.status]}</button>} />
    </div>
  )
}

function Admin() {
  const [data, setData] = useState({ users: [], donations: [], requests: [] })
  const load = async () => setData({ users: await api.getAll('users'), donations: await api.getAll('donations'), requests: await api.getAll('requests') })
  useEffect(() => { load() }, [])
  const del = async (t, id) => { await api.remove(t, id); load() }
  const delBtn = (t) => (r) => r.role !== 'admin' && <button className="sm danger" onClick={() => del(t, r.id)}>Delete</button>
  return (
    <>
      <div className="stats">
        <div className="card"><b>{data.users.length}</b> Users</div>
        <div className="card"><b>{data.donations.length}</b> Donations</div>
        <div className="card"><b>{data.donations.filter((d) => d.status === 'Delivered').length}</b> Delivered</div>
        <div className="card"><b>{data.requests.length}</b> Requests</div>
      </div>
      <div className="card"><h3>Users</h3>
        <Table cols={[{ k: 'name', h: 'Name' }, { k: 'email', h: 'Email' }, { k: 'role', h: 'Role' }]} rows={data.users} actions={delBtn('users')} /></div>
      <div className="card"><h3>Donations</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'Donor' }, { k: 'status', h: 'Status' }]} rows={data.donations} actions={delBtn('donations')} /></div>
      <div className="card"><h3>NGO requests</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'ngoName', h: 'NGO' }, { k: 'status', h: 'Status' }]} rows={data.requests} actions={delBtn('requests')} /></div>
    </>
  )
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('wh_user') || 'null'))
  const login = (u) => { localStorage.setItem('wh_user', JSON.stringify(u)); setUser(u) }
  const logout = () => { localStorage.removeItem('wh_user'); setUser(null) }
  if (!user) return <Auth onLogin={login} />
  const View = { donor: Donor, ngo: Ngo, volunteer: Volunteer, admin: Admin }[user.role]
  return (
    <div className="app">
      <header>
        <h2>❄️ WinterHelp</h2>
        <span>{user.name} ({user.role}) <button className="sm" onClick={logout}>Logout</button></span>
      </header>
      <main><View user={user} /></main>
    </div>
  )
}