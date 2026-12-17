import { useState } from 'react'
import { actions, advance, samples, stages } from './orders'
import './App.css'

const key = 'brova.demo.v1'
const money = value => (value / 100).toLocaleString('ar-EG-u-nu-latn') + ' ج.م'
const cents = value => Math.round(Number(value) * 100)
const groups = [
  ['كل الطلبات', () => true],
  ['بانتظار الاعتماد', o => o.stage === 1],
  ['قيد الإنتاج', o => o.stage === 3],
  ['جاهز للتسليم', o => o.stage === 4],
]

function Editor({ order, save, close, nextId }) {
  const stage = order?.stage
  function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!order) {
      save({
        id: nextId, client: data.client.trim(), product: data.product.trim(),
        due: data.due, qty: Number(data.qty), total: cents(data.total),
        paid: 0, version: 1, approved: null, stage: 0, waste: null,
      })
    } else {
      save(advance(order, stage === 0 ? cents(data.deposit) : Number(data.waste || 0)))
    }
  }

  return <dialog aria-label="بيانات الطلب" ref={el => { if (el && !el.open) el.showModal() }} onCancel={close}>
    <header><h2>{order ? 'طلب #' + order.id : 'عرض سعر جديد'}</h2>
      <button type="button" onClick={close} aria-label="إغلاق">×</button></header>
    <form onSubmit={submit}>
      {!order ? <>
        <label>اسم العميل<input name="client" required pattern=".*\\S.*" /></label>
        <label>المطبوع<input name="product" required pattern=".*\\S.*" /></label>
        <label>الكمية المطلوبة<input type="number" name="qty" min="1" max="999999999" required /></label>
        <label>إجمالي السعر بالجنيه<input type="number" name="total" min="0.01" max="999999999" step="0.01" required /></label>
        <label>تاريخ التسليم<input type="date" name="due" required /></label>
        <button className="primary">حفظ عرض السعر</button>
      </> : <>
        <strong>{order.client} · {order.product} × {order.qty}</strong>
        <span>{stages[stage]} · التسليم {order.due}</span>
        <section>الإجمالي {money(order.total)} · المدفوع {money(order.paid)}
          <br />المتبقي {money(order.total - order.paid)}</section>
        {stage === 0 && <label>العربون بالجنيه<input required type="number" name="deposit" min="0" max={order.total / 100} step="0.01" /></label>}
        {stage > 0 && <span>بروفة رقم {order.version} · {order.approved === order.version ? 'معتمدة' : 'لم تعتمد بعد'}</span>}
        {(stage === 1 || stage === 2) && <button type="button" onClick={() => save({
          ...order, version: order.version + 1, approved: null, stage: 1,
        })}>تسجيل نسخة جديدة وإعادة طلب الاعتماد</button>}
        {stage === 3 && <label>الكمية الهالكة فوق المطلوب<input name="waste" required type="number" min="0" max="999999999" /></label>}
        {order.waste != null && <span>السليم {order.qty} · الهالك {order.waste}</span>}
        {actions[stage] && <button className="primary">{actions[stage]}</button>}
      </>}
    </form>
  </dialog>
}

export default function App() {
  const [orders, setOrders] = useState(() => JSON.parse(localStorage.getItem(key)) ?? samples())
  const [filter, setFilter] = useState(0)
  const [query, setQuery] = useState('')
  const [selected, select] = useState(null)
  const visible = orders.filter(groups[filter][1]).filter(o =>
    [o.id, o.client, o.product].join(' ').includes(query.trim().replace(/^#/, '')))
  function save(order) {
    const next = [order, ...orders.filter(o => o.id !== order.id)]
    localStorage.setItem(key, JSON.stringify(next))
    setOrders(next)
    setQuery('')
    setFilter(0)
    select(null)
  }
  return <>
    <nav><b>بروفة</b><span>إدارة المطبعة</span><small>نسخة تجريبية · حفظ محلي</small></nav>
    <main>
      <header><h1>أوامر الشغل</h1><button className="primary" onClick={() => select('new')}>＋ عرض سعر جديد</button></header>
      <div className="cards">{groups.map(([name, match], i) =>
        <button key={name} aria-pressed={filter === i} onClick={() => setFilter(i)}>
          {name}<b>{orders.filter(match).length}</b>
        </button>)}</div>
      <article>
        <header><h2>سجل الطلبات ({visible.length})</h2>
          <input type="search" aria-label="بحث" placeholder="بحث بالرقم أو العميل أو المطبوع" value={query} onChange={e => setQuery(e.target.value)} />
        </header>
        <div className="scroll"><table>
          <thead><tr>{['رقم الطلب','العميل','المطبوع','الكمية','التسليم','الحالة','المتبقي','التفاصيل'].map(title => <th key={title}>{title}</th>)}</tr></thead>
          <tbody>{visible.map(o => <tr key={o.id}>
            <td><bdi>#{o.id}</bdi></td><td><strong>{o.client}</strong></td><td>{o.product}</td>
            <td>{o.qty}</td><td>{o.due}</td><td><span className={'tag s' + o.stage}>{stages[o.stage]}</span></td>
            <td>{money(o.total - o.paid)}</td><td><button onClick={() => select(o.id)}>فتح ←</button></td>
          </tr>)}</tbody>
        </table></div>
        {!visible.length && <p>مفيش طلبات مطابقة. جرّب تغيير البحث أو الفلتر.</p>}
      </article>
    </main>
    {selected !== null && <Editor order={orders.find(o => o.id === selected)}
      nextId={Math.max(0, ...orders.map(o => o.id)) + 1} close={() => select(null)} save={save} />}
  </>
}
