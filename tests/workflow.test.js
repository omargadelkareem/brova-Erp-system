import test from 'node:test'
import assert from 'node:assert/strict'
import { quote, advance, revise } from '../src/modules/orders/domain/workflow.js'

const data = { client: 'عمر', product: 'يافطة', qty: 1, due: '2027-01-05', total: 150000 }
const draft = quote(1, data)
const confirmed = advance(draft, 50000)
const approved = advance(confirmed)

test('reject invalid quote and excessive deposit', () => {
  assert.throws(() => quote(2, { ...data, qty: 0 }))
  assert.equal(advance(draft, 150001), draft)
  assert.equal(confirmed.paid, 50000)
})

test('approval applies only to the current proof', () => {
  const changed = revise(approved)
  assert.equal(changed.approved, null)
  assert.equal(changed.stage, 1)
  const stale = { ...approved, version: 2 }
  assert.equal(advance(stale), stale)
  assert.equal(advance(changed).approved, 2)
  assert.equal(advance(advance(changed)).stage, 3)
})

test('track waste, delivery and partial receipts without overpayment', () => {
  const printing = advance(approved)
  assert.equal(advance(printing, -1), printing)
  const delivered = advance(advance(printing, 3))
  assert.equal(delivered.waste, 3)
  assert.equal(delivered.stage, 5)
  const partial = advance(delivered, 40000)
  assert.equal(partial.stage, 5)
  assert.equal(partial.paid, 90000)
  assert.equal(advance(partial, 60001), partial)
  const closed = advance(partial, 60000)
  assert.equal(closed.stage, 6)
  assert.equal(
    closed.history.reduce((sum, item) => sum + item.payment, 0),
    data.total,
  )
  assert.equal(advance(closed, 1), closed)
})

import { produce, deliver } from '../src/modules/orders/domain/workflow.js'
test('partial shipping excludes rejects', () => {
  const printing = { ...advance(approved), qty: 1000 }
  assert.throws(() => produce(printing, 1000, 20))
  const ready = produce(printing, 1020, 20, 'قص')
  const partial = deliver(ready, 600)
  assert.equal(partial.stage, 4)
  assert.throws(() => deliver(partial, 401))
  assert.equal(deliver(partial, 400).stage, 5)
})
