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
      id: 1026 - i,
      client,
      product,
      qty,
      total: price * 100,
      stage,
      paid: stage ? price * 40 : 0,
      version: 1,
      approved: stage >= 2 ? 1 : null,
      waste: stage >= 4 ? 5 : null,
      due: date.toISOString().slice(0, 10),
    }
  })
}
