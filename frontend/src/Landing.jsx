import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import './Landing.css'

const ROLES = [
  { v: 'donor', t: 'Secret Santa', d: 'Sponsor a gift for a family you will never meet.', c: 'red' },
  { v: 'ngo', t: 'NGO', d: 'Post winter wishes for the families you serve.', c: 'green' },
  { v: 'volunteer', t: "Santa's helper", d: 'Pick up gifts and carry them to the door.', c: 'gold' },
]

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        dur: 9 + Math.random() * 10,
        delay: -Math.random() * 15,
        op: 0.3 + Math.random() * 0.5,
      })),
    []
  )
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <i key={f.id} style={{ left: f.left + '%', width: f.size, height: f.size, opacity: f.op, animationDuration: f.dur + 's', animationDelay: f.delay + 's' }} />
      ))}
    </div>
  )
}

function GiftIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="9" width="18" height="12" rx="2" fill="#b4232f" />
      <rect x="10.5" y="9" width="3" height="12" fill="#f2b84b" />
      <rect x="2" y="6" width="20" height="4" rx="1.5" fill="#d12f3c" />
      <path d="M12 6c-1-3-5-3.5-5-1.2C7 6 9 6 12 6zm0 0c1-3 5-3.5 5-1.2C17 6 15 6 12 6z" fill="#f2b84b" />
    </svg>
  )
}

function Gift({ x, y, w, h, body, rib }) {
  const cx = x + w / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="5" fill={body} />
      <rect x={cx - 7} y={y} width="14" height={h} fill={rib} />
      <rect x={x} y={y + h / 2 - 6} width={w} height="12" fill={rib} opacity="0.92" />
      <ellipse cx={cx - 12} cy={y - 5} rx="14" ry="8" fill={rib} transform={`rotate(-22 ${cx - 12} ${y - 5})`} />
      <ellipse cx={cx + 12} cy={y - 5} rx="14" ry="8" fill={rib} transform={`rotate(22 ${cx + 12} ${y - 5})`} />
      <circle cx={cx} cy={y - 2} r="6" fill={rib} />
    </g>
  )
}

function Gifts() {
  return (
    <svg viewBox="0 0 360 120" className="gifts" role="img" aria-label="Wrapped gifts in the snow">
      <ellipse cx="180" cy="112" rx="170" ry="7" fill="rgba(255,255,255,.18)" />
      <Gift x={30} y={62} w={96} h={46} body="#1f5d4a" rib="#f2b84b" />
      <Gift x={140} y={30} w={84} h={78} body="#b4232f" rib="#fff1cf" />
      <Gift x={238} y={70} w={92} h={38} body="#e9b44c" rib="#b4232f" />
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
        <h2>{mode === 'login' ? 'Welcome back' : 'Join Secret Santa'}</h2>
        <p className="hint">{mode === 'login' ? 'Log in to see your gifts and wishes.' : "Choose your part in making someone's winter warmer."}</p>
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
            {role === 'donor' && <p className="hint">Your name is never shown to the family you help.</p>}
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
          {mode === 'login' ? 'New here?' : 'Already registered?'}{' '}
          <a onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr('') }}>
            {mode === 'login' ? 'Join as a Secret Santa' : 'Log in'}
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
  const [counts, setCounts] = useState({ wishes: 0, delivered: 0, ngos: 0 })
  useEffect(() => {
    Promise.all([api.getAll('wishes'), api.getAll('users')])
      .then(([w, u]) =>
        setCounts({
          wishes: w.length,
          delivered: w.filter((x) => x.status === 'Delivered').length,
          ngos: u.filter((x) => x.role === 'ngo').length,
        })
      )
      .catch(() => {})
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
      <header className="sky">
        <Snow />
        <div className="wrap">
          <nav className="nav">
            <div className="brand"><GiftIcon /><span>Secret Santa</span></div>
            <button className="btn-line" onClick={() => open('login')}>Log in</button>
          </nav>
          <div className="hero">
            <div className="copy">
              <h1>Be a stranger's Santa this winter.</h1>
              <p>
                Sponsor a warm gift for a family you will never meet. They will never know your name.
                You will know it reached them.
              </p>
              <div className="cta">
                <button className="btn-red" onClick={() => open('register', 'donor')}>Open a mystery wish</button>
                <button className="btn-line" onClick={() => open('register', 'ngo')}>I run an NGO</button>
              </div>
            </div>
            <div className="stage">
              <div className="tag">
                <div className="tag-top">
                  <h3>Winter Wish #WH102</h3>
                  <span className="eg">Example</span>
                </div>
                <p className="who">A family needs some warmth this winter.</p>
                <ul>
                  <li>1 warm blanket</li>
                  <li>2 sweaters</li>
                  <li>1 pair of socks</li>
                </ul>
                <div className="price"><span>Estimated gift</span><b>₹1,200</b></div>
                <div className="tagbtn">Become their Secret Santa</div>
              </div>
              <Gifts />
            </div>
          </div>
        </div>
      </header>
      <div className="candy" aria-hidden="true" />

      <section className="strip">
        <div className="wrap strip-in">
          <div><b>{counts.wishes}</b><span>winter wishes posted</span></div>
          <div><b>{counts.delivered}</b><span>gifts delivered</span></div>
          <div><b>{counts.ngos}</b><span>NGOs on board</span></div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <h2>How a gift travels</h2>
          <div className="grid four">
            <div className="step"><i>1</i><h3>An NGO posts a wish</h3><p>A family's winter needs, turned into a gift list with a budget.</p></div>
            <div className="step"><i>2</i><h3>You open a mystery wish</h3><p>You see the need and the budget, never the family's identity.</p></div>
            <div className="step"><i>3</i><h3>The gift is delivered</h3><p>The NGO prepares it and a helper carries it to the door.</p></div>
            <div className="step"><i>4</i><h3>You get the message</h3><p>"Your Secret Santa has made someone's winter warmer."</p></div>
          </div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <h2>Choose your part</h2>
          <div className="grid three">
            {ROLES.map((r) => (
              <button key={r.v} className={'rolecard ' + r.c} onClick={() => open('register', r.v)}>
                <h3>{r.t}</h3>
                <p>{r.d}</p>
                <span>Join as {r.t}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">Secret Santa: Spread the Warmth. Built for WeMakeDevs Winter Hacks 2026 with AWS.</div>
      </footer>
    </div>
  )
}