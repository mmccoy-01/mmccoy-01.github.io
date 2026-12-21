// Offline only. Every run gets a new workspace and the restored repository has no remote.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const project = fileURLToPath(new URL('../', import.meta.url))
const vault = join(project, '.local-deploy')
const bundle = join(vault, 'legacy.bundle')
const work = mkdtempSync(join(vault, 'trial-'))
const source = join(work, 'source')
const pages = join(work, 'pages')
const read = path => readFileSync(path, 'utf8')
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const git = (cwd, ...args) => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', '-c', 'core.hooksPath=/dev/null', ...args],
  { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const node = (cwd, ...args) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit' })
const commit = (cwd, message) => git(cwd, '-c', 'user.name=Local release rehearsal',
  '-c', 'user.email=rehearsal@example.invalid', 'commit', '-m', message)
const publish = 'codex/pages'
const bridge = 'codex/now-bridge'
const now = 'now/index.html'
const data = '_data/now.json'
console.log('Trial directory', work)
node(project, 'scripts/validate.mjs', '--release')
git(project, 'bundle', 'verify', bundle)
git(work, 'clone', '--single-branch', '--branch', 'main', bundle, source)
git(source, 'remote', 'remove', 'origin')
// The old .gitattributes requests text=auto. A Windows checkout must preserve Pages bytes.
git(source, 'config', 'core.autocrlf', 'false')
git(source, 'config', 'core.eol', 'lf')
assert.equal(git(source, 'remote'), '')
const old = git(source, 'rev-parse', 'HEAD')
const tag = 'before-katalepsara-' + old.slice(0, 7)
git(source, 'tag', tag, old)
assert.equal(read(join(source, 'CNAME')).trim(), 'katalepsara.com')
const original = readFileSync(join(source, data))
assert.deepEqual(JSON.parse(original), JSON.parse(read(join(project, '_data/now.json'))),
  'The backup and release use different Now data. Reconcile the approved data before packaging.')

// Prepare a proposed change against main without activating any GitHub workflow.
git(source, 'switch', '-c', bridge)
for (const name of ['sync-now.mjs', 'render-now.mjs', 'pages-now.yml']) {
  const folder = name.endsWith('.yml') ? '.github/workflows' : 'scripts'
  cpSync(join(project, 'automation', name), join(source, folder, name))
  git(source, 'add', folder + '/' + name)
}
commit(source, 'Propose a draft Pages update after each approved Now change')
node(source, 'tests/now-issue-update.test.mjs')

// Initialize the static branch separately so its root can never include a prior source tree.
mkdirSync(pages)
git(pages, 'init', '-b', publish)
cpSync(join(project, 'release'), pages, { recursive: true })
writeFileSync(join(pages, 'CNAME'), 'katalepsara.com\n')
git(pages, 'add', '-f', '--', '.')
commit(pages, 'Stage verified Katâlepsāra site for branch publishing')
const candidate = git(pages, 'rev-parse', 'HEAD')
const files = git(pages, 'ls-files').split('\n')
assert.ok(files.includes('.nojekyll') && files.includes('CNAME'))
assert.ok(files.every(f => !f.startsWith('.github/') && !f.startsWith('cv/')))
git(source, 'fetch', pages, 'refs/heads/' + publish + ':refs/heads/' + publish)
const sync = () => node(source, 'scripts/sync-now.mjs', pages)
sync()
assert.equal(git(pages, 'status', '--porcelain'), '')

// Reproduce the owner form with no network, no API keys and no writes outside the trial.
const event = join(work, 'sample.json')
writeFileSync(event, JSON.stringify({
  repository: {owner: {login: 'mmccoy-01'}},
  issue: {user: {login: 'mmccoy-01'}, body: '### Working on\n\nRehearsal [example](https://example.com/now) <unsafe>\n\n### Reading\n\n_No response_'}
}))
node(source, 'scripts/apply-now-issue.mjs', '--event', event, '--write')
sync()
assert.equal(git(pages, 'diff', '--name-only'), now)
assert.ok(read(join(pages, now)).includes('Rehearsal <a href="https://example.com/now">example</a> &lt;unsafe&gt;'))
const rendered = hash(join(pages, now))
sync()
assert.equal(hash(join(pages, now)), rendered)
writeFileSync(join(source, data), original)
sync()
assert.equal(git(pages, 'status', '--porcelain'), '')
assert.equal(git(source, 'status', '--porcelain'), '')
console.log('Form, isolated Now update, repeat run and data rollback passed')

// Exercise the switch both ways and verify the restored commit and the entire static tree.
git(source, 'switch', publish)
assert.equal(git(source, 'rev-parse', 'HEAD'), candidate)
git(source, 'switch', 'main')
assert.equal(git(source, 'rev-parse', 'HEAD'), old)
assert.equal(git(source, 'status', '--porcelain'), '')
assert.equal(read(join(source, 'CNAME')).trim(), 'katalepsara.com')
git(source, 'switch', publish)
assert.equal(git(source, 'status', '--porcelain'), '')
for (const file of files) assert.equal(hash(join(source, file)), hash(join(pages, file)), file)
assert.equal(files.length, readdirSync(join(project, 'release'), {recursive:true, withFileTypes:true})
  .filter(entry => entry.isFile()).length + 1)
const output = join(work, 'candidate.bundle')
git(source, 'bundle', 'create', output, publish, bridge, tag, 'main')
git(source, 'bundle', 'verify', output)
const report = { old, tag, candidate, bridge: git(source, 'rev-parse', bridge), files: files.length,
  legacySHA256: hash(bundle), candidateSHA256: hash(output) }
writeFileSync(join(work, 'verified.json'), JSON.stringify(report, null, 2) + '\n')
console.log('Source rollback and static restore passed', report)
