import { ask, parseBill, examples } from '../src/lib/agent.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
const run = (content) => ask([{ role: 'user', content }], new AbortController().signal)
test('shares every cent', async () => assert.match(await run(examples.find(([name]) => name === "Split a bill")[1]), /2 × A\$28.17/))
test('declines an empty group', async () => assert.match(await run('Split $10 between 0'), /Try/))
test('keeps all steps', async () =>
  assert.match(await run(examples.find(([name]) => name === "Make a plan")[1]), /3. Share the release build/))

test('grouped AUD and contextual follow-ups preserve exact cents', async () => {
  const bill = parseBill('Split A$1,200.50 between 3 people')
  assert.deepEqual(bill, { cents: 120050, people: 3 })
  assert.equal(
    await ask(
      [
        { role: 'assistant', content: '', bill },
        { role: 'user', content: 'How about 5?' },
      ],
      new AbortController().signal,
    ),
    'A$240.10 per person.',
  )
  assert.equal(parseBill('How about 5?'), undefined)
  for (const bad of ['-10', '10.001', '10,20', '1,0012', 'NaN'])
    assert.match(await run('Split $' + bad + ' between 3'), /Try/)
})

test('open-ended questions reach the language model',async()=>assert.equal(await run('Explain a solar eclipse.'),undefined))
