import { useEffect, useState } from 'react'
import { api } from './api'
import './App.css'
import Landing from './Landing'
import NgoWishes from './NgoWishes'
import SantaWishes from './SantaWishes'
import SantaHelper from './SantaHelper'
import AdminSanta from './AdminSanta'

const CATEGORIES = ['Blankets', 'Jackets', 'Sweaters', 'Shoes', 'Food', 'Other']
const ROLES = [
  { v: 'donor', t: 'Donor', d: 'Give clothes, blankets or food' },
  { v: 'ngo', t: 'NGO', d: 'Post what your people need' },
  { v: 'volunteer', t: 'Volunteer', d: 'Pick up and deliver donations' },
]
const SUBTITLE = {
  donor: 'Open a mystery wish, sponsor a gift and follow it until it reaches a family.',
  ngo: 'Post a winter wish for a family and mark the gift ready once it is sponsored.',
  volunteer: 'Pick up ready gifts and update their status until they are delivered.',
  admin: 'Everything happening on WinterHelp, in one place.',
}

function Stat({ n, label }) {
  return (
    <div className="stat">
      <b>{n}</b>
      <span>{label}</span>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

function Table({ cols, rows, actions, empty }) {
  if (!rows.length) return <p className="empty">{empty || 'Nothing here yet.'}</p>
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((c) => <th key={c.k}>{c.h}</th>)}
            {actions && <th></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cols.map((c) => (
                <td key={c.k}>
                  {c.k === 'status'
                    ? <span className={'badge ' + String(r.status).replace(/\s/g, '')}>{r.status}</span>
                    : r[c.k]}
                </td>
              ))}
              {actions && <td className="act">{actions(r)}</td>}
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
  const [counts, setCounts] = useState({ total: 0, delivered: 0 })
  useEffect(() => {
    api.getAll('donations').then((d) =>
      setCounts({ total: d.length, delivered: d.filter((x) => x.status === 'Delivered').length })
    )
  }, [])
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
  const switchMode = () => { setMode(mode === 'login' ? 'register' : 'login'); setErr('') }
  return (
    <div className="split">
      <section className="brand">
        <div className="logo">WinterHelp</div>
        <div>
          <h1>Warm clothes, blankets and meals, from people who have them to people who need them.</h1>
          <p className="live">
            {counts.total} donations listed so far, {counts.delivered} delivered.
          </p>
        </div>
      </section>
      <section className="formside">
        <form onSubmit={submit}>
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="hint">
            {mode === 'login' ? 'Log in to manage your donations.' : 'Choose how you want to help this winter.'}
          </p>
          {mode === 'register' && (
            <>
              <div className="roles">
                {ROLES.map((r) => (
                  <button type="button" key={r.v} className={'role' + (f.role === r.v ? ' on' : '')} onClick={() => setF({ ...f, role: r.v })}>
                    <b>{r.t}</b>
                    <span>{r.d}</span>
                  </button>
                ))}
              </div>
              <Field label={f.role === 'ngo' ? 'Organisation name' : 'Your name'}>
                <input value={f.name} onChange={set('name')} required />
              </Field>
            </>
          )}
          <Field label="Email">
            <input type="email" value={f.email} onChange={set('email')} required />
          </Field>
          <Field label="Password">
            <input type="password" value={f.password} onChange={set('password')} required />
          </Field>
          {err && <p className="err">{err}</p>}
          <button className="primary">{mode === 'login' ? 'Log in' : 'Create account'}</button>
          <p className="switch">
            {mode === 'login' ? 'New to WinterHelp?' : 'Already registered?'}{' '}
            <a onClick={switchMode}>{mode === 'login' ? 'Create an account' : 'Log in'}</a>
          </p>
        </form>
      </section>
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
      <div className="stats">
        <Stat n={list.length} label="Donations made" />
        <Stat n={list.reduce((s, d) => s + d.qty, 0)} label="Items given" />
        <Stat n={list.filter((d) => d.status === 'Delivered').length} label="Delivered" />
      </div>
      <form className="panel formrow" onSubmit={add}>
        <h3>Add a donation</h3>
        <Field label="Item"><input placeholder="Woolen blanket" value={f.item} onChange={set('item')} required /></Field>
        <Field label="Category">
          <select value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Quantity"><input type="number" min="1" value={f.qty} onChange={set('qty')} /></Field>
        <Field label="City"><input value={f.city} onChange={set('city')} required /></Field>
        <button className="primary">Add donation</button>
      </form>
      <div className="panel">
        <h3>Your donations</h3>
        <Table
          empty="No donations yet. Add your first one above and NGOs will see it."
          cols={[{ k: 'item', h: 'Item' }, { k: 'category', h: 'Category' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }, { k: 'createdAt', h: 'Added on' }]}
          rows={list}
        />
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
      <div className="stats">
        <Stat n={reqs.filter((r) => r.status === 'Open').length} label="Open requirements" />
        <Stat n={available.length} label="Donations available" />
        <Stat n={mine.length} label="Donations accepted" />
      </div>
      <form className="panel formrow" onSubmit={post}>
        <h3>Post a requirement</h3>
        <Field label="What do you need?"><input placeholder="50 woolen blankets" value={f.item} onChange={set('item')} required /></Field>
        <Field label="Quantity"><input type="number" min="1" value={f.qty} onChange={set('qty')} /></Field>
        <Field label="City"><input value={f.city} onChange={set('city')} required /></Field>
        <button className="primary">Post requirement</button>
      </form>
      <div className="panel">
        <h3>Donations you can accept</h3>
        <Table
          empty="No donations are waiting right now. Check back soon."
          cols={[{ k: 'item', h: 'Item' }, { k: 'category', h: 'Category' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'Donor' }]}
          rows={available}
          actions={(d) => <button className="sm" onClick={() => accept(d)}>Accept</button>}
        />
      </div>
      <div className="panel">
        <h3>Your requirements</h3>
        <Table
          empty="You have not posted any requirement yet."
          cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }]}
          rows={reqs}
          actions={(r) => r.status === 'Open' && <button className="sm" onClick={() => closeReq(r)}>Mark fulfilled</button>}
        />
      </div>
      <div className="panel">
        <h3>Donations you accepted</h3>
        <Table
          empty="Accepted donations will show up here."
          cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'status', h: 'Status' }]}
          rows={mine}
        />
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
    <>
      <div className="stats">
        <Stat n={dons.filter((d) => d.status === 'Accepted').length} label="Waiting for pickup" />
        <Stat n={dons.filter((d) => d.status === 'Picked Up').length} label="On the way" />
        <Stat n={dons.filter((d) => d.status === 'Delivered').length} label="Delivered" />
      </div>
      <div className="panel">
        <h3>Deliveries</h3>
        <Table
          empty="No deliveries yet. They appear here once an NGO accepts a donation."
          cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'From' }, { k: 'ngoName', h: 'To' }, { k: 'status', h: 'Status' }]}
          rows={dons}
          actions={(d) => next[d.status] && <button className="sm" onClick={() => move(d)}>Mark {next[d.status].toLowerCase()}</button>}
        />
      </div>
    </>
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
        <Stat n={data.users.length} label="Users" />
        <Stat n={data.donations.length} label="Donations" />
        <Stat n={data.donations.filter((d) => d.status === 'Delivered').length} label="Delivered" />
        <Stat n={data.requests.length} label="NGO requests" />
      </div>
      <div className="panel"><h3>Users</h3>
        <Table cols={[{ k: 'name', h: 'Name' }, { k: 'email', h: 'Email' }, { k: 'role', h: 'Role' }]} rows={data.users} actions={delBtn('users')} /></div>
      <div className="panel"><h3>Donations</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'donorName', h: 'Donor' }, { k: 'status', h: 'Status' }]} rows={data.donations} actions={delBtn('donations')} /></div>
      <div className="panel"><h3>NGO requests</h3>
        <Table cols={[{ k: 'item', h: 'Item' }, { k: 'qty', h: 'Qty' }, { k: 'city', h: 'City' }, { k: 'ngoName', h: 'NGO' }, { k: 'status', h: 'Status' }]} rows={data.requests} actions={delBtn('requests')} /></div>
    </>
  )
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('wh_user') || 'null'))
  const login = (u) => { localStorage.setItem('wh_user', JSON.stringify(u)); setUser(u) }
  const logout = () => { localStorage.removeItem('wh_user'); setUser(null) }
  if (!user) return <Landing onLogin={login} />
  const View = { donor: SantaWishes, ngo: NgoWishes, volunteer: SantaHelper, admin: AdminSanta }[user.role]
  return (
    <div className="app">
      <header>
        <div className="logo">Secret Santa</div>
        <div className="who">
          <span className="chip">{{ donor: 'Secret Santa', ngo: 'NGO', volunteer: "Santa's helper", admin: 'Admin' }[user.role]}</span>
          <span>{user.name}</span>
          <button className="ghost" onClick={logout}>Log out</button>
        </div>
      </header>
      <main>
        <div className="intro">
          <h1>Welcome, {user.name}</h1>
          <p>{SUBTITLE[user.role]}</p>
        </div>
        <View user={user} />
      </main>
    </div>
  )
}