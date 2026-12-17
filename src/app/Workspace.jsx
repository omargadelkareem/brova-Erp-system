import { useERP } from './store'
const groups = {
  الرئيسية: { dashboard: 'لوحة التحكم', reports: 'التقارير' },
  المبيعات: {
    pos: 'الكاشير',
    clients: 'العملاء',
    estimate: 'تسعير جديد',
    quotes: 'عروض الأسعار',
    orders: 'أوامر الشغل',
  },
  المصنع: {
    proofs: 'البروفات',
    production: 'الإنتاج',
    delivery: 'التسليم',
    machines: 'الماكينات',
    templates: 'قوالب التغليف',
    dies: 'الإسطمبات',
  },
  التوريدات: {
    stock: 'المخزون',
    suppliers: 'الموردون',
    purchases: 'المشتريات',
    external: 'التشغيل الخارجي',
  },
  الحسابات: {
    invoices: 'الفواتير',
    finance: 'التحصيل',
    cash: 'حركة الأموال',
    expenses: 'المصروفات',
    journal: 'القيود اليدوية',
  },
  الإدارة: {
    team: 'الموظفون',
    attendance: 'حركات الموظفين',
    branches: 'الفروع',
    audit: 'سجل النشاط',
    settings: 'الإعدادات',
  },
}
export const pages = Object.assign({}, ...Object.values(groups))
export default function Workspace({ page, children }) {
  const { db } = useERP()
  const low = db.stock.filter((s) => s.qty <= s.min).length
  return (
    <div className="workspace">
      <nav>
        <b>◈ بروفة</b>
        {Object.entries(groups).map(([label, group]) => (
          <details open={window.innerWidth > 960 || Object.hasOwn(group, page)} key={label}>
            <summary>{label}</summary>
            {Object.entries(group).map(([id, title]) => (
              <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>
                {title}
              </a>
            ))}
          </details>
        ))}
      </nav>
      <main>
        <header className="bar">
          <strong>
            {db.company} / {db.branch}
          </strong>
          <a href="#stock">تنبيه مخزون · {low}</a>
          <a className="primary" href="#estimate">
            ＋ تسعير جديد
          </a>
        </header>
        {![
          'dashboard',
          'quotes',
          'orders',
          'production',
          'delivery',
          'proofs',
          'finance',
          'invoices',
        ].includes(page) && <h1>{pages[page]}</h1>}
        {children}
        <footer>بروفة • تجربة محلية في المتصفح</footer>
      </main>
    </div>
  )
}
