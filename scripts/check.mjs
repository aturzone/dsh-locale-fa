/**
 * Validate the Persian dictionaries against the key/placeholder schema of the
 * DSH release they target, then confirm the committed `client.js` is current.
 *
 * Schema entries map each English key to the placeholders its English value
 * carries. A Persian dictionary may omit keys (lookup falls back to English)
 * but may not invent keys or drop/rename placeholders.
 *
 * Usage: node scripts/check.mjs [--verbose]
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const localesDir = join(root, 'locales')
const schema = JSON.parse(readFileSync(join(root, 'schema', 'keys.json'), 'utf8'))
const verbose = process.argv.includes('--verbose')

const FORBIDDEN = [
  ['\u200B', 'U+200B zero-width space'],
  ['\uFEFF', 'U+FEFF byte-order mark'],
  ['\u0000', 'U+0000 null'],
  ['\u202A', 'U+202A LRE'],
  ['\u202B', 'U+202B RLE'],
  ['\u202C', 'U+202C PDF'],
  ['\u202D', 'U+202D LRO'],
  ['\u202E', 'U+202E RLO'],
  ['\u2066', 'U+2066 LRI'],
  ['\u2067', 'U+2067 RLI'],
  ['\u2068', 'U+2068 FSI'],
  ['\u2069', 'U+2069 PDI'],
]

const placeholders = value => [...new Set([...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]))]
const sameSet = (a, b) => a.length === b.length && a.every(item => b.includes(item))

const errors = []
const rows = []
let totalKeys = 0
let totalCovered = 0

const files = new Map(
  readdirSync(localesDir)
    .filter(name => name.endsWith('.json'))
    .map(name => [name.slice(0, -'.json'.length), name]),
)
for (const ns of files.keys()) {
  if (schema.namespaces[ns] === undefined) errors.push(`locales/${ns}.json: namespace "${ns}" is not in schema/keys.json`)
}

for (const ns of Object.keys(schema.namespaces)) {
  const namespace = schema.namespaces[ns]
  totalKeys += Object.keys(namespace).length
  const file = files.get(ns)
  if (file === undefined) {
    rows.push({ ns, covered: 0, total: Object.keys(namespace).length, missing: Object.keys(namespace) })
    continue
  }
  const dict = JSON.parse(readFileSync(join(localesDir, file), 'utf8'))
  const keys = Object.keys(dict)
  const covered = keys.filter(key => key in namespace)
  totalCovered += covered.length
  for (const key of keys) {
    const expected = namespace[key]
    if (expected === undefined) {
      errors.push(`locales/${file}: key "${key}" is not in namespace "${ns}" for DSH ${schema.dsh}`)
      continue
    }
    const value = dict[key]
    if (typeof value !== 'string') {
      errors.push(`locales/${file}: "${key}" is not a string`)
      continue
    }
    if (value.trim() === '' && expected.empty !== true) errors.push(`locales/${file}: "${key}" is empty`)
    for (const [char, label] of FORBIDDEN) {
      if (value.includes(char)) errors.push(`locales/${file}: "${key}" contains ${label}`)
    }
    if (!sameSet(placeholders(value), expected.p)) {
      errors.push(
        `locales/${file}: "${key}" placeholders [${placeholders(value).join(', ')}]`
        + ` do not match [${expected.p.join(', ')}]`,
      )
    }
  }
  const missing = Object.keys(namespace).filter(key => !(key in dict))
  rows.push({ ns, covered: covered.length, total: Object.keys(namespace).length, missing })
}

const { execFileSync } = await import('node:child_process')
try {
  execFileSync(process.execPath, [join(root, 'scripts', 'build-client.mjs'), '--check'], { stdio: 'pipe' })
} catch (error) {
  errors.push(String(error.stderr ?? error.message).trim())
}

const width = Math.max(...rows.map(row => row.ns.length))
for (const row of rows) {
  const percent = row.total === 0 ? 100 : Math.round((row.covered / row.total) * 100)
  console.log(`${row.ns.padEnd(width)}  ${String(row.covered).padStart(3)}/${String(row.total).padEnd(3)} ${String(percent).padStart(3)}%`)
  if (verbose && row.missing.length > 0) console.log(`  missing: ${row.missing.join(', ')}`)
}
console.log(`total ${totalCovered}/${totalKeys}`)

if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}
console.log('ok: keys, placeholders, characters, and client.js are consistent')
