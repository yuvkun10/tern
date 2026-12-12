import { ask, examples } from '../src/lib/agent.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
const run = (content) => ask([{ role: 'user', content }], new AbortController().signal)
test('shares every cent', async () => assert.match(await run(examples[0][1]), /2 × A\$28.17/))
test('declines an empty group', async () => assert.match(await run('Split $10 between 0'), /Try/))
test('keeps all steps', async () =>
  assert.match(await run(examples[1][1]), /3. Share the release build/))
