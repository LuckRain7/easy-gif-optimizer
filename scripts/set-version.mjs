import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const version = process.argv[2]
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error('Usage: node scripts/set-version.mjs <version>   (e.g. 1.1.0)')
  process.exit(1)
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => readFileSync(join(root, file), 'utf8')
const write = (file, content) => writeFileSync(join(root, file), content)

function replaceRequired(content, pattern, replacement, file) {
  if (!pattern.test(content)) {
    throw new Error(`Could not find version field in ${file}`)
  }
  return content.replace(pattern, replacement)
}

// package.json
const pkg = JSON.parse(read('package.json'))
pkg.version = version
write('package.json', JSON.stringify(pkg, null, 2) + '\n')

// package-lock.json
const lock = JSON.parse(read('package-lock.json'))
lock.version = version
if (lock.packages && lock.packages['']) lock.packages[''].version = version
write('package-lock.json', JSON.stringify(lock, null, 2) + '\n')

// src-tauri/tauri.conf.json
const conf = JSON.parse(read('src-tauri/tauri.conf.json'))
conf.version = version
write('src-tauri/tauri.conf.json', JSON.stringify(conf, null, 2) + '\n')

// src-tauri/Cargo.toml ([package] section only)
let cargo = read('src-tauri/Cargo.toml')
cargo = replaceRequired(cargo, /^(\[package\][\s\S]*?^version\s*=\s*")[^"]+(")/m, `$1${version}$2`, 'src-tauri/Cargo.toml')
write('src-tauri/Cargo.toml', cargo)

// src-tauri/Cargo.lock (ez-gif entry only)
let cargoLock = read('src-tauri/Cargo.lock')
cargoLock = replaceRequired(cargoLock, /(name = "ez-gif"\nversion = ")[^"]+(")/, `$1${version}$2`, 'src-tauri/Cargo.lock')
write('src-tauri/Cargo.lock', cargoLock)

console.log(`Version set to ${version}`)
