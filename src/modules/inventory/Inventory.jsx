import { useState } from 'react'
import { useERP, uid, today, sum } from '../../app/store'
import { Form, Grid, Modal } from '../../shared/UI'
export default function Inventory({ page }) {
  const { db, update } = useERP(),
    [mode, set] = useState('')
  const stock = page === 'stock',
    outside = page === 'external',
    list = db[page]
  const item = ['الخامة', db.stock.map((r) => r.name)],
    qty = ['الكمية', 'number', 0.001],
    price = ['تكلفة الوحدة', 'number'],
    order = [
      'أمر الشغل',
      db.orders.filter((o) => o.stage > 0 && o.stage < 5).map((o) => String(o.id)),
    ]
  const fields =
    mode === 'new'
      ? {
          name: ['اسم الخامة'],
          unit: ['الوحدة', ['فرخ', 'متر', 'كيلو', 'لوح', 'رول', 'قطعة']],
          qty,
          min: ['حد الطلب', 'number'],
          price,
        }
      : mode === 'move'
        ? { item, order, type: ['الحركة', ['صرف', 'رد']], batch: ['رقم الدفعة'], qty }
        : typeof mode === 'object'
          ? { qty, batch: ['مرجع الاستلام'] }
          : {
              supplier: ['المورد', db.suppliers.map((r) => r.name)],
              ...(outside ? { order, item: ['الخدمة'] } : { item }),
              qty,
              price,
              due: ['موعد الاستلام', 'date'],
            }
  function submit(d) {
    const id = uid(),
      patch = {}
    if (mode === 'new') {
      if (list.some((r) => r.name === d.name)) return alert('الخامة مسجلة')
      patch.stock = [{ id, ...d }, ...list]
    } else if (mode === 'buy') patch[page] = [{ ...d, id, received: 0 }, ...list]
    else {
      const receive = mode !== 'move'
      if (receive && d.qty > mode.qty - mode.received + 1e-8) return alert('الكمية تتجاوز المتبقي')
      if (receive)
        patch[page] = list.map((r) =>
          r.id === mode.id ? { ...r, received: +(r.received + d.qty).toFixed(6) } : r,
        )
      const move = receive
        ? {
            ...d,
            item: mode.item,
            order: mode.order,
            type: outside ? 'استلام خدمة' : 'توريد',
            source: mode.id,
            price: mode.price,
          }
        : d
      if (!outside) {
        const material = db.stock.find((r) => r.name === move.item)
        const issued = sum(
          db.moves.filter((m) => m.order === d.order && m.item === d.item && m.batch === d.batch),
          (m) => (m.type === 'صرف' ? m.qty : m.type === 'رد' ? -m.qty : 0),
        )
        if (move.type === 'رد' && d.qty > issued + 1e-8)
          return alert('الرد أكبر من المنصرف للطلب والدفعة')
        const balance = +(material.qty + (move.type === 'صرف' ? -d.qty : d.qty)).toFixed(6)
        if (balance < 0) return alert('الرصيد غير كافٍ')
        patch.stock = db.stock.map((r) => (r.id === material.id ? { ...r, qty: balance } : r))
        move.price ??= material.price
      }
      patch.moves = [{ ...move, id, date: today() }, ...db.moves]
    }
    if (update('تسجيل حركة • ' + (d.name ?? d.item ?? mode.item), patch)) set('')
  }
  return (
    <>
      <Grid
        title={stock ? 'أرصدة الخامات' : outside ? 'التشغيل الخارجي' : 'أوامر الشراء'}
        tools={
          <>
            <button className="primary" onClick={() => set(stock ? 'new' : 'buy')}>
              {stock ? '＋ خامة' : '＋ أمر جديد'}
            </button>
            {stock && <button onClick={() => set('move')}>صرف أو رد</button>}
          </>
        }
        headers={
          stock
            ? ['الخامة', 'الوحدة', 'الرصيد', 'التكلفة', 'حد الطلب', 'الحالة']
            : ['المورد', 'الطلب', 'البند', 'الكمية', 'المستلم', 'المتبقي', 'الإجمالي', 'الموعد']
        }
        rows={list.map((r) =>
          stock
            ? [r.name, r.unit, r.qty, r.price, r.min, r.qty <= r.min ? '⚠ إعادة طلب' : 'متاح']
            : [
                r.supplier,
                r.order,
                r.item,
                r.qty,
                r.received,
                +(r.qty - r.received).toFixed(6),
                (r.price * r.qty).toFixed(2),
                r.due,
              ],
        )}
        actions={
          stock
            ? null
            : (i) =>
                list[i].received < list[i].qty ? (
                  <button onClick={() => set(list[i])}>استلام</button>
                ) : (
                  'مكتمل'
                )
        }
      />
      {stock && (
        <Grid
          title="حركة الخامات والخدمات"
          headers={['التاريخ', 'الحركة', 'الطلب', 'البند', 'الدفعة', 'الكمية', 'التكلفة']}
          rows={db.moves.map((m) => [
            m.date,
            m.type,
            m.order,
            m.item,
            m.batch,
            m.qty,
            (m.qty * m.price).toFixed(2),
          ])}
        />
      )}
      {mode && (
        <Modal title={mode.item ?? 'تسجيل حركة'} close={() => set('')}>
          <Form fields={fields} submit={submit} />
          {!stock && <a href="#suppliers">دليل الموردين</a>}
        </Modal>
      )}
    </>
  )
}
