import { useState } from 'react'
import { stages } from './domain/workflow.js'
import { pages } from '../../app/Workspace.jsx'
import OrdersTable from './components/OrdersTable.jsx'
import Editor from './components/OrderDialog.jsx'

const queues = {
  quotes: [0],
  orders: [1, 2, 3, 4, 5, 6],
  proofs: [1, 2],
  production: [2, 3],
  delivery: [4],
  finance: [5],
  invoices: [5, 6],
}

export default function OrdersPage({ page, orders, save }) {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [selected, select] = useState(null)
  const visible = orders.filter(
    (o) =>
      queues[page].includes(o.stage) &&
      (!status || o.stage === Number(status)) &&
      [o.id, o.client, o.product].join(' ').includes(query.trim().replace(/^#/, '')),
  )
  function commit(order) {
    save(order)
    select(null)
    setStatus('')
    setQuery('')
  }
  return (
    <>
      <header>
        <h1>{pages[page]}</h1>
        {['quotes', 'orders'].includes(page) && (
          <button
            className="primary"
            onClick={() => {
              location.hash = 'estimate'
            }}
          >
            ＋ عرض سعر جديد
          </button>
        )}
      </header>
      <article>
        <header>
          <h2>سجل الطلبات ({visible.length})</h2>
          {queues[page].length > 1 && (
            <select aria-label="الحالة" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">كل الحالات</option>
              {queues[page].map((id) => (
                <option key={id} value={id}>
                  {stages[id]}
                </option>
              ))}
            </select>
          )}
          <input
            type="search"
            aria-label="بحث"
            placeholder="بحث بالرقم أو العميل أو المطبوع"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </header>
        <OrdersTable visible={visible} select={select} />
      </article>
      {selected !== null && (
        <Editor
          order={orders.find((o) => o.id === selected)}
          nextId={Math.max(0, ...orders.map((o) => o.id)) + 1}
          close={() => select(null)}
          save={(order) => {
            commit(order)
            if (selected === 'new') location.hash = 'quotes'
          }}
        />
      )}
    </>
  )
}
