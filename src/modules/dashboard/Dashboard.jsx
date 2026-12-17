import { money } from '../../shared/money.js'
import { stages } from '../orders/domain/workflow.js'

export default function Dashboard({ orders }) {
  const active = orders.filter((o) => o.stage > 0 && o.stage < 5)
  const upcoming = active
    .slice()
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 6)
  return (
    <>
      <header>
        <h1>نظرة عامة</h1>
        <a className="primary" href="#quotes">
          عروض الأسعار ←
        </a>
      </header>
      <div className="cards">
        <a href="#orders">
          أوامر قيد التنفيذ<b>{active.length}</b>
        </a>
        <a href="#proofs">
          بانتظار الاعتماد<b>{orders.filter((o) => o.stage === 1).length}</b>
        </a>
        <a href="#delivery">
          جاهز للتسليم<b>{orders.filter((o) => o.stage === 4).length}</b>
        </a>
        <a href="#finance">
          مستحق بعد التسليم
          <b>
            {money(orders.reduce((sum, o) => (o.stage === 5 ? sum + o.total - o.paid : sum), 0))}
          </b>
        </a>
      </div>
      <article>
        <header>
          <h2>أقرب مواعيد التسليم</h2>
          <a href="#orders">كل أوامر الشغل ←</a>
        </header>
        {upcoming.map((o) => (
          <div className="deadline" key={o.id}>
            <strong>
              {o.client} · {o.product}
            </strong>
            <span className={'tag s' + o.stage}>{stages[o.stage]}</span>
            <time>{o.due}</time>
          </div>
        ))}
        {!active.length && <p>لا توجد تسليمات منتظرة</p>}
      </article>
    </>
  )
}
