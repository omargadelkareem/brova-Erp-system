import { createContext, useContext, useState } from 'react'
import { samples } from '../modules/orders/data/samples'
const Context = createContext(null)
export const useERP = () => useContext(Context)
const key = 'brova.workspace.v2'
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
export const uid = () => crypto.randomUUID()
export const sum = (rows, fn) => rows.reduce((n, r) => n + fn(r), 0)
function initial() {
  const orders = JSON.parse(localStorage.getItem('brova.demo.v1')) ?? samples()
  return {
    orders,
    clients: [...new Set(orders.map((o) => o.client))].map((name) => ({
      id: name,
      name,
      phone: '—',
      type: 'شركة',
    })),
    suppliers: [{ id: 's', name: 'المتحدة للورق', phone: '—' }],
    machines: [{ id: 'm', name: 'أوفست ٤ لون', status: 'متاحة', rate: 300 }],
    stock: [
      { id: 'paper', name: 'كوشيه ٣٠٠ جم', unit: 'فرخ', qty: 500, min: 200, price: 5 },
      { id: 'roll', name: 'فينيل أبيض', unit: 'متر', qty: 18, min: 25, price: 45 },
    ],
    team: [],
    moves: [],
    purchases: [],
    external: [],
    expenses: [],
    branches: [{ id: 'b', name: 'الفرع الرئيسي', address: 'القاهرة' }],
    attendance: [],
    log: [],
    dies: [],
    templates: [],
    journal: [],
    company: 'مطبعة بروفة',
    phone: '',
    branch: 'الفرع الرئيسي',
  }
}
export function Provider({ children }) {
  const [snapshot, set] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return { raw, db: raw ? JSON.parse(raw) : initial() }
    } catch {
      return null
    }
  })
  const [notice, notify] = useState('')
  if (!snapshot) return <p>تعذر قراءة التخزين المحلي. راجع إعدادات المتصفح.</p>
  const { db, raw } = snapshot
  function update(label, patch) {
    try {
      if (localStorage.getItem(key) !== raw)
        throw Error('تغيرت البيانات في نافذة أخرى. حدّث الصفحة.')
      const next = {
        ...db,
        ...patch,
        log: [
          { at: new Date().toLocaleString('ar-EG'), label, branch: db.branch },
          ...(patch.log ?? db.log),
        ],
      }
      const encoded = JSON.stringify(next)
      localStorage.setItem(key, encoded)
      set({ raw: encoded, db: next })
      notify(label)
      return true
    } catch (e) {
      alert(e.name === 'Error' ? e.message : 'لم يتم الحفظ. تحقق من سعة المتصفح.')
      return false
    }
  }
  function save(order) {
    if (
      !update('حفظ طلب #' + order.id, {
        orders: [order, ...db.orders.filter((o) => o.id !== order.id)],
        clients: db.clients.some((c) => c.name === order.client)
          ? db.clients
          : [{ id: uid(), name: order.client, type: 'فرد' }, ...db.clients],
      })
    )
      throw Error('تعذر حفظ الطلب')
  }
  return (
    <Context.Provider value={{ db, update, save }}>
      {children}
      {notice && (
        <button className="notice" onClick={() => notify('')}>
          ✓ {notice} ×
        </button>
      )}
    </Context.Provider>
  )
}
