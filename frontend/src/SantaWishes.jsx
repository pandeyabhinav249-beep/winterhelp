import { useEffect, useState } from 'react'
import { api } from './api'
import { Stat, Field } from './ui'

const STEPS = ['Sponsored', 'Ready', 'Picked Up', 'Delivered']
const LABEL = { Sponsored: 'Sponsored', Ready: 'Gift ready', 'Picked Up': 'On the way', Delivered: 'Delivered' }

function Progress({ status }) {
  const at = STEPS.indexOf(status)
  return (
    <div className="progress">
      {STEPS.map((s, i) => (
        <div key={s} className={'pstep' + (i <= at ? ' done' : '')}>
          <i />
          <span>{LABEL[s]}</span>
        </div>
      ))}
    </div>
  )
}

export default function SantaWishes({ user }) {
  const [wishes, setWishes] = useState([])
  const [budget, setBudget] = useState('')
  const [skipped, setSkipped] = useState([])
  const [card, setCard] = useState(null)
  const [msg, setMsg] = useState('')

  const load = async () => setWishes(await api.getAll('wishes'))
  useEffect(() => { load() }, [])

  const mine = wishes.filter((w) => w.donorId === user.id)
  const open = wishes.filter((w) => w.status === 'Open')

  const pick = (skip) => {
    const pool = open.filter((w) => !skip.includes(w.id))
    if (!pool.length) {
      setCard(null)
      setSkipped([])
      setMsg(open.length ? 'That was the last open wish. Open again to start over.' : 'No open wishes right now. Please check back soon.')
      return
    }
    const b = Number(budget)
    const sorted = b > 0
      ? [...pool].sort((x, y) => Math.abs(x.budget - b) - Math.abs(y.budget - b))
      : [...pool].sort(() => Math.random() - 0.5)
    setCard(sorted[0])
    setMsg('')
  }
  const another = () => {
    const s = [...skipped, card.id]
    setSkipped(s)
    pick(s)
  }
  const sponsor = async () => {
    await api.update('wishes', card.id, { status: 'Sponsored', donorId: user.id, donorName: user.name })
    setCard(null)
    setSkipped([])
    setMsg('Thank you, Secret Santa! Your gift is now listed under My gifts below.')
    load()
  }

  return (
    <>
      <div className="stats">
        <Stat n={mine.length} label="Gifts sponsored" />
        <Stat n={mine.filter((w) => w.status === 'Delivered').length} label="Delivered" />
        <Stat n={'₹' + mine.reduce((s, w) => s + w.budget, 0)} label="Total gifted" />
      </div>

      <div className="panel">
        <h3>Open a mystery wish</h3>
        <p className="empty">You will see the need and the budget, never who the family is.</p>
        <div className="mrow">
          <Field label="Your budget in ₹ (optional)">
            <input type="number" min="0" placeholder="1000" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </Field>
          <button className="primary" onClick={() => pick([])}>Open a mystery wish</button>
        </div>
        {msg && <p className="note">{msg}</p>}

        {card && (
          <div className="wishcard">
            <div className="wc-top">
              <b>Winter Wish #{card.code}</b>
              {Number(budget) > 0 && skipped.length === 0 && <span className="match">Closest to your budget</span>}
            </div>
            <p className="wc-who">A family in {card.city} needs some warmth this winter. ({card.family})</p>
            <ul>
              {card.items.map((it) => <li key={it.name}>{it.qty} x {it.name}</li>)}
            </ul>
            <div className="wc-price"><span>Estimated gift</span><b>₹{card.budget}</b></div>
            <div className="wc-actions">
              <button className="primary" onClick={sponsor}>Become their Secret Santa</button>
              <button className="outline" onClick={another}>Show another wish</button>
            </div>
          </div>
        )}
      </div>

      <div className="panel">
        <h3>My gifts</h3>
        {mine.length === 0 && <p className="empty">No gifts yet. Open a mystery wish above to send your first one.</p>}
        {mine.map((w) => (
          <div className="gift" key={w.id}>
            <div className="ghead"><b>Wish #{w.code}</b><span>₹{w.budget}</span></div>
            <p>{w.itemsText}</p>
            <Progress status={w.status} />
            {w.status === 'Delivered' && <p className="thanks">Your Secret Santa has made someone's winter warmer!</p>}
          </div>
        ))}
      </div>
    </>
  )
}