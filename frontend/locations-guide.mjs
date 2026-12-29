import { writeFileSync } from 'node:fs'
import { methods, places } from './src/locations.ts'

const output = [
  '# Where to pay · 2026–27',
  '',
  'Columbia and Barnard dining, services and Flex partners. Updated December 28, 2026.',
  '',
  'Yes means listed for regular service. A question mark means check first. A dash means no listing. Payment rules, building access and hours can change. See [sources and break rules](SOURCES.md) and the [current Flex directory](https://www.acceptinglocations.com/columbia/).',
]
for (const area of new Set(places.map((p) => p.area))) {
  output.push(
    '', '## ' + area, '',
    '| Place | Location | ' + Object.values(methods).join(' | ') + ' |',
    '|---|---|:---:|:---:|:---:|:---:|:---:|',
  )
  const rows = places.filter((p) => p.area === area)
  for (const p of rows) {
    const cells = Object.keys(methods).map((m) =>
      p.accepts.includes(m) ? 'Yes' : p.check.includes(m) ? '?' : '—',
    )
    output.push('| ' + [p.name, p.where, ...cells].join(' | ') + ' |')
  }
  if (rows.some((p) => p.note)) output.push('')
  for (const note of new Set(rows.map((p) => p.note).filter(Boolean))) {
    const names = rows.filter((p) => p.note === note).map((p) => p.name)
    output.push('- **' + names.join(', ') + '** · ' + note)
  }
}
writeFileSync(new URL('../LOCATIONS.md', import.meta.url), output.join('\n') + '\n')
