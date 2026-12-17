import { useERP } from '../../../app/store'
import { produce, deliver } from '../domain/workflow'
import { useState } from 'react'
import { actions, advance, stages, revise, quote } from '../domain/workflow.js'
import { cents, money } from '../../../shared/money.js'

export default function Editor({ order, save, close, nextId }) {
  const [preview, setPreview] = useState(order?.preview ?? '')
  const { db } = useERP()
  function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 350000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      return setError('اختار صورة PNG أو JPEG أو WebP أقل من 350 كيلوبايت')
    const reader = new FileReader()
    reader.onload = () => {
      setPreview(reader.result)
      setError('')
    }
    reader.readAsDataURL(file)
  }
  const stage = order?.stage
  const [error, setError] = useState('')
  function commit(create) {
    try {
      const next = create()
      if (next === order) throw new Error('راجع قيمة العملية واعتماد النسخة الحالية')
      save(next)
    } catch (err) {
      setError(err.message)
    }
  }
  function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!order) {
      commit(() => quote(nextId, { ...data, qty: Number(data.qty), total: cents(data.total) }))
    } else if (stage === 3) commit(() => produce(order, +data.gross, +data.waste, data.reason))
    else if (stage === 4) commit(() => deliver(order, +data.ship))
    else if (stage === 2)
      commit(() => {
        const next = advance(order)
        return next === order ? order : { ...next, machine: data.machine }
      })
    else if (stage === 1) commit(() => ({ ...advance(order), signer: data.signer, preview }))
    else {
      commit(() => advance(order, cents(data.deposit || 0)))
    }
  }

  return (
    <dialog
      aria-label="بيانات الطلب"
      ref={(el) => {
        if (el && !el.open) el.showModal()
      }}
      onCancel={close}
    >
      <header>
        <h2>{order ? 'طلب #' + order.id : 'عرض سعر جديد'}</h2>
        <button type="button" onClick={close} aria-label="إغلاق">
          ×
        </button>
      </header>
      <form onSubmit={submit}>
        {!order ? (
          <>
            <label>
              اسم العميل
              <input name="client" required pattern=".*\\S.*" />
            </label>
            <label>
              المطبوع
              <input name="product" required pattern=".*\\S.*" />
            </label>
            <label>
              الكمية المطلوبة
              <input type="number" name="qty" min="1" max="999999999" required />
            </label>
            <label>
              إجمالي السعر بالجنيه
              <input type="number" name="total" min="0.01" max="999999999" step="0.01" required />
            </label>
            <label>
              تاريخ التسليم
              <input type="date" name="due" required />
            </label>
            <button className="primary">حفظ عرض السعر</button>
          </>
        ) : (
          <>
            <div className="document">
              <h2>
                {db.company} · {stage === 0 ? 'عرض سعر' : stage >= 5 ? 'فاتورة بيع' : 'أمر شغل'} #
                {order.id}
              </h2>
              {db.phone}
            </div>
            <strong>
              {order.client} · {order.product} × {order.qty}
            </strong>
            <span>
              {stages[stage]} · التسليم {order.due}
            </span>
            <section>
              الإجمالي {money(order.total)} · المدفوع {money(order.paid)}
              <br />
              المتبقي {money(order.total - order.paid)}
            </section>
            {order.lines?.map((l, i) => (
              <section key={i}>
                {l.type} • {l.product} × {l.qty} {l.unit} · {money(l.total)}
                <br />
                {l.spec} {l.die}
              </section>
            ))}
            {stage === 1 && (
              <label>
                صورة البروفة المحلية
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} />
              </label>
            )}
            {preview && stage < 5 && (
              <img style={{ maxWidth: '100%' }} src={preview} alt="معاينة البروفة" />
            )}
            {order.signer && stage < 5 && <strong>اعتمدها {order.signer}</strong>}
            {stage === 1 && (
              <label>
                اسم المعتمد للنسخة الحالية
                <input name="signer" required />
              </label>
            )}
            {stage === 2 && (
              <label>
                الماكينة
                <select name="machine" required>
                  {db.machines
                    .filter((m) => m.status === 'متاحة')
                    .map((m) => (
                      <option key={m.id}>{m.name}</option>
                    ))}
                </select>
              </label>
            )}
            {stage === 3 && (
              <>
                <label>
                  إجمالي الإنتاج قبل الفرز
                  <input required type="number" name="gross" defaultValue={order.qty} />
                </label>
                <label>
                  المرحلة وسبب الهالك
                  <input name="reason" />
                </label>
                <label>
                  <span>
                    <input type="checkbox" required /> اجتاز فحص الجودة والمطابقة
                  </span>
                </label>
              </>
            )}
            {stage === 4 && (
              <label>
                تسليم من المتاح {order.qty - (order.delivered ?? 0)}
                <input
                  required
                  type="number"
                  min="1"
                  max={order.qty - (order.delivered ?? 0)}
                  name="ship"
                />
              </label>
            )}
            {order.delivered > 0 && <span>تم تسليم {order.delivered}</span>}
            {stage === 0 && (
              <label>
                العربون بالجنيه
                <input
                  required
                  type="number"
                  name="deposit"
                  min="0"
                  max={order.total / 100}
                  step="0.01"
                />
              </label>
            )}
            {stage > 0 && (
              <span>
                بروفة رقم {order.version} ·{' '}
                {order.approved === order.version ? 'معتمدة' : 'لم تعتمد بعد'}
              </span>
            )}
            {(stage === 1 || stage === 2) && (
              <button
                type="button"
                onClick={() => commit(() => ({ ...revise(order), preview: '', signer: '' }))}
              >
                تسجيل نسخة جديدة وإعادة طلب الاعتماد
              </button>
            )}
            {stage === 3 && (
              <label>
                الكمية المرفوضة
                <input
                  defaultValue="0"
                  name="waste"
                  required
                  type="number"
                  min="0"
                  max="999999999"
                />
              </label>
            )}
            {stage < 5 && order.waste != null && (
              <span>
                السليم {order.qty} · الهالك {order.waste}
              </span>
            )}
            {stage === 5 && order.total > order.paid && (
              <label>
                دفعة تحصيل بالجنيه
                <input
                  required
                  name="deposit"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={(order.total - order.paid) / 100}
                  defaultValue={(order.total - order.paid) / 100}
                />
              </label>
            )}
            {!!order.history?.length && (
              <details>
                <summary>سجل العمليات</summary>
                {order.history.map((entry, i) => (
                  <div key={i}>
                    {new Date(entry.at).toLocaleString('ar-EG')} · {entry.action} · نسخة{' '}
                    {entry.version}
                    {entry.payment > 0 && ' · ' + money(entry.payment)}
                  </div>
                ))}
              </details>
            )}
            <button type="button" onClick={() => window.print()}>
              طباعة المستند
            </button>
            {actions[stage] && (
              <button className="primary">
                {stage === 5 && order.total === order.paid ? 'إغلاق الطلب' : actions[stage]}
              </button>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </dialog>
  )
}
