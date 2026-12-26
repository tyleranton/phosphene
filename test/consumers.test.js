import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {syncTarget} from '../lib/sync.js'
import {compile} from '../lib/build.js'
import {load,resolve} from '../lib/tokens.js'
import {waybarTheme} from '../adapters/gtk.js'

for (const [app,marker,output,artifact] of [
  ['website','index.html','assets/style.css','website.css'],
  ['waybar','config','theme.css','waybar/theme.css']
]) {
  test(app+' sync only owns the generated pair',t=>{
    const root=mkdtempSync(join(tmpdir(),'phosphene-'))
    t.after(()=>rmSync(root,{recursive:true,force:true}))
    const markerPath=join(root,marker)
    mkdirSync(dirname(markerPath),{recursive:true})
    writeFileSync(markerPath,'untouched')
    const {files}=compile()
    const sync=write=>syncTarget(files,app,{root,css:output,json:"colors.json"},write,join(root,'.state'))
    assert.equal(sync(false).differences.length,2)
    sync(true)
    assert.equal(readFileSync(join(root,output),'utf8'),files[artifact])
    assert.deepEqual(sync(false).differences,[])
    writeFileSync(join(root,output),'local change')
    assert.throws(()=>sync(true),/local edits/)
    assert.equal(readFileSync(markerPath,'utf8'),'untouched')
  })
}

test('consumer destinations stay under the configured root',()=>{
  const {files}=compile()
  for(const css of ['/outside.css','../outside.css','a/../../b.css','.git/hooks/x.css','wrong.json']) {
    assert.throws(()=>syncTarget(files,'website',{root:tmpdir(),css,json:'colors.json'},false),/relative/)
  }
})

test('website HTML, cards and browser styles receive the same colors',()=>{
  const {files}=compile()
  const web=JSON.parse(files['website.json'])
  for(const key of ['background','gold','link','heading','body','metadata','marker']) {
    assert(files['website.css'].includes('--ph-website-'+key+': '+web[key]+';'))
  }
})

test('changing a Waybar role leaves unrelated GTK uses of the same swatch intact',()=>{
  const entries=load()
  entries.get('waybar.connectedBluetooth').value='{palette.cyan}'
  const template=readFileSync('integrations/waybar/style.css.tmpl','utf8')
  const theme=waybarTheme(entries,resolve(entries),template)
  assert.match(theme,/#bluetooth.connected \{\s*color: @cyan;/)
  assert.match(theme,/#disk.low \{\s*color: @phosphor;/)
})

test('Ghostty installs only the theme, backs up updates and protects local edits',t=>{
  const root=mkdtempSync(join(tmpdir(),'phosphene-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const config=join(root,'config')
  writeFileSync(config,'background-opacity = 0.8\n')
  const {files}=compile()
  const name='themes/Phosphene', path=join(root,name)
  const sync=write=>syncTarget(files,'ghostty',root,write,join(root,'.state'))
  assert.deepEqual(sync(false).differences,[name])
  sync(true)
  const theme=readFileSync(path,'utf8')
  assert.equal(theme,files['ghostty/Phosphene'])
  assert.match(theme,/^minimum-contrast = 4\.5$/m)
  assert.doesNotMatch(theme,/opacity|keybind/)
  assert.deepEqual(sync(true).differences,[])
  files['ghostty/Phosphene']+='# update\n'
  const {backup}=sync(true)
  assert.equal(readFileSync(join(backup,name),'utf8'),theme)
  assert.deepEqual(sync(false).differences,[])
  writeFileSync(path,'custom')
  assert.throws(()=>sync(true),/local edits/)
  assert.equal(readFileSync(path,'utf8'),'custom')
  assert.equal(readFileSync(config,'utf8'),'background-opacity = 0.8\n')
})

test('GTK sync manages the three outputs together and preserves local changes',t=>{
  const root=mkdtempSync(join(tmpdir(),'phosphene-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const {files}=compile()
  const sync=(write,directory='config/gtk')=>syncTarget(files,'gtk',{root,directory},write,join(root,'.state'))
  for(const dir of ['','../other','/etc','.git']) assert.throws(()=>sync(true,dir),/relative GTK/)
  const names=['base16.json','gtk3.css','gtk4.css']
  assert.deepEqual(sync(false).differences,names.map(name=>'config/gtk/'+name))
  sync(true)
  const path=name=>join(root,'config/gtk',name)
  for(const name of names) assert.equal(readFileSync(path(name),'utf8'),files['gtk/'+name])
  assert.deepEqual(sync(false).differences,[])
  const original=files['gtk/gtk3.css']
  files['gtk/gtk3.css']+='/* changed */\n'
  writeFileSync(path('gtk4.css'),'local')
  assert.throws(()=>sync(true),/local edits/)
  assert.equal(readFileSync(path('gtk3.css'),'utf8'),original)
  assert.equal(readFileSync(path('gtk4.css'),'utf8'),'local')
  writeFileSync(path('gtk4.css'),files['gtk/gtk4.css'])
  const {backup}=sync(true)
  assert.equal(readFileSync(join(backup,'config/gtk/gtk3.css'),'utf8'),original)
  assert.deepEqual(sync(false).differences,[])
})

test('session sync copies both themes and protects local edits',t=>{
  const root=mkdtempSync(join(tmpdir(),'phosphene-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const {files}=compile()
  const sync=write=>syncTarget(files,'session',{root,directory:'screens'},write,join(root,'.state'))
  const names=['gtklock.css','sddm/Main.qml','sddm/metadata.desktop','sddm/theme.conf']
  assert.deepEqual(sync(false).differences,names.map(n=>'screens/'+n))
  sync(true)
  for(const name of names) {
    assert.equal(readFileSync(join(root,'screens',name),'utf8'),files['session/'+name])
  }
  assert.deepEqual(sync(false).differences,[])
  const theme=join(root,'screens/sddm/Main.qml')
  writeFileSync(theme,'local edit')
  assert.throws(()=>sync(true),/local edits/)
  assert.equal(readFileSync(theme,'utf8'),'local edit')
})
