export const stages = [
  'عرض سعر',
  'بانتظار الاعتماد',
  'معتمد',
  'قيد الإنتاج',
  'جاهز للتسليم',
  'تم التسليم',
  'مكتمل',
]
export const actions = [
  'تأكيد الطلب وتسجيل العربون',
  'اعتماد النسخة الحالية',
  'بدء الإنتاج',
  'إنهاء الإنتاج وفحص الجودة',
  'تأكيد التسليم',
  'تسجيل التحصيل',
]

export function advance(order, amount = 0) {
  const { stage, version, approved, total, paid } = order
  if (!Number.isSafeInteger(amount) || amount < 0 || stage >= actions.length) return order
  if (stage === 0 && amount > total) return order
  if (stage === 2 && approved !== version) return order
  if (stage === 5 && (amount > total - paid || (!amount && paid < total))) return order
  return record(
    order,
    {
      ...order,
      stage: stage === 5 && paid + amount < total ? 5 : stage + 1,
      paid: stage === 0 ? amount : stage === 5 ? paid + amount : paid,
      approved: stage === 1 ? version : approved,
      waste: stage === 3 ? amount : order.waste,
    },
    actions[stage],
    stage === 0 || stage === 5 ? amount : 0,
  )
}

function record(order, changes, action, payment = 0) {
  const entry = {
    action,
    payment,
    version: changes.version ?? order.version,
    at: new Date().toISOString(),
  }
  return { ...order, ...changes, history: [...(order.history ?? []), entry] }
}

export function revise(order) {
  if (![1, 2].includes(order.stage)) return order
  return record(order, { stage: 1, version: order.version + 1, approved: null }, 'نسخة جديدة')
}

export function quote(id, { client, product, qty, total, due }) {
  if (
    !client.trim() ||
    !product.trim() ||
    !due ||
    !Number.isSafeInteger(qty) ||
    qty < 1 ||
    !Number.isSafeInteger(total) ||
    total < 1
  ) {
    throw new Error('راجع اسم العميل والمطبوع والكمية والسعر والموعد')
  }
  return record(
    {
      id,
      client: client.trim(),
      product: product.trim(),
      qty,
      total,
      due,
      paid: 0,
      version: 1,
      approved: null,
      stage: 0,
      waste: null,
    },
    {},
    'إنشاء عرض سعر',
  )
}

export function produce(order, gross, rejected, reason) {
  if (
    order.stage !== 3 ||
    ![gross, rejected].every(Number.isSafeInteger) ||
    rejected < 0 ||
    gross < rejected ||
    gross - rejected !== order.qty
  )
    throw Error('لازم الكمية السليمة تساوي المطلوب بعد خصم الهالك')
  return { ...advance(order, rejected), gross, reason }
}
export function deliver(order, qty) {
  const delivered = (order.delivered ?? 0) + qty
  if (order.stage !== 4 || !Number.isSafeInteger(qty) || qty < 1 || delivered > order.qty)
    throw Error('راجع الكمية المتاحة للتسليم')
  return record(order, { delivered, stage: delivered === order.qty ? 5 : 4 }, 'تسليم ' + qty)
}
