import test from 'node:test'
import assert from 'node:assert/strict'
import { sep } from 'path'
import fs from 'fs/promises'

import StreamZip from 'node-stream-zip'

import { execFile, execSync } from 'node:child_process'
import { promisify } from 'node:util'

import { FIXTURES_PATH } from '../constants.js'

const QUOTING_HINT = /Hint: --file takes a single value.*quote the glob/

/**
 * Runs the CLI without a shell, so arguments arrive exactly as listed.
 * @param {string[]} args
 * @returns {Promise<{code: number, stdout: string, stderr: string}>}
 */
const runCli = async (args) => {
  try {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, ['bin/cli.js', ...args])
    return { code: 0, stdout, stderr }
  } catch (err) {
    return { code: err.code, stdout: err.stdout, stderr: err.stderr }
  }
}

// TODO: Actual tests CLI test suite.
// For this very first version of this package, a decision was made to focus on tests of the underlying library.
test('Invoke "create" command and check that a WACZ was created.', async (_t) => {
  const output = 'tmp.wacz'

  let command = 'node bin/cli create '
  command += `--file "${FIXTURES_PATH}${sep}*.warc.gz" `
  command += `--output ${output} `

  execSync(command)

  // Check that a valid ZIP file was created as a result of the operation
  assert.doesNotThrow(() => new StreamZip.async({ file: output })) // eslint-disable-line

  await fs.unlink(output)
})

test('"create" given extra arguments, as from an unquoted glob, exits 1 with a quoting hint.', async (_t) => {
  const { code, stderr } = await runCli(['create', '-f', 'a.warc', 'b.warc', 'c.warc'])

  assert.equal(code, 1)
  assert.match(stderr, /too many arguments for 'create'/)
  assert.match(stderr, QUOTING_HINT)
})

test('"create" does not show the quoting hint for other usage errors.', async (_t) => {
  const { code, stderr } = await runCli(['create', '--no-such-option'])

  assert.equal(code, 1)
  assert.match(stderr, /unknown option/)
  assert.doesNotMatch(stderr, QUOTING_HINT)
})

test('"create --help" still exits 0 without the quoting hint.', async (_t) => {
  const { code, stdout, stderr } = await runCli(['create', '--help'])

  assert.equal(code, 0)
  assert.match(stdout, /Usage: .*create/)
  assert.doesNotMatch(stderr, QUOTING_HINT)
})
