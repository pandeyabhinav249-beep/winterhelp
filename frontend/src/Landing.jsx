import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import './Landing.css'

const ROLES = [
  { v: 'donor', t: 'Donor', d: 'Give clothes, blankets or food' },
  { v: 'ngo', t: 'NGO', d: 'Post what your people need' },
  { v: 'volunteer', t: 'Volunteer', d: 'Pick up and deliver donations' },
]

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 45 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        dur: 8 + Math.random() * 10,
        delay: -Math.random() * 15,
        op: 0.35 + Math.random() * 0.5,
      })),
    []
  )
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <i
          key={f.id}
          style={{ left: f.left + '%', width: f.size, height: f.size, opacity: f.op, animationDuration: f.dur + 's', animationDelay: f.delay + 's' }}
        />
      ))}
    </div>
  )
}

function Scene() {
  return (
    <svg viewBox="0 0 640 360" className="scene" role="img" aria-label="A snowy cabin with a lit window">
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffc46b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="545" cy="68" r="26" fill="#fdf3d6" />
      <path d="M0 250 Q120 170 260 235 T520 220 T640 240 V360 H0Z" fill="#1b3358" />
      <g fill="#12304a">
        <polygon points="40,290 72,215 104,290" />
        <polygon points="50,255 72,190 94,255" />
        <polygon points="110,295 135,235 160,295" />
        <polygon points="470,290 505,210 540,290" />
        <polygon points="482,252 505,188 528,252" />
        <polygon points="550,295 580,225 610,295" />
      </g>
      <circle cx="335" cy="255" r="85" fill="url(#glow)" />
      <rect x="270" y="215" width="130" height="78" fill="#2b3a5c" />
      <polygon points="255,220 335,160 415,220" fill="#dfeaf5" />
      <polygon points="268,220 335,172 402,220" fill="#2b3a5c" />
      <rect x="318" y="236" width="36" height="32" rx="3" fill="#ffc46b" />
      <path d="M336 236V268M318 252H354" stroke="#8a5a10" strokeWidth="2" />
      <rect x="366" y="248" width="22" height="45" rx="2" fill="#1a2440" />
      <rect x="290" y="236" width="14" height="14" rx="2" fill="#ffc46b" opacity="0.5" />
      <path d="M0 292 Q160 255 330 288 T640 275 V360 H0Z" fill="#eaf3fb" />
      <path d="M0 330 Q200 300 400 328 T640 318 V360 H0Z" fill="#d3e2ef" />
    </svg>
  )
}

function AuthCard({ mode, setMode, role, setRole, onLogin, onBack }) {
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    try {
      const u = mode === 'login' ? await api.login(f.email, f.password) : await api.register({ ...f, role })
      onLogin(u)
    } catch (x) {
      setErr(x.message)
    }
  }
  return (
    <div className="authpage">
      <Snow />
      <form className="authcard" onSubmit={submit}>
        <a className="back" onClick={onBack}>Back to home</a>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        <p className="hint">{mode === 'login' ? 'Log in to manage your donations.' : 'Choose how you want to help this winter.'}</p>
        {mode === 'register' && (
          <>
            <div className="roles">
              {ROLES.map((r) => (
                <button type="button" key={r.v} className={'role' + (role === r.v ? ' on' : '')} onClick={() => setRole(r.v)}>
                  <b>{r.t}</b>
                  <span>{r.d}</span>
                </button>
              ))}
            </div>
            <label className="field">
              <span>{role === 'ngo' ? 'Organisation name' : 'Your name'}</span>
              <input value={f.name} onChange={set('name')} required />
            </label>
          </>
        )}
        <label className="field">
          <span>Email</span>
          <input type="email" value={f.email} onChange={set('email')} required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={f.password} onChange={set('password')} required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="primary">{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <p className="switch">
          {mode === 'login' ? 'New to WinterHelp?' : 'Already registered?'}{' '}
          <a onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr('') }}>
            {mode === 'login' ? 'Create an account' : 'Log in'}
          </a>
        </p>
      </form>
    </div>
  )
}

export default function Landing({ onLogin }) {
  const [view, setView] = useState('home')
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('donor')
  const [counts, setCounts] = useState({ total: 0, delivered: 0, ngos: 0 })
  useEffect(() => {
    Promise.all([api.getAll('donations'), api.getAll('users')]).then(([d, u]) =>
      setCounts({
        total: d.length,
        delivered: d.filter((x) => x.status === 'Delivered').length,
        ngos: u.filter((x) => x.role === 'ngo').length,
      })
    )
  }, [])
  const open = (m, r) => { setMode(m); if (r) setRole(r); setView('auth'); window.scrollTo(0, 0) }

  if (view === 'auth')
    return (
      <div className="lp">
        <AuthCard mode={mode} setMode={setMode} role={role} setRole={setRole} onLogin={onLogin} onBack={() => setView('home')} />
      </div>
    )

  return (
    <div className="lp">
      <div className="sky">
        <Snow />
        <nav className="nav">
          <div className="logo">WinterHelp</div>
          <button className="btn-line" onClick={() => open('login')}>Log in</button>
        </nav>
        <div className="hero">
          <div>
            <h1>No one should spend winter in the cold.</h1>
            <p>
              WinterHelp connects people with spare blankets, jackets and meals to NGOs that know who needs them,
              and to volunteers who carry them there.
            </p>
            <div className="cta">
              <button className="btn-amber" onClick={() => open('register', 'donor')}>Donate something</button>
              <button className="btn-line" onClick={() => open('register', 'ngo')}>Register your NGO</button>
            </div>
          </div>
          <Scene />
        </div>
      </div>

      <div className="strip">
        <div className="strip-in">
          <div><b>{counts.total}</b><span>donations listed</span></div>
          <div><b>{counts.delivered}</b><span>delivered</span></div>
          <div><b>{counts.ngos}</b><span>NGOs on board</span></div>
        </div>
      </div>

      <section className="how">
        <h2>From your cupboard to someone who needs it</h2>
        <div className="steps">
          <div className="step"><i>1</i><h3>Donor lists an item</h3><p>Add a blanket, jacket or meal with your city. It appears for NGOs straight away.</p></div>
          <div className="step"><i>2</i><h3>NGO accepts it</h3><p>NGOs post what they need and accept the donations that match.</p></div>
          <div className="step"><i>3</i><h3>Volunteer delivers</h3><p>A volunteer picks it up and updates the status until it is delivered.</p></div>
        </div>
      </section>

      <section className="how">
        <h2>Pick how you want to help</h2>
        <div className="steps">
          {ROLES.map((r) => (
            <button key={r.v} className="rolecard" onClick={() => open('register', r.v)}>
              <h3>{r.t}</h3>
              <p>{r.d}</p>
              <span>Register as {r.t.toLowerCase()}</span>
            </button>
          ))}
        </div>
      </section>

      <footer className="foot">WinterHelp, built for WeMakeDevs Winter Hacks 2026 with AWS.</footer>
    </div>
  )
}