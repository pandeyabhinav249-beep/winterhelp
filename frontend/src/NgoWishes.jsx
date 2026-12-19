import { useEffect, useState } from 'react'
import { api } from './api'
import { Stat, Field, Table } from './ui'

const PRICES = { 'Warm blanket': 450, 'Adult sweater': 400, 'Child sweater': 300, 'Pair of socks': 80, 'Woolen cap': 100 }

function suggestKit(adults, children) {
  const people = adults + children
  const items = []
  if (adults) items.push({ name: 'Adult sweater', qty: adults })
  if (children) items.push({ name: 'Child sweater', qty: children })
  items.push({ name: 'Warm blanket', qty: Math.max(1, Math.ceil(people / 2)) })
  items.push({ name: 'Pair of socks', qty: people })
  if (children) items.push({ name: 'Woolen cap', qty: children })
  return items.map((i) => ({ ...i, price: PRICES[i.name] }))
}
const total = (items) => items.reduce((s, i) => s + i.qty * i.price, 0)
const summary = (items) => items.map((i) => i.qty + ' x ' + i.name).join(', ')

export default function NgoWishes({ user }) {
  const [wishes, setWishes] = useState([])
  const [f, setF] = useState({ city: '', adults: 2, children: 1 })
  const [items, setItems] = useState([])
  const load = async () => setWishes((await api.getAll('wishes')).filter((w) => w.ngoId === user.id))
  useEffect(() => { load() }, [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const suggest = () => setItems(suggestKit(Number(f.adults), Number(f.children)))
  const setQty = (i, q) => setItems(items.map((it, idx) => (idx === i ? { ...it, qty: Math.max(0, Number(q)) } : it)))
  const post = async (e) => {
    e.preventDefault()
    const final = items.filter((i) => i.qty > 0)
    if (!final.length) return
    await api.create('wishes', {
      code: 'WH' + Math.floor(100 + Math.random() * 900),
      ngoId: user.id,
      ngoName: user.name,
      city: f.city,
      family: f.adults + ' adults, ' + f.children + ' children',
      items: final,
      itemsText: summary(final),
      budget: total(final),
      status: 'Open',
    })
    setItems([])
    setF({ ...f, city: '' })
    load()
  }
  const ready = async (w) => { await api.update('wishes', w.id, { status: 'Ready' }); load() }
  const rows = wishes.map((w) => ({ ...w, budgetText: '₹' + w.budget, sponsor: w.donorId ? 'A Secret Santa' : '-' }))

  return (
    <>
      <div className="stats">
        <Stat n={wishes.filter((w) => w.status === 'Open').length} label="Open wishes" />
        <Stat n={wishes.filter((w) => ['Sponsored', 'Ready', 'Picked Up'].includes(w.status)).length} label="Being fulfilled" />
        <Stat n={wishes.filter((w) => w.status === 'Delivered').length} label="Delivered" />
      </div>

      <form className="panel formrow" onSubmit={post}>
        <h3>Create a Winter Wish</h3>
        <Field label="City"><input value={f.city} onChange={set('city')} required /></Field>
        <Field label="Adults"><input type="number" min="0" value={f.adults} onChange={set('adults')} /></Field>
        <Field label="Children"><input type="number" min="0" value={f.children} onChange={set('children')} /></Field>
        <button type="button" className="sm" onClick={suggest}>Suggest kit</button>

        {items.length > 0 && (
          <div style={{ gridColumn: '1 / -1' }}>
            <p className="empty">Suggested kit. Change any quantity, then post the wish.</p>
            <Table
              cols={[{ k: 'name', h: 'Item' }, { k: 'price', h: 'Price (₹)' }]}
              rows={items.map((it, i) => ({ ...it, id: i }))}
              actions={(r) => <input type="number" min="0" style={{ width: 80 }} value={items[r.id].qty} onChange={(e) => setQty(r.id, e.target.value)} />}
            />
            <p><b>Estimated budget: ₹{total(items)}</b></p>
            <button className="primary">Post wish</button>
          </div>
        )}
      </form>

      <div className="panel">
        <h3>Your wishes</h3>
        <Table
          empty="No wishes yet. Fill the form above and press Suggest kit."
          cols={[{ k: 'code', h: 'Wish' }, { k: 'family', h: 'Family' }, { k: 'city', h: 'City' }, { k: 'itemsText', h: 'Gift' }, { k: 'budgetText', h: 'Budget' }, { k: 'sponsor', h: 'Sponsor' }, { k: 'status', h: 'Status' }]}
          rows={rows}
          actions={(w) => w.status === 'Sponsored' && <button className="sm" onClick={() => ready(w)}>Gift is ready</button>}
        />
      </div>
    </>
  )
}