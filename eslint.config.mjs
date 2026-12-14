// .mjs rather than .js: package.json "files" publishes root *.js, and this config must not ship.
import { globalIgnores } from 'eslint/config'
import { neostandard } from 'neostandard'

export default [
  globalIgnores(['node_modules/', '.plans/', 'fixtures/', 'tmp/']),
  ...neostandard(),
  {
    // neostandard omits these; they were enforced under standard 17.
    rules: {
      'dot-notation': ['error', { allowKeywords: true }],
      'no-duplicate-imports': 'error'
    }
  }
]
