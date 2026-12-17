export const pages = {
  dashboard: 'لوحة التحكم', quotes: 'عروض الأسعار', orders: 'أوامر الشغل',
  proofs: 'البروفات', production: 'الإنتاج', delivery: 'التسليم', finance: 'التحصيل',
}

export default function Workspace({ page, children }) {
  return <div className="workspace">
    <nav aria-label="القائمة الرئيسية">
      <b>◈ بروفة</b>
      {Object.entries(pages).map(([id, title]) =>
        <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>{title}</a>)}
      <small>بيانات تجريبية · حفظ محلي</small>
    </nav>
    <main>{children}</main>
  </div>
}
