import { useEffect, useState } from 'react'
import { api } from './api'
import { Stat, Table } from './ui'

const ROLE_NAME = { donor: 'Secret Santa', ngo: 'NGO', volunteer: "Santa's helper", admin: 'Admin' }

export default function AdminSanta() {
  const [users, setUsers] = useState([])
  const [wishes, setWishes] = useState([])
  const load = async () => {
    setUsers(await api.getAll('users'))
    setWishes(await api.getAll('wishes'))
  }
  useEffect(() => { load() }, [])
  const del = async (table, id) => { await api.remove(table, id); load() }

  const userRows = users.map((u) => ({ ...u, roleName: ROLE_NAME[u.role] || u.role }))
  const wishRows = wishes.map((w) => ({ ...w, budgetText: '₹' + w.budget, santa: w.donorName || '-' }))
  const sponsored = wishes.filter((w) => w.status !== 'Open').reduce((s, w) => s + w.budget, 0)

  return (
    <>
      <div className="stats">
        <Stat n={users.length} label="Users" />
        <Stat n={wishes.length} label="Winter wishes" />
        <Stat n={wishes.filter((w) => w.status === 'Delivered').length} label="Gifts delivered" />
        <Stat n={'₹' + sponsored} label="Sponsored so far" />
      </div>

      <div className="panel">
        <h3>Winter wishes</h3>
        <Table
          empty="No wishes yet."
          cols={[{ k: 'code', h: 'Wish' }, { k: 'ngoName', h: 'NGO' }, { k: 'city', h: 'City' }, { k: 'itemsText', h: 'Gift' }, { k: 'budgetText', h: 'Budget' }, { k: 'santa', h: 'Secret Santa' }, { k: 'status', h: 'Status' }]}
          rows={wishRows}
          actions={(w) => <button className="sm danger" onClick={() => del('wishes', w.id)}>Delete</button>}
        />
      </div>

      <div className="panel">
        <h3>Users</h3>
        <Table
          cols={[{ k: 'name', h: 'Name' }, { k: 'email', h: 'Email' }, { k: 'roleName', h: 'Role' }]}
          rows={userRows}
          actions={(u) => u.role !== 'admin' && <button className="sm danger" onClick={() => del('users', u.id)}>Delete</button>}
        />
      </div>
    </>
  )
}