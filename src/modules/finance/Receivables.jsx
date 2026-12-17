import OrdersPage from '../orders/OrdersPage.jsx'
import { money } from '../../shared/money.js'

export default function Receivables({ orders, save }) {
  const due = orders.filter((o) => o.stage === 5)
  const balance = due.reduce((sum, o) => sum + o.total - o.paid, 0)
  return (
    <>
      <section>
        المتبقي على الطلبات المسلّمة <b>{money(balance)}</b>
      </section>
      <OrdersPage page="finance" orders={orders} save={save} />
    </>
  )
}
