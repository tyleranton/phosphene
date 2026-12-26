import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load,resolve} from '../lib/tokens.js'
import {check,contrast} from '../lib/checks.js'
import {compile,publish} from '../lib/build.js'

test('accepted surfaces and aliases',()=>{
  const entries=load(),v=resolve(entries)
  assert.equal(v['website.background'],'#050606')
  assert.equal(v['obsidian.note'],'#080a09')
  assert.equal(v['obsidian.sidebar'],'#0c0f0e')
  assert.equal(v['waybar.network'],'#9eb7bc')
  assert.equal(v['waybar.tasks'],'#acbfac')
  entries.get('obsidian.note').value='{palette.void}'
  const changed=resolve(entries)
  assert.equal(changed['obsidian.activeTab'],'#050606')
  assert.equal(changed['obsidian.breadcrumbs'],'#050606')
  check(entries,changed)
})
test('equal hex values cannot replace the approved relationship',()=>{
  const e=load()
  e.get('obsidian.activeTab').value='{palette.black}'
  assert.throws(()=>check(e,resolve(e)),/must follow/)
})
for (const [ref,message] of [['missing',/Missing token/],['obsidian.activeTab',/Cycle/],['radius.flat',/Type mismatch/]]) {
  test('reject '+ref,()=>{
    const e=load()
    e.get('obsidian.note').value='{'+ref+'}'
    assert.throws(()=>resolve(e),message)
  })
}
test('invalid colors and mismatched fallbacks fail',()=>{
  const e=load()
  e.get('palette.void').value.components[0]=2
  assert.throws(()=>resolve(e),/palette.void/)
  e.get('palette.void').value.components[0]=1
  assert.throws(()=>resolve(e),/Stale fallback/)
})
test('contrast covers overlays and rejects faint text',()=>{
  assert.equal(contrast('#000000','#ffffff'),21)
  const e=load()
  e.get('waybar.opacity').value=.25
  assert.throws(()=>check(e,resolve(e)),/below/)
  e.get('waybar.opacity').value=.98
  e.get('obsidian.navigation').value='{palette.steel2}'
  assert.throws(()=>check(e,resolve(e)),/below/)
})
test('adapters are deterministic and contain expected roles',()=>{
  const {files}=compile()
  assert.deepEqual(files,compile().files)
  assert.match(files['waybar.css'],/alpha\(@ph_critical_tint, 0.18\)/)
  assert.match(files['obsidian.css'],/--ph-obsidian-active-tab: #080a09/)
  assert.match(files['website.css'],/--ph-website-background: #050606/)
  assert.equal(files['ghostty/Phosphene'].match(/^palette =/gm).length,16)
})
test('check detects stale output without writing over it',t=>{
  const dir=mkdtempSync(join(tmpdir(),'phosphene-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const {files}=compile()
  publish(files,true,dir)
  publish(files,false,dir)
  writeFileSync(join(dir,'website.css'),'changed')
  assert.throws(()=>publish(files,false,dir),/Stale/)
})

test('GTK separates toolkit syntax and checks selected labels',()=>{
  const {files}=compile()
  const base=JSON.parse(files['gtk/base16.json'])
  assert.equal(Object.keys(base).length,16)
  for(const hex of Object.values(base)) assert.match(hex,/^[0-9a-f]{6}$/)
  assert.equal(base.base0D,'6f9b72')
  assert.doesNotMatch(files['gtk/gtk3.css'],/:root|--accent/)
  assert.match(files['gtk/gtk3.css'],/@define-color theme_selected_fg_color #9fdca5;/)
  assert.match(files['gtk/gtk4.css'],/--accent-bg-color:#6f9b72;/)
  const entries=load()
  entries.get('gtk.selection').value='{palette.phosphorDim}'
  assert.throws(()=>check(entries,resolve(entries)),/gtk.selectedText/)
})

test('session controls use their own focus roles and native password handling',()=>{
  const {files}=compile()
  const {['session.focus']:focus}=resolve(load())
  assert.ok(files['session/sddm/theme.conf'].includes('focus='+focus+'\n'))
  assert.ok(files['session/gtklock.css'].includes('#input-field:focus { border-color: '+focus+'; }'))
  assert.doesNotMatch(files['session/gtklock.css'],/\{\{/)
  const qml=files['session/sddm/Main.qml']
  assert.match(qml,/focusColor: config.active/)
  assert.match(qml,/PasswordBox\s*\{/)
  assert.match(qml,/sddm\.login\(username.text, password.text, session.index\)/)
  assert.match(qml,/onLoginFailed\(\)[^}]*password\.text = ""/)
})
