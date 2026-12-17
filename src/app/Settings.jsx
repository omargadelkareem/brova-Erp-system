import { useERP } from './store'
import { Form, download } from '../shared/UI'
export default function Settings() {
  const { db, update } = useERP()
  async function restore(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const value = JSON.parse(await file.text())
      if (
        Object.keys(db).some((k) =>
          Array.isArray(db[k]) ? !Array.isArray(value[k]) : typeof value[k] !== 'string',
        )
      )
        throw Error()
      if (confirm('استبدال البيانات الحالية بالنسخة المختارة؟')) update('استعادة نسخة', value)
    } catch {
      alert('تعذرت قراءة النسخة')
    }
  }
  return (
    <div className="split">
      <article>
        <h2>بيانات المطبعة</h2>
        <Form
          fields={{
            company: ['الاسم'],
            phone: ['الهاتف', 'tel'],
            branch: ['الفرع الحالي', db.branches.map((r) => r.name)],
          }}
          values={db}
          submit={(d) => update('حفظ الإعدادات', d)}
        />
      </article>
      <article>
        <h2>النسخ الاحتياطي</h2>
        <p>البيانات في هذا المتصفح فقط. استخدم بيانات تجريبية.</p>
        <button onClick={() => download('brova.json', JSON.stringify(db))}>تحميل نسخة JSON</button>
        <label>
          استعادة نسخة موثوقة
          <input type="file" accept=".json" onChange={restore} />
        </label>
      </article>
    </div>
  )
}
