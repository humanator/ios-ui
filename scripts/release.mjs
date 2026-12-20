#!/usr/bin/env node
// The repeatable steps of a registry release. See docs/releasing.md.
//
//   validate [X.Y.Z]   Checks that package.json, package-lock.json, CHANGELOG.md and public/r agree.
//                      With a version it also checks that the release is ready to tag.
//   prepare X.Y.Z      Bumps both versions and turns "Unreleased" into the release's changelog entry.
//   notes X.Y.Z        Prints the changelog entry, for the release page and the tag message.
//   tag X.Y.Z          Creates the annotated tag vX.Y.Z on HEAD. Never moves a tag that exists.
//   pin-url X.Y.Z      Prints the namespace URL that pins an app to the release.
//   verify-pins X.Y.Z  Fetches every item from the pinned URLs and compares it with public/r.
//
// Options: --dry-run (prepare, tag, verify-pins), --push (tag), --remote, --branch (tag),
// --url-template, --retries, --delay (verify-pins), --root.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const SEMVER = /^\d+\.\d+\.\d+$/

class ReleaseError extends Error {}

const compare = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

const readText = (root, file) => {
  try {
    return readFileSync(path.join(root, file), 'utf8')
  } catch {
    throw new ReleaseError(`${file} can't be read`)
  }
}
const readJson = (root, file) => {
  try {
    return JSON.parse(readText(root, file))
  } catch (error) {
    if (error instanceof ReleaseError) throw error
    throw new ReleaseError(`${file} isn't valid JSON`)
  }
}

function requireVersion(version) {
  if (!SEMVER.test(version ?? '')) throw new ReleaseError(`"${version ?? ''}" is not a version like 1.2.3`)
  return version
}

// --- changelog ---------------------------------------------------------------------------------

function parseChangelog(text) {
  const lines = text.split('\n')
  const sections = []
  lines.forEach((line, index) => {
    const heading = /^## (.+?)\s*$/.exec(line)
    if (heading) sections.push({ title: heading[1], line: index, body: [] })
    else sections.at(-1)?.body.push(line)
  })
  for (const section of sections) section.text = section.body.join('\n').trim()
  return { lines, sections }
}

function changelogErrors({ lines, sections }) {
  const errors = []
  if (lines[0] !== '# Changelog') errors.push('CHANGELOG.md must start with "# Changelog"')
  if (sections[0]?.title !== 'Unreleased') errors.push('CHANGELOG.md must start its entries with "## Unreleased"')
  if (sections.filter((s) => s.title === 'Unreleased').length > 1) errors.push('CHANGELOG.md has duplicate "## Unreleased" headings')
  let previous
  for (const section of sections.filter((s) => s.title !== 'Unreleased')) {
    if (!SEMVER.test(section.title)) {
      errors.push(`CHANGELOG.md heading "## ${section.title}" is not a version like 1.2.3`)
      continue
    }
    if (previous && compare(section.title, previous) >= 0) {
      errors.push(`CHANGELOG.md lists ${section.title} after ${previous}; versions must be unique and newest first`)
    }
    previous = section.title
    if (!/^- /m.test(section.text)) errors.push(`CHANGELOG.md entry ${section.title} has no bullet points`)
  }
  return errors
}

// --- validate ----------------------------------------------------------------------------------

function registryErrors(root) {
  const errors = []
  const registry = readJson(root, 'registry.json')
  const names = registry.items.map((item) => item.name)
  const duplicate = names.find((name, i) => names.indexOf(name) !== i)
  if (duplicate) errors.push(`registry.json lists ${duplicate} twice`)

  const built = readdirSync(path.join(root, 'public/r')).filter((file) => file.endsWith('.json'))
  for (const file of built) {
    const name = file.slice(0, -'.json'.length)
    if (name !== 'registry' && !names.includes(name)) errors.push(`public/r/${file} has no item in registry.json`)
  }

  const index = readJson(root, 'public/r/registry.json')
  if (JSON.stringify(index.items?.map((item) => item.name)) !== JSON.stringify(names)) {
    errors.push('public/r/registry.json does not list the items in registry.json. Run npm run build')
  }

  for (const item of registry.items) {
    const file = `public/r/${item.name}.json`
    if (!existsSync(path.join(root, file))) {
      errors.push(`${file} is missing. Run npm run build`)
      continue
    }
    const output = readJson(root, file)
    if (output.name !== item.name) errors.push(`${file} is for "${output.name}", not "${item.name}"`)
    for (const source of item.files ?? []) {
      const entry = output.files?.find((f) => f.path === source.path)
      if (!entry) errors.push(`${file} does not include ${source.path}. Run npm run build`)
      else if (entry.content !== readText(root, source.path)) errors.push(`${file} is out of date with ${source.path}. Run npm run build`)
    }
  }
  return errors
}

function validate(root, target) {
  if (target !== undefined) requireVersion(target)
  const errors = []
  const pkg = readJson(root, 'package.json')
  const lock = readJson(root, 'package-lock.json')
  if (!SEMVER.test(pkg.version ?? '')) errors.push(`package.json version "${pkg.version}" is not a version like 1.2.3`)
  for (const [where, version] of [['package-lock.json', lock.version], ['package-lock.json packages[""]', lock.packages?.['']?.version]]) {
    if (version !== pkg.version) errors.push(`${where} has version ${version}, but package.json has ${pkg.version}`)
  }

  const changelog = parseChangelog(readText(root, 'CHANGELOG.md'))
  errors.push(...changelogErrors(changelog))
  const latest = changelog.sections.find((s) => SEMVER.test(s.title))
  if (!latest) errors.push('CHANGELOG.md has no released versions')
  else if (latest.title !== pkg.version) {
    errors.push(`package.json is at ${pkg.version}, but the newest CHANGELOG.md entry is ${latest.title}`)
  }

  errors.push(...registryErrors(root))

  if (target !== undefined) {
    if (pkg.version !== target) errors.push(`package.json is at ${pkg.version}, not ${target}. Run: npm run release -- prepare ${target}`)
    const unreleased = changelog.sections.find((s) => s.title === 'Unreleased')
    if (unreleased?.text) errors.push(`CHANGELOG.md still has entries under Unreleased. A ${target} release would leave them out`)
  }
  return errors
}

// --- prepare -----------------------------------------------------------------------------------

// Rewrites a JSON file only if serialising it unchanged gives the same bytes, so a bump never reformats.
function withVersion(root, file, version, update) {
  const text = readText(root, file)
  const data = JSON.parse(text)
  if (`${JSON.stringify(data, null, 2)}\n` !== text) throw new ReleaseError(`${file} is not formatted the way npm writes it`)
  update(data, version)
  return `${JSON.stringify(data, null, 2)}\n`
}

function prepare(root, version, dryRun, log) {
  requireVersion(version)
  const errors = validate(root)
  if (errors.length) throw new ReleaseError(`fix these before preparing a release:\n- ${errors.join('\n- ')}`)

  const current = readJson(root, 'package.json').version
  if (compare(version, current) <= 0) throw new ReleaseError(`${version} is not newer than ${current}`)

  const changelog = parseChangelog(readText(root, 'CHANGELOG.md'))
  const unreleased = changelog.sections.find((s) => s.title === 'Unreleased')
  if (!unreleased.text) throw new ReleaseError('CHANGELOG.md has nothing under Unreleased to release')

  const lines = [...changelog.lines]
  lines.splice(unreleased.line + 1, 0, '', `## ${version}`)
  const files = {
    'CHANGELOG.md': lines.join('\n'),
    'package.json': withVersion(root, 'package.json', version, (pkg, v) => { pkg.version = v }),
    'package-lock.json': withVersion(root, 'package-lock.json', version, (lock, v) => {
      lock.version = v
      lock.packages[''].version = v
    }),
  }

  const proposed = changelogErrors(parseChangelog(files['CHANGELOG.md']))
  if (proposed.length) throw new ReleaseError(`cannot prepare this changelog:\n- ${proposed.join('\n- ')}`)

  log(`${dryRun ? 'Would prepare' : 'Prepared'} ${current} -> ${version}`)
  for (const file of Object.keys(files)) log(`  ${dryRun ? 'would change' : 'changed'} ${file}`)
  if (dryRun) return
  for (const [file, text] of Object.entries(files)) writeFileSync(path.join(root, file), text)
  const after = validate(root, version)
  if (after.length) throw new ReleaseError(`the prepared files do not validate:\n- ${after.join('\n- ')}`)
  log(`Review the diff, then commit it and merge it to main before releasing.`)
}

// --- notes and tag -----------------------------------------------------------------------------

function notes(root, version) {
  requireVersion(version)
  const section = parseChangelog(readText(root, 'CHANGELOG.md')).sections.find((s) => s.title === version)
  if (!section?.text) throw new ReleaseError(`CHANGELOG.md has no entry for ${version}`)
  return section.text
}

function git(root, args, { optional = false } = {}) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch (error) {
    if (optional) return null
    throw new ReleaseError(`git ${args.join(' ')} failed: ${String(error.stderr || error.message).trim()}`)
  }
}

// What a remote has for a tag, without fetching it: { commit, annotated } or null.
function remoteTag(root, remote, tag) {
  const refs = git(root, ['ls-remote', '--tags', remote, `refs/tags/${tag}`, `refs/tags/${tag}^{}`])
    .split('\n').filter(Boolean).map((line) => line.split('\t'))
  if (!refs.length) return null
  const peeled = refs.find(([, ref]) => ref.endsWith('^{}'))
  return { commit: (peeled ?? refs[0])[0], annotated: Boolean(peeled) }
}

function tag(root, version, { dryRun, push, remote, branch }, log) {
  requireVersion(version)
  const name = `v${version}`
  const errors = validate(root, version)
  if (errors.length) throw new ReleaseError(`${version} is not ready to tag:\n- ${errors.join('\n- ')}`)
  if (git(root, ['status', '--porcelain'])) throw new ReleaseError('the working tree has uncommitted changes')

  const head = git(root, ['rev-parse', 'HEAD'])
  const local = git(root, ['cat-file', '-t', `refs/tags/${name}`], { optional: true })
  const localCommit = local && git(root, ['rev-parse', `refs/tags/${name}^{commit}`])
  const published = remoteTag(root, remote, name)
  const moved = (where, commit) => new ReleaseError(
    `${name} already exists ${where} at ${commit.slice(0, 7)}, not HEAD (${head.slice(0, 7)}). Published tags are never moved. Release a new version instead`)
  if (local && local !== 'tag') throw new ReleaseError(`${name} exists locally but is not annotated`)
  if (local && localCommit !== head) throw moved('locally', localCommit)
  if (published && !published.annotated) throw new ReleaseError(`${name} exists on ${remote} but is not annotated`)
  if (published && published.commit !== head) throw moved(`on ${remote}`, published.commit)

  const tip = git(root, ['ls-remote', remote, `refs/heads/${branch}`]).split('\t')[0]
  if (!tip) throw new ReleaseError(`${remote} has no branch ${branch}`)
  if (tip !== head) {
    const status = spawnSync('git', ['merge-base', '--is-ancestor', head, tip], { cwd: root }).status
    if (status === 1) throw new ReleaseError(`HEAD is not on ${remote}/${branch}. Releases are tagged from commits that are on ${branch}`)
    if (status !== 0) throw new ReleaseError(`can't compare HEAD with ${remote}/${branch}. Fetch the full history first`)
  }

  const plan = []
  if (!local && !published) plan.push('create')
  if (push && !published) plan.push('push')
  if (!plan.length) {
    log(`${name} is already ${published ? `published on ${remote}` : 'tagged'} at ${head.slice(0, 7)}. Nothing to do`)
    return
  }
  if (plan.includes('create')) {
    if (!dryRun) git(root, ['tag', '-a', name, '-m', `Release ${name}\n\n${notes(root, version)}`, head])
    log(`${dryRun ? 'Would create' : 'Created'} annotated tag ${name} at ${head.slice(0, 7)}`)
  }
  if (plan.includes('push')) {
    if (!dryRun) git(root, ['push', remote, `refs/tags/${name}:refs/tags/${name}`])
    log(`${dryRun ? 'Would push' : 'Pushed'} ${name} to ${remote}`)
  }
}

// --- pinned URLs -------------------------------------------------------------------------------

function pinTemplate(root, version, urlTemplate) {
  const name = `v${requireVersion(version)}`
  if (urlTemplate) return urlTemplate.replaceAll('{tag}', name)
  const repo = /github\.com\/([^/]+\/[^/]+?)\/?$/.exec(readJson(root, 'registry.json').homepage ?? '')?.[1]
  if (!repo) throw new ReleaseError('registry.json has no GitHub homepage to build the pinned URL from. Pass --url-template')
  return `https://raw.githubusercontent.com/${repo}/${name}/public/r/{name}.json`
}

async function verifyPins(root, version, { dryRun, urlTemplate, retries, delay }, log) {
  const template = pinTemplate(root, version, urlTemplate)
  const names = ['registry', ...readJson(root, 'registry.json').items.map((item) => item.name)]
  const local = (name) => path.join(root, 'public/r', `${name}.json`)
  const missing = names.filter((name) => !existsSync(local(name)))
  if (missing.length) throw new ReleaseError(`public/r has no ${missing.join(', ')}. Run npm run build`)

  if (dryRun) {
    log(`Would fetch ${names.length} files from ${template}`)
    return
  }
  const check = async (name) => {
    const url = template.replaceAll('{name}', name)
    let problem
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt) await new Promise((resolve) => setTimeout(resolve, delay))
      try {
        const response = await fetch(url)
        if (!response.ok) problem = `HTTP ${response.status}`
        else if (Buffer.compare(Buffer.from(await response.arrayBuffer()), readFileSync(local(name))) !== 0) {
          problem = 'differs from public/r'
        } else return null
      } catch (error) {
        problem = error.cause?.code ?? error.message
      }
    }
    return `${url}: ${problem}`
  }
  const failures = (await Promise.all(names.map(check))).filter(Boolean)
  if (failures.length) throw new ReleaseError(`${failures.length} of ${names.length} pinned URLs failed:\n- ${failures.join('\n- ')}`)
  log(`All ${names.length} pinned URLs match public/r (${template})`)
}

// --- command line ------------------------------------------------------------------------------

async function main(argv, log = console.log) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean', default: false },
      push: { type: 'boolean', default: false },
      remote: { type: 'string', default: 'origin' },
      branch: { type: 'string', default: 'main' },
      root: { type: 'string', default: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') },
      'url-template': { type: 'string' },
      retries: { type: 'string', default: '5' },
      delay: { type: 'string', default: '5000' },
    },
  })
  const [command, version] = positionals
  const root = path.resolve(values.root)
  const dryRun = values['dry-run']
  switch (command) {
    case 'validate': {
      const errors = validate(root, version)
      if (errors.length) throw new ReleaseError(`${errors.length} problem${errors.length > 1 ? 's' : ''}:\n- ${errors.join('\n- ')}`)
      log(version ? `PASS: ${version} is ready to tag` : 'PASS: versions, changelog and public/r agree')
      return
    }
    case 'prepare': return prepare(root, version, dryRun, log)
    case 'notes': return log(notes(root, version))
    case 'tag': return tag(root, version, { dryRun, push: values.push, remote: values.remote, branch: values.branch }, log)
    case 'pin-url': return log(pinTemplate(root, version, values['url-template']))
    case 'verify-pins':
      return verifyPins(root, version, {
        dryRun, urlTemplate: values['url-template'], retries: Number(values.retries), delay: Number(values.delay),
      }, log)
    default:
      throw new ReleaseError('usage: release.mjs validate|prepare|notes|tag|pin-url|verify-pins [X.Y.Z] [options]')
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`FAIL: ${error instanceof ReleaseError ? error.message : error.stack}`)
    process.exit(1)
  })
}
