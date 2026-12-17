import { useSyncExternalStore } from 'react'
import Workspace, { pages } from './app/Workspace.jsx'
import { useOrders } from './modules/orders/hooks/useOrders.js'
import OrdersPage from './modules/orders/OrdersPage.jsx'
import Dashboard from './modules/dashboard/Dashboard.jsx'
import Receivables from './modules/finance/Receivables.jsx'
import './App.css'

function subscribe(listener) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1))
  const page = Object.hasOwn(pages, hash) ? hash : 'dashboard'
  const { orders, save } = useOrders()
  if (!orders) return <p role="alert">تعذر قراءة البيانات المحلية. راجع إعدادات التخزين قبل المتابعة.</p>
  return <Workspace page={page}>
    {page === 'dashboard' ? <Dashboard orders={orders} /> :
      page === 'finance' ? <Receivables orders={orders} save={save} /> :
      <OrdersPage key={page} page={page} orders={orders} save={save} />}
  </Workspace>
}
