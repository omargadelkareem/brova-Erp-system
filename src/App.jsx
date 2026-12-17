import { Provider, useERP } from './app/store'
import Directory from './modules/directory/Directory'
import Inventory from './modules/inventory/Inventory'
import Reports from './modules/finance/Reports'
import Settings from './app/Settings'
import Quote from './modules/orders/components/Quote'
import { useSyncExternalStore } from 'react'
import Workspace, { pages } from './app/Workspace.jsx'

import OrdersPage from './modules/orders/OrdersPage.jsx'
import Dashboard from './modules/dashboard/Dashboard.jsx'
import Receivables from './modules/finance/Receivables.jsx'
import './App.css'

function subscribe(listener) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export default function App() {
  return (
    <Provider>
      <Router />
    </Provider>
  )
}
function Router() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1))
  const page = Object.hasOwn(pages, hash) ? hash : 'dashboard'
  const {
    db: { orders },
    save,
  } = useERP()
  if (!orders)
    return <p role="alert">تعذر قراءة البيانات المحلية. راجع إعدادات التخزين قبل المتابعة.</p>
  return (
    <Workspace page={page} key={page}>
      {['estimate', 'pos'].includes(page) ? (
        <Quote pos={page === 'pos'} />
      ) : [
          'clients',
          'suppliers',
          'team',
          'attendance',
          'machines',
          'branches',
          'expenses',
          'journal',
          'templates',
          'dies',
        ].includes(page) ? (
        <Directory page={page} title={pages[page]} />
      ) : ['reports', 'cash', 'audit'].includes(page) ? (
        <Reports page={page} />
      ) : ['stock', 'external', 'purchases'].includes(page) ? (
        <Inventory page={page} />
      ) : page === 'settings' ? (
        <Settings />
      ) : page === 'dashboard' ? (
        <Dashboard orders={orders} />
      ) : page === 'finance' ? (
        <Receivables orders={orders} save={save} />
      ) : (
        <OrdersPage key={page} page={page} orders={orders} save={save} />
      )}
    </Workspace>
  )
}
