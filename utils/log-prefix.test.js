import test from 'node:test'
import assert from 'node:assert/strict'

import log from 'loglevel'

import { applyLogPrefix } from './log-prefix.js'

const tag = name => text => `<${name}>${text}</${name}>`
const colors = Object.fromEntries(['DEFAULT', 'TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR'].map(name => [name, tag(name)]))
const now = () => new Date(2026, 0, 2, 3, 4, 5)
let loggers = 0

// loglevel binds console methods when it builds a logger's methods, so mock them first.
const setup = (t, level = 'trace') => {
  const calls = []
  for (const method of ['trace', 'log', 'info', 'warn', 'error']) {
    t.mock.method(console, method, (...args) => calls.push([method, ...args]))
  }
  const logger = log.getLogger(`log-prefix-test-${loggers++}`)
  logger.setLevel(level, false)
  applyLogPrefix(logger, { colors, now })
  return { logger, calls }
}

test('applyLogPrefix joins a coloured local-time timestamp and level onto a string message.', t => {
  const { logger, calls } = setup(t)
  logger.info('ready', 42)
  assert.deepEqual(calls, [['info', '<DEFAULT>[03:04:05]</DEFAULT> <INFO>INFO</INFO> ready', 42]])
})

test('applyLogPrefix puts the prefix before a non-string first argument.', t => {
  const { logger, calls } = setup(t)
  const error = new Error('boom')
  logger.trace(error)
  assert.deepEqual(calls, [['trace', '<DEFAULT>[03:04:05]</DEFAULT> <TRACE>TRACE</TRACE>', error]])
})

test('applyLogPrefix keeps console format specifiers in the message.', t => {
  const { logger, calls } = setup(t)
  logger.warn('%s of %d', 'one', 2)
  assert.deepEqual(calls, [['warn', '<DEFAULT>[03:04:05]</DEFAULT> <WARN>WARN</WARN> %s of %d', 'one', 2]])
})

test('applyLogPrefix keeps loglevel console methods for each level.', t => {
  const { logger, calls } = setup(t)
  for (const method of ['trace', 'debug', 'info', 'warn', 'error']) logger[method]('m')
  assert.deepEqual(calls.map(([method, prefixed]) => [method, prefixed]), [
    ['trace', '<DEFAULT>[03:04:05]</DEFAULT> <TRACE>TRACE</TRACE> m'],
    ['log', '<DEFAULT>[03:04:05]</DEFAULT> <DEBUG>DEBUG</DEBUG> m'],
    ['info', '<DEFAULT>[03:04:05]</DEFAULT> <INFO>INFO</INFO> m'],
    ['warn', '<DEFAULT>[03:04:05]</DEFAULT> <WARN>WARN</WARN> m'],
    ['error', '<DEFAULT>[03:04:05]</DEFAULT> <ERROR>ERROR</ERROR> m']
  ])
})

test('applyLogPrefix leaves methods below the level silent, including after setLevel.', t => {
  const { logger, calls } = setup(t, 'warn')
  logger.info('hidden')
  logger.error('shown')
  logger.setLevel('silent', false)
  logger.error('hidden')
  assert.deepEqual(calls, [['error', '<DEFAULT>[03:04:05]</DEFAULT> <ERROR>ERROR</ERROR> shown']])
})
