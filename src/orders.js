export const stages = ['عرض سعر', 'بانتظار الاعتماد', 'معتمد', 'قيد الإنتاج', 'جاهز للتسليم', 'تم التسليم', 'مكتمل']
export const actions = ['تأكيد الطلب وتسجيل العربون', 'اعتماد النسخة الحالية', 'بدء الإنتاج', 'إنهاء الإنتاج وفحص الجودة', 'تأكيد التسليم', 'تحصيل المتبقي وإغلاق الطلب']

export function advance(order, amount = 0) {
  const { stage, version, approved, total, paid } = order
  if (!Number.isSafeInteger(amount) || amount < 0 || stage >= actions.length) return order
  if (stage === 0 && amount > total) return order
  if (stage === 2 && approved !== version) return order
  return {
    ...order,
    stage: stage + 1,
    paid: stage === 0 ? amount : stage === 5 ? total : paid,
    approved: stage === 1 ? version : approved,
    waste: stage === 3 ? amount : order.waste,
  }
}

export function samples() {
  return [
    ['محمصة البن العربي', 'أكياس قهوة', 2000, 8500, 3],
    ['عيادات الشروق', 'كروت شخصية', 500, 750, 1],
    ['مطعم ليمون', 'منيو مطوي', 300, 1500, 4],
    ['دار القلم', 'غلاف كتاب', 1000, 4200, 0],
    ['زهرة القاهرة', 'علب هدايا', 250, 3600, 5],
    ['ستوديو نقطة', 'استيكر دائري', 1500, 900, 2],
  ].map(([client, product, qty, price, stage], i) => {
    const date = new Date()
    date.setDate(date.getDate() + i)
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    return {
      id: 1026 - i, client, product, qty, total: price * 100, stage,
      paid: stage ? price * 40 : 0, version: 1, approved: stage >= 2 ? 1 : null,
      waste: stage >= 4 ? 5 : null, due: date.toISOString().slice(0, 10),
    }
  })
}
