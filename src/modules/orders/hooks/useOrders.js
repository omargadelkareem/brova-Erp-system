import { useState } from 'react'
import { loadOrders, persist } from '../data/repository.js'

export function useOrders() {
  const [snapshot, setSnapshot] = useState(() => {
    try { return loadOrders() } catch { return null }
  })
  function save(order) {
    try { setSnapshot(persist(snapshot, order)) }
    catch (error) {
      throw new Error(error.name === 'Error' ? error.message : 'تعذر الحفظ. راجع مساحة وتخزين المتصفح.')
    }
  }
  return { orders: snapshot?.orders, save }
}
