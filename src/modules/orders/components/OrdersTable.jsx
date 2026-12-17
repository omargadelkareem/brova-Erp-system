import { stages } from '../domain/workflow.js'
import { money } from '../../../shared/money.js'

export default function OrdersTable({ visible, select }) {
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                'رقم الطلب',
                'العميل',
                'المطبوع',
                'الكمية',
                'التسليم',
                'الحالة',
                'المتبقي',
                'التفاصيل',
              ].map((title) => (
                <th key={title}>{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((o) => (
              <tr key={o.id}>
                <td>
                  <bdi>#{o.id}</bdi>
                </td>
                <td>
                  <strong>{o.client}</strong>
                </td>
                <td>{o.product}</td>
                <td>{o.qty}</td>
                <td>{o.due}</td>
                <td>
                  <span className={'tag s' + o.stage}>{stages[o.stage]}</span>
                </td>
                <td>{money(o.total - o.paid)}</td>
                <td>
                  <button onClick={() => select(o.id)}>فتح ←</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && <p>مفيش طلبات مطابقة. جرّب تغيير البحث أو الفلتر.</p>}
    </>
  )
}
