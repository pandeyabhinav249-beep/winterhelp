import { useEffect, useState } from 'react'
import { api } from './api'
import { Stat, Table } from './ui'

const NEXT = { Ready: 'Picked Up', 'Picked Up': 'Delivered' }
const BTN = { Ready: 'Mark picked up', 'Picked Up': 'Mark delivered' }

export default function SantaHelper() {
  const [wishes, setWishes] = useState([])
  const load = async () =>
    setWishes((await api.getAll('wishes')).filter((w) => ['Ready', 'Picked Up', 'Delivered'].includes(w.status)))
  useEffect(() => { load() }, [])
  const move = async (w) => { await api.update('wishes', w.id, { status: NEXT[w.status] }); load() }
  const rows = wishes.map((w) => ({ ...w, budgetText: '₹' + w.budget }))

  return (
    <>
      <div className="stats">
        <Stat n={wishes.filter((w) => w.status === 'Ready').length} label="Waiting for pickup" />
        <Stat n={wishes.filter((w) => w.status === 'Picked Up').length} label="On the way" />
        <Stat n={wishes.filter((w) => w.status === 'Delivered').length} label="Delivered" />
      </div>
      <div className="panel">
        <h3>Gifts to deliver</h3>
        <Table
          empty="No gifts are ready yet. They appear here once an NGO marks a sponsored gift as ready."
          cols={[{ k: 'code', h: 'Wish' }, { k: 'itemsText', h: 'Gift' }, { k: 'city', h: 'City' }, { k: 'ngoName', h: 'Pick up from' }, { k: 'status', h: 'Status' }]}
          rows={rows}
          actions={(w) => NEXT[w.status] && <button className="sm" onClick={() => move(w)}>{BTN[w.status]}</button>}
        />
      </div>
    </>
  )
}