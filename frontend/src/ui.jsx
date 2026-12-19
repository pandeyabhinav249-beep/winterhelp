export function Stat({ n, label }) {
  return (
    <div className="stat">
      <b>{n}</b>
      <span>{label}</span>
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Table({ cols, rows, actions, empty }) {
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