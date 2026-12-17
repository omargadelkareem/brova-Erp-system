import { useState } from 'react'
export function download(name, value) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([value], { type: 'text/plain;charset=utf-8' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
export function Grid({ title, headers, rows, tools, actions }) {
  const [q, search] = useState('')
  const list = rows.filter((row) => row.join(' ').includes(q.trim()))
  function csv() {
    const cell = (v) =>
      '"' +
      String(v ?? '')
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""') +
      '"'
    download(
      title + '.csv',
      '\uFEFF' + [headers, ...list].map((row) => row.map(cell).join(',')).join('\r\n'),
    )
  }
  return (
    <article>
      <header>
        <h2>
          {title} · {list.length}
        </h2>
        {tools}
        <input
          type="search"
          placeholder="بحث في السجل"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={csv}>CSV</button>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
              {actions && <th>إجراء</th>}
            </tr>
          </thead>
          <tbody>
            {list.map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>{v ?? '—'}</td>
                ))}
                {actions && <td>{actions(rows.indexOf(row))}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && <p>لا توجد سجلات مطابقة</p>}
    </article>
  )
}
export function Modal({ title, close, children }) {
  return (
    <dialog
      aria-label={title}
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      onCancel={close}
    >
      <header>
        <h2>{title}</h2>
        <button onClick={close}>إغلاق ×</button>
      </header>
      {children}
    </dialog>
  )
}
export function Fields({ fields, values = {} }) {
  return Object.entries(fields).map(([key, [label, type = 'text', min = 0]]) => (
    <label key={key}>
      {label}
      {Array.isArray(type) ? (
        <select required name={key} defaultValue={values[key] ?? ''}>
          <option value="">اختر…</option>
          {type.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ) : (
        <input
          required
          name={key}
          type={type}
          defaultValue={values[key]}
          min={min}
          step="any"
          pattern={type === 'text' ? '.*\\S.*' : undefined}
        />
      )}
    </label>
  ))
}
export function Form({ fields, values, submit, children, label = 'حفظ' }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const data = Object.fromEntries(new FormData(e.currentTarget))
        for (const k in data)
          data[k] = fields[k]?.[1] === 'number' ? Number(data[k]) : data[k].trim()
        submit(data)
      }}
    >
      <Fields fields={fields} values={values} />
      {children}
      <button className="primary">{label}</button>
    </form>
  )
}
