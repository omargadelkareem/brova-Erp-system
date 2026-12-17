import { samples } from './samples.js'

const key = 'brova.demo.v1'

export function loadOrders() {
  const raw = localStorage.getItem(key)
  const orders = raw === null ? samples() : JSON.parse(raw)
  if (!Array.isArray(orders)) throw new Error('Invalid data')
  return { raw, orders }
}

export function persist(snapshot, order) {
  if (localStorage.getItem(key) !== snapshot.raw) {
    throw new Error('الطلبات اتغيرت في نافذة تانية. حدّث الصفحة قبل الحفظ.')
  }
  const orders = [order, ...snapshot.orders.filter(item => item.id !== order.id)]
  const raw = JSON.stringify(orders)
  localStorage.setItem(key, raw)
  return { raw, orders }
}
