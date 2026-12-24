import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'inherit' })
const gitOut = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/

function bumpVersion(current, kind) {
  const match = SEMVER.exec(current)
  if (!match) throw new Error(`package.json version "${current}" is not valid semver`)
  let major = Number(match[1])
  let minor = Number(match[2])
  let patch = Number(match[3])
  if (kind === 'major') {
    major++
    minor = 0
    patch = 0
  } else if (kind === 'minor') {
    minor++
    patch = 0
  } else {
    patch++
  }
  return `${major}.${minor}.${patch}`
}

const currentVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const bump = process.argv[2] ?? 'patch'
let version
if (bump === 'patch' || bump === 'minor' || bump === 'major') {
  version = bumpVersion(currentVersion, bump)
} else if (SEMVER.test(bump)) {
  version = bump
} else {
  console.error('Usage: npm run release [-- patch|minor|major|<x.y.z>]')
  process.exit(1)
}

const tag = `v${version}`

if (gitOut('status', '--porcelain')) {
  console.error('Working tree is not clean. Commit or stash changes before releasing.')
  process.exit(1)
}
if (gitOut('tag', '--list', tag)) {
  console.error(`Tag ${tag} already exists.`)
  process.exit(1)
}

console.log(`Releasing ${currentVersion} -> ${version}`)
execFileSync(process.execPath, [join(root, 'scripts/set-version.mjs'), version], { cwd: root, stdio: 'inherit' })

git('add', 'package.json', 'package-lock.json', 'src-tauri/Cargo.toml', 'src-tauri/Cargo.lock', 'src-tauri/tauri.conf.json')
git('commit', '-m', `chore: release ${tag}`)
git('tag', tag)
git('push')
git('push', 'origin', tag)

console.log(`\nPushed ${tag}. GitHub Actions will build the universal DMG and create a draft GitHub Release.`)