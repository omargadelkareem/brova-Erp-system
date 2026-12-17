import { useState } from 'react'
import { actions, advance, stages, revise, quote } from '../domain/workflow.js'
import { cents, money } from '../../../shared/money.js'

export default function Editor({ order, save, close, nextId }) {
  const stage = order?.stage
  const [error, setError] = useState('')
  function commit(create) {
    try {
      const next = create()
      if (next === order) throw new Error('راجع قيمة العملية واعتماد النسخة الحالية')
      save(next)
    } catch (err) { setError(err.message) }
  }
  function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!order) {
      commit(() => quote(nextId, { ...data, qty: Number(data.qty), total: cents(data.total) }))
    } else {
      commit(() => advance(order, stage === 3 ? Number(data.waste) : cents(data.deposit || 0)))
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
        {(stage === 1 || stage === 2) && <button type="button" onClick={() => commit(() => revise(order))}>تسجيل نسخة جديدة وإعادة طلب الاعتماد</button>}
        {stage === 3 && <label>الكمية الهالكة فوق المطلوب<input name="waste" required type="number" min="0" max="999999999" /></label>}
        {order.waste != null && <span>السليم {order.qty} · الهالك {order.waste}</span>}
        {stage === 5 && order.total > order.paid && <label>دفعة تحصيل بالجنيه
          <input required name="deposit" type="number" min="0.01" step="0.01"
            max={(order.total - order.paid) / 100} defaultValue={(order.total - order.paid) / 100} />
        </label>}
        {!!order.history?.length && <details><summary>سجل العمليات</summary>
          {order.history.map((entry, i) => <div key={i}>
            {new Date(entry.at).toLocaleString('ar-EG')} · {entry.action} · نسخة {entry.version}
            {entry.payment > 0 && ' · ' + money(entry.payment)}
          </div>)}
        </details>}
        {actions[stage] && <button className="primary">{stage === 5 && order.total === order.paid ? 'إغلاق الطلب' : actions[stage]}</button>}
      </>}
      {error && <p role="alert">{error}</p>}
    </form>
  </dialog>
}

