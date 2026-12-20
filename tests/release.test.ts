// Drives scripts/release.mjs the way a maintainer and the release workflow do, against disposable git repositories.
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterAll, afterEach, describe, expect, it } from 'vitest'

const repoRoot = path.resolve(__dirname, '..')
const script = path.join(repoRoot, 'scripts/release.mjs')
const exec = promisify(execFile)

const scratch = mkdtempSync(path.join(tmpdir(), 'release-test-'))
afterAll(() => rmSync(scratch, { recursive: true, force: true }))

type Result = { code: number; out: string }

async function release(root: string, ...args: string[]): Promise<Result> {
  try {
    const { stdout, stderr } = await exec('node', [script, '--root', root, ...args])
    return { code: 0, out: stdout + stderr }
  } catch (error) {
    const { code, stdout, stderr } = error as { code: number; stdout: string; stderr: string }
    return { code, out: stdout + stderr }
  }
}

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const write = (root: string, file: string, text: string) => {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  writeFileSync(path.join(root, file), text)
}
const read = (root: string, file: string) => readFileSync(path.join(root, file), 'utf8')
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

const CHANGELOG = `# Changelog

Intro text.

## Unreleased

- Added the beta thing, which
  wraps onto a second line.

## 0.4.0

- Added alpha.

## 0.3.0

- Added the start.
`

const SOURCE = 'export const alpha = 1\n'
const builtItem = (content: string) => json({
  name: 'alpha', type: 'registry:lib', files: [{ path: 'registry/ios/alpha.ts', content, type: 'registry:lib' }],
})

let counter = 0
// A project with a bare remote, as a clone of it. It has the files the script reads, at version 0.4.0
// with entries waiting under Unreleased.
function project() {
  const dir = path.join(scratch, `project-${counter++}`)
  const remote = path.join(dir, 'remote.git')
  const root = path.join(dir, 'work')
  mkdirSync(root, { recursive: true })
  git(dir, 'init', '--bare', '-b', 'main', remote)
  git(root, 'init', '-b', 'main')
  git(root, 'config', 'user.name', 'Release Test')
  git(root, 'config', 'user.email', 'release@example.com')
  git(root, 'remote', 'add', 'origin', remote)
  write(root, 'package.json', json({ name: 'demo', version: '0.4.0', private: true }))
  write(root, 'package-lock.json', json({
    name: 'demo', version: '0.4.0', lockfileVersion: 3, requires: true,
    packages: { '': { name: 'demo', version: '0.4.0' }, 'node_modules/x': { version: '0.4.0' } },
  }))
  write(root, 'CHANGELOG.md', CHANGELOG)
  write(root, 'registry.json', json({
    name: 'demo', homepage: 'https://github.com/example/demo',
    items: [{ name: 'alpha', type: 'registry:lib', files: [{ path: 'registry/ios/alpha.ts', type: 'registry:lib' }] }],
  }))
  write(root, 'registry/ios/alpha.ts', SOURCE)
  write(root, 'public/r/alpha.json', builtItem(SOURCE))
  write(root, 'public/r/registry.json', json({ name: 'demo', items: [{ name: 'alpha' }] }))
  git(root, 'add', '.')
  git(root, 'commit', '-m', 'Start')
  git(root, 'push', 'origin', 'main')
  return { root, remote }
}

// The same project after `prepare 0.5.0` has been reviewed and merged to main.
async function prepared() {
  const p = project()
  expect((await release(p.root, 'prepare', '0.5.0')).code).toBe(0)
  git(p.root, 'commit', '-am', 'Prepare 0.5.0')
  git(p.root, 'push', 'origin', 'main')
  return p
}

describe('validate', () => {
  it('passes for this repository', async () => {
    const result = await release(repoRoot, 'validate')
    expect(result).toEqual({ code: 0, out: expect.stringContaining('PASS') })
  })

  it('passes for the project fixture, with entries waiting under Unreleased', async () => {
    expect((await release(project().root, 'validate')).code).toBe(0)
  })

  it.each([
    ['the lockfile version differs', (r: string) => write(r, 'package-lock.json', read(r, 'package-lock.json').replace('"version": "0.4.0",\n  "lockfileVersion"', '"version": "0.3.0",\n  "lockfileVersion"')), 'package-lock.json has version 0.3.0, but package.json has 0.4.0'],
    ['the lockfile root package differs', (r: string) => write(r, 'package-lock.json', read(r, 'package-lock.json').replace('"name": "demo",\n      "version": "0.4.0"', '"name": "demo",\n      "version": "0.3.0"')), 'package-lock.json packages[""] has version 0.3.0'],
    ['package.json is ahead of the changelog', (r: string) => write(r, 'package.json', read(r, 'package.json').replace('0.4.0', '0.5.0')), 'package.json is at 0.5.0, but the newest CHANGELOG.md entry is 0.4.0'],
    ['versions are out of order', (r: string) => write(r, 'CHANGELOG.md', read(r, 'CHANGELOG.md').replace('## 0.3.0', '## 0.4.0')), 'versions must be unique and newest first'],
    ['an entry is empty', (r: string) => write(r, 'CHANGELOG.md', read(r, 'CHANGELOG.md').replace('- Added the start.', '')), 'entry 0.3.0 has no bullet points'],
    ['the changelog loses Unreleased', (r: string) => write(r, 'CHANGELOG.md', read(r, 'CHANGELOG.md').replace('## Unreleased', '## Soon')), '"## Unreleased"'],
    ['an item was never built', (r: string) => rmSync(path.join(r, 'public/r/alpha.json')), 'public/r/alpha.json is missing'],
    ['a built item is left over', (r: string) => write(r, 'public/r/gone.json', '{}\n'), 'public/r/gone.json has no item in registry.json'],
    ['the built source is stale', (r: string) => write(r, 'registry/ios/alpha.ts', 'export const alpha = 2\n'), 'public/r/alpha.json is out of date with registry/ios/alpha.ts'],
    ['the built index is stale', (r: string) => write(r, 'public/r/registry.json', json({ items: [] })), 'public/r/registry.json does not list the items'],
  ])('fails when %s', async (_, break_, message) => {
    const { root } = project()
    break_(root)
    const result = await release(root, 'validate')
    expect(result.code).toBe(1)
    expect(result.out).toContain(message)
  })

  it('rejects pending entries hidden under a second Unreleased heading', async () => {
    const { root } = project()
    write(root, 'CHANGELOG.md', read(root, 'CHANGELOG.md').replace('## Unreleased', '## Unreleased\n\n## Unreleased'))
    const result = await release(root, 'validate', '0.4.0')
    expect(result.code).toBe(1)
    expect(result.out).toContain('duplicate "## Unreleased"')
  })

  it('fails for a version that is not ready to tag, saying why', async () => {
    const { root } = project()
    const result = await release(root, 'validate', '0.5.0')
    expect(result.code).toBe(1)
    expect(result.out).toContain('package.json is at 0.4.0, not 0.5.0')
    expect(result.out).toContain('entries under Unreleased')
    expect((await release(root, 'validate', 'v0.5')).out).toContain('is not a version like 1.2.3')
  })
})

describe('prepare', () => {
  it('rejects a proposed entry without bullets before changing any files', async () => {
    const { root } = project()
    write(root, 'CHANGELOG.md', read(root, 'CHANGELOG.md').replace('- Added the beta', 'Added the beta'))
    const files = ['CHANGELOG.md', 'package.json', 'package-lock.json']
    const before = files.map((file) => read(root, file))
    for (const flags of [['--dry-run'], []]) {
      const result = await release(root, 'prepare', '0.5.0', ...flags)
      expect(result.code).toBe(1)
      expect(result.out).toContain('entry 0.5.0 has no bullet points')
      expect(files.map((file) => read(root, file))).toEqual(before)
    }
  })

  it('dry run shows the plan and changes nothing', async () => {
    const { root } = project()
    const result = await release(root, 'prepare', '0.5.0', '--dry-run')
    expect(result).toEqual({ code: 0, out: expect.stringContaining('Would prepare 0.4.0 -> 0.5.0') })
    expect(git(root, 'status', '--porcelain')).toBe('')
  })

  it.each(['0.4.1', '0.5.0', '1.0.0'])('prepares %s so that it validates, changing only version lines and the changelog heading', async (version) => {
    const { root } = project()
    expect((await release(root, 'prepare', version)).code).toBe(0)
    expect(await release(root, 'validate', version)).toEqual({ code: 0, out: expect.stringContaining(`${version} is ready to tag`) })
    expect(git(root, 'diff', '--numstat').split('\n').map((l) => l.split('\t').join(' ')).sort()).toEqual([
      '1 1 package.json', '2 0 CHANGELOG.md', '2 2 package-lock.json',
    ])
    expect(read(root, 'CHANGELOG.md')).toContain(`## Unreleased\n\n## ${version}\n\n- Added the beta thing, which\n  wraps onto a second line.\n\n## 0.4.0`)
    expect(JSON.parse(read(root, 'package-lock.json')).packages['node_modules/x'].version).toBe('0.4.0')
  })

  it.each([
    ['0.4.0', 'is not newer than 0.4.0'],
    ['0.3.9', 'is not newer than 0.4.0'],
    ['0.5', 'is not a version like 1.2.3'],
  ])('refuses %s', async (version, message) => {
    const { root } = project()
    const result = await release(root, 'prepare', version)
    expect(result.code).toBe(1)
    expect(result.out).toContain(message)
    expect(git(root, 'status', '--porcelain')).toBe('')
  })

  it('refuses to run twice, and when nothing is waiting under Unreleased', async () => {
    const { root } = await prepared()
    const again = await release(root, 'prepare', '0.6.0')
    expect(again.code).toBe(1)
    expect(again.out).toContain('nothing under Unreleased')
  })

  it('does not prepare over a project that is already inconsistent', async () => {
    const { root } = project()
    write(root, 'public/r/alpha.json', builtItem('stale\n'))
    const result = await release(root, 'prepare', '0.5.0')
    expect(result.code).toBe(1)
    expect(result.out).toContain('fix these before preparing')
  })
})

describe('notes', () => {
  it('prints one entry, without its heading', async () => {
    const { root } = await prepared()
    expect(await release(root, 'notes', '0.5.0')).toEqual({ code: 0, out: '- Added the beta thing, which\n  wraps onto a second line.\n' })
    expect((await release(root, 'notes', '0.9.0')).out).toContain('no entry for 0.9.0')
  })
})

describe('tag', () => {
  it('dry run changes nothing, locally or on the remote', async () => {
    const { root, remote } = await prepared()
    const result = await release(root, 'tag', '0.5.0', '--push', '--dry-run')
    expect(result.out).toContain('Would create annotated tag v0.5.0')
    expect(result.out).toContain('Would push v0.5.0')
    expect(git(root, 'tag')).toBe('')
    expect(git(remote, 'tag')).toBe('')
  })

  it('creates an annotated tag carrying the notes, then pushes it', async () => {
    const { root, remote } = await prepared()
    expect((await release(root, 'tag', '0.5.0', '--push')).code).toBe(0)
    expect(git(root, 'cat-file', '-t', 'v0.5.0')).toBe('tag')
    expect(git(root, 'rev-parse', 'v0.5.0^{commit}')).toBe(git(root, 'rev-parse', 'HEAD'))
    expect(git(root, 'tag', '-n9', '-l', 'v0.5.0')).toContain('Added the beta thing')
    expect(git(remote, 'rev-parse', 'v0.5.0^{commit}')).toBe(git(root, 'rev-parse', 'HEAD'))
  })

  it('can be run again after it finished', async () => {
    const { root, remote } = await prepared()
    await release(root, 'tag', '0.5.0', '--push')
    const object = git(remote, 'rev-parse', 'v0.5.0')
    const again = await release(root, 'tag', '0.5.0', '--push')
    expect(again).toEqual({ code: 0, out: expect.stringContaining('already published') })
    expect(git(remote, 'rev-parse', 'v0.5.0')).toBe(object)
  })

  it('picks up where a failed push stopped', async () => {
    const { root, remote } = await prepared()
    expect((await release(root, 'tag', '0.5.0')).code).toBe(0)
    expect(git(remote, 'tag')).toBe('')
    const retry = await release(root, 'tag', '0.5.0', '--push')
    expect(retry.out).not.toContain('Created')
    expect(retry.out).toContain('Pushed v0.5.0')
    expect(git(remote, 'tag')).toBe('v0.5.0')
  })

  it('knows a tag published from another clone, and does not recreate it', async () => {
    const { root, remote } = await prepared()
    await release(root, 'tag', '0.5.0', '--push')
    git(root, 'tag', '-d', 'v0.5.0')
    const retry = await release(root, 'tag', '0.5.0', '--push')
    expect(retry.out).toContain('already published')
    expect(git(root, 'tag')).toBe('')
    expect(git(remote, 'tag')).toBe('v0.5.0')
  })

  it('never moves a published tag', async () => {
    const { root, remote } = await prepared()
    await release(root, 'tag', '0.5.0', '--push')
    const published = git(remote, 'rev-parse', 'v0.5.0')
    write(root, 'CHANGELOG.md', read(root, 'CHANGELOG.md').replace('- Added alpha.', '- Added alpha, differently.'))
    git(root, 'commit', '-am', 'Edit after the release')
    git(root, 'push', 'origin', 'main')
    const result = await release(root, 'tag', '0.5.0', '--push')
    expect(result.code).toBe(1)
    expect(result.out).toContain('Published tags are never moved')
    expect(git(remote, 'rev-parse', 'v0.5.0')).toBe(published)
    expect(git(root, 'rev-parse', 'v0.5.0')).toBe(published)
    // From a clone that doesn't have the tag, only the remote can say it exists.
    git(root, 'tag', '-d', 'v0.5.0')
    const fresh = await release(root, 'tag', '0.5.0', '--push')
    expect(fresh.code).toBe(1)
    expect(fresh.out).toContain('already exists on origin')
    expect(git(remote, 'rev-parse', 'v0.5.0')).toBe(published)
    expect(git(root, 'tag')).toBe('')
  })

  it('refuses an unpushed tag that points at another commit, rather than pushing it', async () => {
    const { root, remote } = await prepared()
    await release(root, 'tag', '0.5.0')
    const local = git(root, 'rev-parse', 'v0.5.0')
    write(root, 'later.txt', 'later\n')
    git(root, 'add', '.')
    git(root, 'commit', '-m', 'Later work')
    git(root, 'push', 'origin', 'main')
    const result = await release(root, 'tag', '0.5.0', '--push')
    expect(result.code).toBe(1)
    expect(result.out).toContain('already exists locally')
    expect(git(remote, 'tag')).toBe('')
    expect(git(root, 'rev-parse', 'v0.5.0')).toBe(local)
  })

  it('refuses a lightweight tag that is in the way', async () => {
    const { root } = await prepared()
    git(root, 'tag', 'v0.5.0')
    const result = await release(root, 'tag', '0.5.0', '--push')
    expect(result.code).toBe(1)
    expect(result.out).toContain('not annotated')
  })

  it('refuses a lightweight tag on the remote', async () => {
    const { root, remote } = await prepared()
    git(root, 'push', 'origin', 'HEAD:refs/tags/v0.5.0')
    const result = await release(root, 'tag', '0.5.0', '--push')
    expect(result.code).toBe(1)
    expect(result.out).toContain('exists on origin but is not annotated')
    expect(git(root, 'tag')).toBe('')
    expect(git(remote, 'cat-file', '-t', 'v0.5.0')).toBe('commit')
  })

  it('refuses uncommitted changes, unmerged commits and an unprepared version', async () => {
    const { root, remote } = await prepared()
    write(root, 'notes.txt', 'draft\n')
    expect((await release(root, 'tag', '0.5.0', '--push')).out).toContain('uncommitted changes')
    git(root, 'add', '.')
    git(root, 'commit', '-m', 'Not merged yet')
    expect((await release(root, 'tag', '0.5.0', '--push')).out).toContain('HEAD is not on origin/main')
    expect((await release(root, 'tag', '0.6.0', '--push')).out).toContain('0.6.0 is not ready to tag')
    expect(git(remote, 'tag')).toBe('')
  })

  it('tags an older commit that is on main', async () => {
    const { root, remote } = await prepared()
    const release5 = git(root, 'rev-parse', 'HEAD')
    write(root, 'later.txt', 'later\n')
    git(root, 'add', '.')
    git(root, 'commit', '-m', 'Later work')
    git(root, 'push', 'origin', 'main')
    git(root, 'checkout', '--detach', release5)
    expect((await release(root, 'tag', '0.5.0', '--push')).code).toBe(0)
    expect(git(remote, 'rev-parse', 'v0.5.0^{commit}')).toBe(release5)
  })
})

describe('pinned URLs', () => {
  let server: Server | undefined
  afterEach(() => new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve())))

  // Serves public/r the way raw.githubusercontent.com does. A path in `missing` answers 404 that many times first.
  async function serve(root: string, { tamper = {}, missing = {} }: { tamper?: Record<string, string>; missing?: Record<string, number> } = {}) {
    const misses = new Map(Object.entries(missing))
    server = createServer((req, res) => {
      const name = /^\/v0\.5\.0\/public\/r\/(.+)$/.exec(req.url ?? '')?.[1]
      if (!name || (misses.get(name) ?? 0) > 0) {
        if (name) misses.set(name, misses.get(name)! - 1)
        res.writeHead(404).end('Not found')
        return
      }
      res.writeHead(200).end(tamper[name] ?? readFileSync(path.join(root, 'public/r', name)))
    })
    await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as { port: number }
    return `http://127.0.0.1:${port}/{tag}/public/r/{name}.json`
  }

  it('prints the URL that pins an app, from the registry homepage', async () => {
    const { root } = await prepared()
    expect((await release(root, 'pin-url', '0.5.0')).out).toBe('https://raw.githubusercontent.com/example/demo/v0.5.0/public/r/{name}.json\n')
  })

  it('dry run lists what it would fetch without fetching', async () => {
    const { root } = await prepared()
    const result = await release(root, 'verify-pins', '0.5.0', '--dry-run', '--url-template', 'http://127.0.0.1:1/{tag}/{name}')
    expect(result).toEqual({ code: 0, out: 'Would fetch 2 files from http://127.0.0.1:1/v0.5.0/{name}\n' })
  })

  it('passes when every file matches public/r', async () => {
    const { root } = await prepared()
    const template = await serve(root)
    const result = await release(root, 'verify-pins', '0.5.0', '--url-template', template, '--retries', '0')
    expect(result).toEqual({ code: 0, out: expect.stringContaining('All 2 pinned URLs match public/r') })
  })

  it('waits for files that are not served yet, then passes', async () => {
    const { root } = await prepared()
    const template = await serve(root, { missing: { 'alpha.json': 2 } })
    const result = await release(root, 'verify-pins', '0.5.0', '--url-template', template, '--retries', '3', '--delay', '20')
    expect(result.code).toBe(0)
  })

  it('fails on a missing file and on a file that differs', async () => {
    const { root } = await prepared()
    const template = await serve(root, { tamper: { 'alpha.json': '{}' }, missing: { 'registry.json': 99 } })
    const result = await release(root, 'verify-pins', '0.5.0', '--url-template', template, '--retries', '1', '--delay', '10')
    expect(result.code).toBe(1)
    expect(result.out).toContain('2 of 2 pinned URLs failed')
    expect(result.out).toContain('/v0.5.0/public/r/alpha.json: differs from public/r')
    expect(result.out).toContain('/v0.5.0/public/r/registry.json: HTTP 404')
  })

  it('fails when nothing is listening', async () => {
    const { root } = await prepared()
    const result = await release(root, 'verify-pins', '0.5.0', '--url-template', 'http://127.0.0.1:1/{tag}/{name}', '--retries', '0')
    expect(result.code).toBe(1)
    expect(result.out).toContain('pinned URLs failed')
  })
})

describe('the whole release, as the workflow runs it', () => {
  it('validates, tags, pushes and verifies, and a second run changes nothing', async () => {
    const { root, remote } = await prepared()
    const steps = [['validate', '0.5.0'], ['tag', '0.5.0', '--dry-run'], ['tag', '0.5.0', '--push'], ['validate', '0.5.0']]
    for (const step of steps) expect((await release(root, ...step)).code, step.join(' ')).toBe(0)
    const before = git(remote, 'for-each-ref')
    for (const step of steps.slice(1)) expect((await release(root, ...step)).code, step.join(' ')).toBe(0)
    expect(git(remote, 'for-each-ref')).toBe(before)
  })
})

describe('the release workflow', () => {
  const workflow = readFileSync(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8')

  it('publishes only after the same gates as CI, and waits for a reviewer', () => {
    const ci = readFileSync(path.join(repoRoot, '.github/workflows/ci.yml'), 'utf8')
    for (const command of ['npm run check', 'npm run test:e2e', 'npm run test:install']) {
      expect(ci).toContain(command)
      expect(workflow).toContain(command)
    }
    expect(workflow).toMatch(/publish:\n {4}needs: \[validate, e2e, install\]\n {4}if: \$\{\{ !inputs\.dry_run \}\}/)
    expect(workflow).toContain('environment: release')
    expect(workflow).toMatch(/dry_run:[\s\S]*?default: true/)
  })

  it('copies release inputs through the environment, never into a shell script', () => {
    const uses = workflow.split('\n').filter((line) => line.includes('${{ inputs.'))
    expect(uses.length).toBeGreaterThan(0)
    for (const line of uses) expect(line).toMatch(/^\s*(VERSION:|if:)/)
  })
})
