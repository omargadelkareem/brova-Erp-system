import { useState } from 'react'
import { useERP, today, sum } from '../../../app/store'
import { money, cents } from '../../../shared/money'
import { quote } from '../domain/workflow'
export const products = {
  ديجيتال: 'المقاس والورق والوجه والألوان',
  أوفست: 'الفرخ والقطع والألوان والزنكات',
  بنر: 'العرض والارتفاع بالمتر والتشطيب',
  'كرتون مموج': 'الطول والعرض والارتفاع والتمويج والطبقات',
  'علب مطوية': 'الجرام والفرد والسلوفان والقص',
  'أكياس ورقية': 'العرض والارتفاع والجنب والقاع واليد',
  'تغليف مرن': 'الفيلم والسمك والعرض والوزن',
  ليبل: 'اللاصق والاتجاه والعدد في الرول',
}
export default function Quote({ pos = false }) {
  const { db, save } = useERP(),
    [lines, set] = useState([]),
    [type, choose] = useState('ديجيتال'),
    [error, warn] = useState('')
  const catalog = { ...products, ...Object.fromEntries(db.templates.map((t) => [t.name, t.spec])) }
  const [costs, change] = useState({}),
    [qty, setQty] = useState(1),
    [rate, rateSet] = useState(0)
  const total = sum(lines, (l) => l.total),
    cost = sum(lines, (l) => l.cost)
  function add(e) {
    e.preventDefault()
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form))
    const line = {
      ...data,
      qty,
      total: Math.round(qty * rate * 100),
      cost: sum(Object.values(costs), cents),
      costs,
    }
    if (!line.product.trim() || !line.total) return
    set([...lines, line])
    form.reset()
    change({})
    rateSet(0)
    setQty(1)
  }
  function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    try {
      const order = quote(Math.max(0, ...db.orders.map((o) => o.id)) + 1, {
        ...data,
        qty: sum(lines, (l) => l.qty),
        total,
        due: data.due ?? today(),
        product: lines.map((l) => l.product).join(' + '),
      })
      save({
        ...order,
        lines,
        cost,
        branch: db.branch,
        ...(pos
          ? {
              stage: 6,
              paid: total,
              pos: true,
              delivered: order.qty,
              history: [
                { action: 'بيع نقدي', payment: total, at: new Date().toISOString(), version: 1 },
              ],
            }
          : {}),
      })
      location.hash = pos ? 'invoices' : 'quotes'
    } catch (err) {
      warn(err.message)
    }
  }
  return (
    <div className="split">
      <article>
        <h2>إضافة بند</h2>
        <form onSubmit={add} className="fields">
          <label>
            خط التشغيل
            <select name="type" value={type} onChange={(e) => choose(e.target.value)}>
              {Object.keys(catalog).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            المنتج
            <input required name="product" />
          </label>
          <label className="wide">
            {catalog[type]}
            <input required name="spec" />
          </label>
          <label>
            الكمية
            <input
              type="number"
              min="1"
              required
              value={qty}
              onChange={(e) => setQty(+e.target.value)}
            />
          </label>
          <label>
            سعر الوحدة
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={rate || ''}
              onChange={(e) => rateSet(+e.target.value)}
            />
          </label>
          {!pos && (
            <>
              <label>
                الإسطمبة
                <select name="die">
                  <option value="">بدون</option>
                  {db.dies
                    .filter((d) => d.state === 'صالحة')
                    .map((d) => (
                      <option key={d.id}>{d.name}</option>
                    ))}
                </select>
              </label>
              <label>
                وحدة البيع
                <select name="unit">
                  {['قطعة', 'فرخ', 'متر مربع', 'كيلو'].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
              <strong className="wide">تكلفة البند بالكامل بالجنيه</strong>
              {[
                'خامة شاملة الهالك',
                'حبر',
                'تجهيز',
                'ماكينة',
                'عمالة',
                'تشطيب',
                'خارجي',
                'نقل وتركيب',
              ].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    onChange={(e) => change({ ...costs, [k]: e.target.value })}
                  />
                </label>
              ))}
            </>
          )}
          <button className="primary wide">إضافة · {money(Math.round(qty * rate * 100))}</button>
        </form>
      </article>
      <article>
        <h2>{pos ? 'فاتورة نقدية' : 'ملخص العرض'}</h2>
        {lines.map((l, i) => (
          <div className="deadline" key={i}>
            {l.product} × {l.qty} · {money(l.total)}
            <button onClick={() => set(lines.filter((_, j) => i !== j))}>حذف</button>
          </div>
        ))}
        <section>
          الإجمالي {money(total)}
          {!pos && (
            <>
              <br />
              التكلفة {money(cost)} · الهامش {money(total - cost)}
            </>
          )}
        </section>
        <form onSubmit={submit}>
          <label>
            العميل
            <input name="client" list="clients" required defaultValue={pos ? 'عميل نقدي' : ''} />
          </label>
          <datalist id="clients">
            {db.clients.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </datalist>
          {!pos && (
            <label>
              التسليم
              <input type="date" name="due" required />
            </label>
          )}
          {error}
          <button disabled={!lines.length} className="primary">
            {pos ? 'قبض وإصدار فاتورة' : 'حفظ عرض السعر'}
          </button>
        </form>
      </article>
    </div>
  )
}
