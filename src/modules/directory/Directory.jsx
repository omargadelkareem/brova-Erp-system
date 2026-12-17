import { useState } from 'react'
import { useERP, uid, today, sum } from '../../app/store'
import { Grid, Modal, Form } from '../../shared/UI'
import { money } from '../../shared/money'
export default function Directory({ page, title }) {
  const { db, update } = useERP()
  const [edit, set] = useState(null)
  const name = ['الاسم'],
    phone = ['الهاتف', 'tel'],
    amount = ['القيمة بالجنيه', 'number', 0.01],
    date = ['التاريخ', 'date']
  const config = {
    clients: { name, phone, type: ['التصنيف', ['فرد', 'شركة']] },
    suppliers: { name, phone },
    branches: { name, address: ['العنوان'] },
    machines: {
      name,
      rate: ['تكلفة الساعة', 'number'],
      status: ['الحالة', ['متاحة', 'صيانة', 'متوقفة']],
    },
    dies: {
      name,
      owner: ['المالك'],
      location: ['مكان الحفظ'],
      version: ['الإصدار'],
      state: ['الحالة', ['صالحة', 'تالفة']],
    },
    templates: {
      name,
      spec: ['المواصفات المطلوبة'],
      steps: ['مراحل التشغيل'],
      qc: ['شروط القبول'],
    },
    team: {
      name,
      phone,
      role: ['الدور', ['مدير', 'محاسب', 'مصمم', 'مشغل', 'مبيعات']],
      branch: ['الفرع', db.branches.map((b) => b.name)],
      salary: ['الراتب الأساسي', 'number'],
    },
    attendance: {
      staff: ['الموظف', db.team.map((t) => t.name)],
      date,
      type: ['الحركة', ['حضور', 'انصراف', 'إجازة', 'سلفة', 'عمولة']],
      note: ['الوقت أو البيان'],
      value: ['المبلغ إن وجد', 'number'],
    },
    expenses: { date, category: ['البند'], account: ['الحساب', ['الخزينة', 'البنك']], amount },
    journal: { date, debit: ['مدين'], credit: ['دائن'], note: ['البيان'], amount },
  }
  const fields = config[page],
    list = db[page],
    client = page === 'clients',
    staff = page === 'team'
  function save(data) {
    if (data.name && list.some((r) => r.id !== edit.id && r.name === data.name))
      return alert('الاسم مسجل بالفعل')
    if (page === 'journal' && data.debit === data.credit) return alert('اختر حسابين مختلفين')
    const row = { ...data, id: edit.id ?? uid() }
    if (
      update(title + ' • ' + (data.name ?? data.note ?? data.category), {
        [page]: [row, ...list.filter((r) => r.id !== row.id)],
      })
    )
      set(null)
  }
  return (
    <>
      <Grid
        title={title}
        tools={
          <button className="primary" onClick={() => set({ date: today(), value: 0 })}>
            ＋ إضافة
          </button>
        }
        headers={[
          ...Object.values(fields).map((v) => v[0]),
          ...(client ? ['المستحق بعد التسليم'] : staff ? ['الأساسي مع الحركات المسجلة'] : []),
        ]}
        rows={list.map((r) => [
          ...Object.keys(fields).map((k) => r[k]),
          ...(client
            ? [
                money(
                  sum(
                    db.orders.filter((o) => o.client === r.name && o.stage === 5),
                    (o) => o.total - o.paid,
                  ),
                ),
              ]
            : staff
              ? [
                  money(
                    Math.round(
                      100 *
                        (r.salary +
                          sum(
                            db.attendance.filter((a) => a.staff === r.name),
                            (a) =>
                              a.type === 'عمولة' ? a.value : a.type === 'سلفة' ? -a.value : 0,
                          )),
                    ),
                  ),
                ]
              : []),
        ])}
        actions={fields.name ? (i) => <button onClick={() => set(list[i])}>تفاصيل</button> : null}
      />
      {edit && (
        <Modal title={title} close={() => set(null)}>
          <Form
            fields={
              edit.id
                ? Object.fromEntries(Object.entries(fields).filter(([k]) => k !== 'name'))
                : fields
            }
            values={edit}
            submit={(d) => save({ ...edit, ...d })}
          >
            {edit.id && <strong>{edit.name}</strong>}
          </Form>
          {client && edit.id && (
            <Grid
              title="كشف العميل"
              headers={['رقم', 'المنتج', 'المدفوع', 'الباقي']}
              rows={db.orders
                .filter((o) => o.stage && o.client === edit.name)
                .map((o) => [o.id, o.product, money(o.paid), money(o.total - o.paid)])}
            />
          )}
        </Modal>
      )}
    </>
  )
}
