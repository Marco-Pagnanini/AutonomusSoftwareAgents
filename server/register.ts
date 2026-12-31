// Register local code explicitly from the terminal, never from an HTTP request.
import {
  readFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  readdirSync,
  copyFileSync,
  symlinkSync,
} from 'node:fs'
import { resolve, relative, dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import type { Agent } from '../src/types'
const [name, folder, entry] = process.argv.slice(2)
if (!name || !entry || !folder) throw Error('Usage: pnpm agent "My agent" ./folder main.ts')
const root = resolve(folder),
  files: string[] = []
function scan(dir: string) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (f.name.startsWith('.') || ['node_modules', 'coverage'].includes(f.name)) continue
    const path = join(dir, f.name)
    if (f.isDirectory()) scan(path)
    if (f.isFile() && /\.(?:[cm]?[jt]s|json|txt|md|pddl|yaml)$/.test(f.name)) files.push(relative(root, path))
  }
}
scan(root)
if (!files.includes(entry) || !/[.][cm]?[jt]s$/.test(entry))
  throw Error('Provide a relative JS or TS entry inside the agent directory')
const hash = createHash('sha256').update(JSON.stringify([name, entry]))
for (const file of files.sort()) hash.update(JSON.stringify(file)).update(readFileSync(join(root, file)))
const id = hash.digest('hex').slice(0, 16),
  cwd = resolve('.asa/versions', id)
const registry = '.asa/agents.json'
const agents: Agent[] = existsSync(registry) ? JSON.parse(readFileSync(registry, 'utf8')) : []
if (!agents.some((a) => a.id === id)) {
  for (const file of files) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true })
    copyFileSync(join(root, file), join(cwd, file))
  }
  if (existsSync(join(root, 'node_modules')))
    symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir')
  agents.unshift({ id, name, entry, cwd, strategy: 'external', version: id.slice(0, 7) })
  writeFileSync(registry, JSON.stringify(agents, null, 2))
}
console.log(name, id)
