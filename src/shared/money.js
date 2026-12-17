export const money = (value) => (value / 100).toLocaleString('ar-EG-u-nu-latn') + ' ج.م'
export const cents = (value) => Math.round(Number(value) * 100)
