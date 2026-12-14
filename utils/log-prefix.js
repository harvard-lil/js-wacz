import { LOGGING_COLORS } from '../constants.js'

const formatTime = date => date.toTimeString().replace(/.*(\d{2}:\d{2}:\d{2}).*/, '$1')

/**
 * Prefixes each message of a loglevel logger with a coloured `[HH:MM:SS] LEVEL` tag (local time).
 * Uses loglevel's `methodFactory` plugin hook; the logger keeps its level and console streams.
 *
 * @param {import('loglevel').Logger} logger - Logger to modify in place.
 * @param {Object} [options]
 * @param {Object<string, function(string): string>} [options.colors=LOGGING_COLORS] - `DEFAULT` for the timestamp and one function per upper-case level name.
 * @param {function(): Date} [options.now] - Clock used for the timestamp.
 * @returns {void}
 */
export const applyLogPrefix = (logger, { colors = LOGGING_COLORS, now = () => new Date() } = {}) => {
  const originalFactory = logger.methodFactory

  logger.methodFactory = (methodName, logLevel, loggerName) => {
    const rawMethod = originalFactory(methodName, logLevel, loggerName)
    const level = methodName.toUpperCase()

    return (...args) => {
      const prefix = `${colors.DEFAULT(`[${formatTime(now())}]`)} ${colors[level](level)}`
      // Joined into a leading string so console format specifiers in the message still apply.
      if (typeof args[0] === 'string') {
        args[0] = `${prefix} ${args[0]}`
      } else {
        args.unshift(prefix)
      }
      rawMethod(...args)
    }
  }

  logger.rebuild()
}
