import {existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync} from 'node:fs'
import {join, dirname, isAbsolute} from 'node:path'
import {createHash, randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'

const digest = text => createHash('sha256').update(text).digest('hex')

function replace(file, text) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, text, {flag:'wx'})
  renameSync(tmp, file)
}


// Only consumer configuration supplies output locations. Public builds never read it.
function destination(target, config) {
  if (target === 'gtk' || target === 'session') {
    const {root,directory} = config ?? {}
    assert(typeof directory === 'string' &&
      directory.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)),
      'Set a relative '+target.toUpperCase()+' directory in phosphene.local.json')
    const mapping = {}
    const outputs = target==='gtk' ? ['base16.json','gtk3.css','gtk4.css']
      : ['gtklock.css','sddm/Main.qml','sddm/metadata.desktop','sddm/theme.conf']
    for (const file of outputs) {
      mapping[join(directory,file)] = target+'/'+file
    }
    return {root,mapping}
  }
  if (target === 'ghostty') {
    return {root:config, mapping:{'themes/Phosphene':'ghostty/Phosphene'}}
  }
  if (target === 'obsidian') {
    return {root:config, marker:'.obsidian', mapping:{
      '.obsidian/themes/Phosphene/theme.css':'obsidian/theme.css',
      '.obsidian/themes/Phosphene/manifest.json':'obsidian/manifest.json'
    }}
  }
  assert(['website','waybar'].includes(target), 'Unknown target')
  const {root,css,json} = config ?? {}
  for (const [path,ext] of [[css,'.css'],[json,'.json']]) {
    assert(typeof path === 'string' && path.endsWith(ext) &&
      path.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)),
      'Set a relative '+ext+' destination for '+target+' in phosphene.local.json')
  }
  const web = target === 'website'
  return {root, mapping:{
    [css]: web ? 'website.css' : 'waybar/theme.css',
    [json]: web ? 'website.json' : 'waybar/colors.json'
  }}
}

export function syncTarget(files, target, config, install, stateDir=join('.local',target)) {
  const {root,marker,mapping}=destination(target,config)
  assert(typeof root === 'string' && isAbsolute(root), 'Set an absolute '+target+' root in phosphene.local.json')
  assert(lstatSync(root).isDirectory(), 'Expected a consumer directory')
  if(marker) assert(existsSync(join(root,marker)), 'Expected '+marker+' in '+root)
  for(const name of Object.keys(mapping)) {
    let dir=root
    for(const part of dirname(name).split('/')) {
      dir=join(dir,part)
      const info=lstatSync(dir,{throwIfNoEntry:false})
      if(info) assert(info.isDirectory(), 'Expected a directory: '+dir)
    }
  }
  const state = join(stateDir,digest(root)+'.json')
  const previous = existsSync(state) ? JSON.parse(readFileSync(state,'utf8')) : {}
  const changes = []
  const hashes = {}
  for (const [name,artifact] of Object.entries(mapping)) {
    const path = join(root,name)
    const next = files[artifact]
    assert.equal(typeof next,"string","Missing artifact "+artifact)
    hashes[name] = digest(next)
    let current = null
    const info = lstatSync(path,{throwIfNoEntry:false})
    if (info) {
      assert(info.isFile(), 'Expected a regular file: '+name)
      current = readFileSync(path,'utf8')
    }
    if (current !== next) {
      const local = current !== null && previous[name] !== digest(current)
      changes.push({name,path,current,next,local})
    }
  }
  const differences = changes.map(c=>c.name+(c.local?' (local edits)':''))
  if (!install) return {differences}
  assert(!changes.some(c=>c.local), 'Preserve local edits before installing: '+differences.join(', '))
  mkdirSync(stateDir,{recursive:true})
  for (const {path} of changes) mkdirSync(dirname(path),{recursive:true})
  let backup
  if (changes.some(c=>c.current !== null)) {
    backup = mkdtempSync(join(stateDir,'backup-'))
    for (const name of Object.keys(mapping)) {
      const file = join(root,name)
      if (existsSync(file)) {
        mkdirSync(dirname(join(backup,name)),{recursive:true})
        writeFileSync(join(backup,name),readFileSync(file))
      }
    }
  }
  try {
    for (const {path,current,next} of changes) {
      const now = existsSync(path) ? readFileSync(path,'utf8') : null
      assert.equal(now,current,'Destination changed during sync')
      replace(path,next)
      assert.equal(readFileSync(path,'utf8'),next,'Install verification failed')
    }
  } catch (error) {
    if (backup) error.message += " • Previous files saved in " + backup
    throw error
  }
  // Record ownership even when all existing copies are identical.
  replace(state,JSON.stringify(hashes,null,2)+'\n')
  return {differences,backup}
}
