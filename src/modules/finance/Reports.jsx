import { useERP, sum, today } from '../../app/store'
import { Grid } from '../../shared/UI'
import { money, cents } from '../../shared/money'
import { stages } from '../orders/domain/workflow'
export default function Reports({ page }) {
  const { db } = useERP()
  const active = db.orders.filter((o) => o.stage)
  const receipts = sum(active, (o) => o.paid),
    expenses = sum(db.expenses, (e) => cents(e.amount))
  const delivered = active.filter((o) => o.stage >= 5)
  if (page === 'audit')
    return (
      <Grid
        title="سجل النشاط المحلي"
        headers={['التوقيت', 'الفرع', 'العملية']}
        rows={db.log.map((l) => [l.at, l.branch, l.label])}
      />
    )
  if (page === 'cash') {
    const accounts = [...new Set(db.journal.flatMap((j) => [j.debit, j.credit]))]
    return (
      <>
        <div className="cards">
          {[
            ['المبيعات المسلّمة', sum(delivered, (o) => o.total)],
            ['القبض والعربون', receipts],
            ['المصروفات', expenses],
            ['صافي الحركة', receipts - expenses],
          ].map(([name, v]) => (
            <a key={name} href="#expenses">
              {name}
              <b>{money(v)}</b>
            </a>
          ))}
        </div>
        <Grid
          title="المقبوضات التراكمية"
          headers={['الطلب', 'العميل', 'مدفوع', 'متبقي']}
          rows={active.map((o) => [o.id, o.client, money(o.paid), money(o.total - o.paid)])}
        />
        <Grid
          title="ميزان القيود اليدوية"
          headers={['الحساب', 'مدين', 'دائن', 'الصافي']}
          rows={accounts.map((a) => {
            const total = (k) =>
              sum(
                db.journal.filter((j) => j[k] === a),
                (j) => cents(j.amount),
              )
            return [
              a,
              money(total('debit')),
              money(total('credit')),
              money(total('debit') - total('credit')),
            ]
          })}
        />
      </>
    )
  }
  return (
    <>
      <Grid
        title="التشغيل والتكلفة"
        headers={[
          'طلب',
          'الفرع',
          'الماكينة',
          'الحالة',
          'الموعد',
          'الهالك',
          'السبب',
          'التقدير',
          'خامات وخدمات مسجلة',
          'هامش العرض',
        ]}
        rows={active.map((o) => {
          const spent = sum(
            db.moves.filter((m) => m.order === String(o.id)),
            (m) => Math.round(m.price * m.qty * 100) * (m.type === 'رد' ? -1 : 1),
          )
          return [
            o.id,
            o.branch,
            o.machine,
            stages[o.stage],
            o.due + (o.stage < 5 && o.due < today() ? ' • متأخر' : ''),
            o.waste,
            o.reason,
            o.cost != null ? money(o.cost) : '—',
            money(spent),
            o.cost != null ? money(o.total - o.cost) : '—',
          ]
        })}
      />
      <Grid
        title="أيام منذ موعد التسليم للمبالغ المفتوحة"
        headers={['رقم', 'العميل', 'الأيام', 'المتبقي']}
        rows={delivered
          .filter((o) => o.total > o.paid)
          .map((o) => [
            o.id,
            o.client,
            Math.max(0, (Date.parse(today()) - Date.parse(o.due)) / 86400000),
            money(o.total - o.paid),
          ])}
      />
      <button onClick={() => window.print()}>طباعة التقرير أو حفظ PDF</button>
    </>
  )
}
