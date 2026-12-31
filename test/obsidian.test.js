import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load,resolve} from '../lib/tokens.js'
import {obsidianTheme} from '../adapters/obsidian.js'
import {syncTarget} from '../lib/sync.js'

function build(entries=load()) {
  return obsidianTheme(entries,resolve(entries))
}

test('Obsidian roles drive real selectors and preserve editor-relative sizing',()=>{
  const entries=load()
  entries.get('obsidian.note').value='{palette.void}'
  entries.get('obsidian.selection').value='{palette.steel1}'
  entries.get('obsidian.externalLink').value='{palette.gold}'
  entries.get('obsidian.titleSize').value.value=2
  const css=build(entries)['obsidian/theme.css']
  const rules=css.split('}').map(rule=>rule.split('{'))
  const leaves=['[data-type="markdown"]','[data-type="bases"]']
  for(const selector of [...leaves,...leaves.map(s=>s+' > .view-header'),'.mod-root .workspace-tab-header.is-active']) {
    const rule=rules.find(([selectors])=>selectors.split(',').some(s=>s.trim().endsWith(selector)))
    assert(rule?.[1].includes('var(--ph-void)'),selector)
  }
  assert.match(css,/--bases-table-row-background-hover: var\(--ph-rule\);/)
  assert.match(css,/--link-external-color: var\(--ph-gold\)/)
  assert.match(css,/--inline-title-size: 2em;/)
  assert(!css.includes('{{'))
})

test('selected prompt and link suggestions share the active file treatment',()=>{
  const css=build()['obsidian/theme.css']
  const selected=css.match(/:is\(\.prompt, \.suggestion-container\) \.suggestion-item\.is-selected[^{}]*\{([^}]*)\}/)?.[1]
  assert.match(selected,/color: var\(--nav-item-color-active\);/)
  assert.match(selected,/background-color: var\(--nav-item-background-active\);/)
  assert.match(selected,/box-shadow: var\(--ph-selection-marker\);/)
  assert.match(css,/\.nav-file-title\.is-active \{[^}]*box-shadow: var\(--ph-selection-marker\);/)
})

test('callouts supply complete CSS colors for native titles, tints and borders',()=>{
  const css=build()['obsidian/theme.css']
  for(const type of ['default','info','todo','important','summary','example','tip','success','warning','question','error','fail','bug']) {
    const value=css.split('--callout-'+type+': ')[1]?.split(';')[0]
    assert.match(value,/^(var\(--ph-[\w-]+\)|#[0-9a-f]{6})$/,type)
  }
  assert.match(css,/--callout-question: var\(--ph-amber\);/)
  assert.match(css,/border-left: 2px solid var\(--callout-color\);/)
})

function fixture(t) {
  const vault=mkdtempSync(join(tmpdir(),'phosphene-obsidian-'))
  t.after(()=>rmSync(vault,{recursive:true,force:true}))
  mkdirSync(join(vault,'.obsidian'))
  const dir=join(vault,'.obsidian/themes/Phosphene')
  const sync=(files,install=false)=>syncTarget(files,"obsidian",vault,install,join(vault,'state'))
  return {sync,theme:join(dir,'theme.css'),manifest:join(dir,'manifest.json')}
}

test('install, no-op adoption, backup, and update use the two theme files only',t=>{
  const {sync,theme,manifest}=fixture(t)
  const files=build()
  assert.equal(sync(files).differences.length,2)
  assert.equal(sync(files,true).differences.length,2)
  const inode=statSync(theme).ino
  assert.deepEqual(sync(files,true).differences,[])
  assert.equal(statSync(theme).ino,inode)
  const next={...files,'obsidian/theme.css':files['obsidian/theme.css']+'\n'}
  const {backup}=sync(next,true)
  assert.equal(readFileSync(join(backup,".obsidian/themes/Phosphene/theme.css"),'utf8'),files['obsidian/theme.css'])
  assert.equal(readFileSync(manifest,'utf8'),files['obsidian/manifest.json'])
  assert.equal(readFileSync(theme,'utf8'),next['obsidian/theme.css'])
  assert.deepEqual(sync(next).differences,[])
})

test('a divergent manifest prevents even the first file from being updated',t=>{
  const {sync,theme,manifest}=fixture(t)
  const files=build()
  sync(files,true)
  writeFileSync(manifest,'local edit')
  const next={...files,'obsidian/theme.css':'replacement'}
  assert.throws(()=>sync(next,true),/local edits/)
  assert.equal(readFileSync(theme,'utf8'),files['obsidian/theme.css'])
  assert.equal(readFileSync(manifest,'utf8'),'local edit')
})
