import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { AtomicOutput } from './atomic-output.js'

test('dispose settles when the archive stream has ended but not yet emitted end', { timeout: 10000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'js-wacz-test-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  // The window is timing-dependent, so repeat: a single attempt with this shape hit it about half the time.
  for (let attempt = 0; attempt < 25; attempt++) {
    const output = new AtomicOutput(join(directory, 'output.wacz'))
    output.archive.append(Buffer.alloc(200_000, 1), { name: 'archive/data.warc' })
    output.archive.append('{}', { name: 'datapackage.json' })
    for (let turn = 0; turn < 3; turn++) await nextTurn()
    await output.dispose()
  }
  assert.deepEqual(await readdir(directory), [])
})
