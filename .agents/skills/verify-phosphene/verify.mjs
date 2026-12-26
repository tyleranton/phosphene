import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const evidence = mkdtempSync(join(tmpdir(), 'phosphene-evidence-'))
const scratch = mkdtempSync(join(tmpdir(), 'phosphene-run-'))
const project = join(scratch, 'project')
const vault = join(scratch, 'vault')
const theme = '.obsidian/themes/Phosphene'
const read = file => readFileSync(file, 'utf8')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
function log(line) {
  console.log(line)
  appendFileSync(join(evidence, 'run.txt'), line+'\n')
}
function cli(command, failure) {
  const run = spawnSync(join(project,'bin/phosphene'), command.split(' '), {cwd:project, encoding:'utf8'})
  if (run.error) throw run.error
  log('$ phosphene '+command+' [exit '+run.status+']\n'+(run.stdout+run.stderr).trim())
  assert.equal(run.status, failure ? 1 : 0)
  if (failure) assert.match(run.stderr+run.stdout, failure)
  return run.stdout.trim()
}

async function inspect(browser, label, url, expected) {
  const page = await browser.newPage({viewport:{width:1120,height:820}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const local = join(project,'dist/index.html')
  assert.equal(url,pathToFileURL(local).href)
  const response = await page.goto(url)
  assert.equal(page.url(),url)
  assert.equal(hash(await response.body()), hash(readFileSync(local)))
  await page.locator('#obsidian .note').waitFor({state:'visible'})
  await page.evaluate(() => document.fonts.ready)
  log(label+' '+url+' sha256 '+hash(readFileSync(local)))
  for (const id of ['website','waybar','ghostty','gtk','session','obsidian']) {
    const button = page.locator('button[data-id="'+id+'"]')
    log("Clicking "+id)
    await button.click({timeout:4000})
    assert.deepEqual(await page.locator('.tabs button[aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id)),[id])
    assert.deepEqual(await page.locator('.sample:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),[id])
    if (id === "gtk") {
      const slider = page.getByRole("slider", {name:"System Sounds"})
      await slider.focus()
      const initial = Number(await slider.inputValue())
      await slider.press("ArrowRight")
      assert.equal(Number(await slider.inputValue()),initial+1)
    }
    log('Clicked '+id+' → '+await page.locator('#caption').innerText())
    await page.screenshot({path:join(evidence,label+'-'+id+'.png')})
  }
  const colors = await page.evaluate(() =>
    ['.strip','#obsidian aside','.strip b','.note','.note small'].map(selector => {
      let node = document.querySelector(selector)
      while (node && getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)') node = node.parentElement
      return getComputedStyle(node).backgroundColor
    }))
  log('Strip / sidebar / tab / note / breadcrumbs: '+colors.join(' | '))
  assert.equal(colors.length,5)
  assert.equal(colors[0], 'rgb(12, 15, 14)')
  assert.equal(colors[0], colors[1])
  assert.notEqual(colors[0],expected)
  assert.deepEqual(colors.slice(2),[expected,expected,expected])
  assert.deepEqual(errors,[])
  await page.close()
  return colors[0]
}

let browser
try {
  log('Evidence: '+evidence)
  for(const path of ['bin','adapters','components','integrations','lib','preview','tokens','package.json']) {
    cpSync(path,join(project,path),{recursive:true,dereference:true})
  }
  mkdirSync(join(vault,'.obsidian'),{recursive:true})
  writeFileSync(join(project,'phosphene.local.json'),JSON.stringify({obsidian:vault}))
  const npm = spawnSync('npm',['install','--prefix',scratch,'--ignore-scripts','--no-audit','--no-fund','--prefer-offline','playwright-core@1.61.1'],{cwd:scratch,encoding:'utf8'})
  assert.equal(npm.status,0,npm.error?.message ?? npm.stderr)
  const { chromium } = createRequire(join(scratch,'package.json'))('playwright-core')
  const executablePath = process.env.CHROMIUM || spawnSync('which',['chromium'],{encoding:'utf8'}).stdout.trim()
  assert(executablePath,'Set CHROMIUM to a Chromium executable')
  browser = await chromium.launch({executablePath})
  const preview = () => cli('preview --no-open').split('\n').at(-1)
  const sidebar = await inspect(browser,'before',preview(),'rgb(8, 10, 9)')
  cli('install obsidian')
  const installed = join(vault,theme,'theme.css')
  const original = read(installed)
  assert.equal(original,read(join(project,'dist/obsidian/theme.css')))
  const input = join(project,'tokens/surfaces/obsidian.tokens.json')
  const data = JSON.parse(read(input))
  data.obsidian.note.$value = '{palette.void}'
  writeFileSync(input,JSON.stringify(data))
  log('Scratch change: obsidian.note → {palette.void}')
  assert.equal(await inspect(browser,'after',preview(),'rgb(5, 6, 6)'),sidebar)
  cli('diff obsidian',/theme\.css/)
  const result=cli('install obsidian')
  const backup=result.match(/Backup (.+)$/)?.[1]
  assert(backup,'Expected an upgrade backup')
  assert.equal(read(join(project,backup,theme,'theme.css')),original)
  const updated=read(installed)
  assert.notEqual(updated,original)
  assert.match(updated,/data-type="markdown"\] \{\s*--background-primary: var\(--ph-void\)/)
  assert.match(updated,/\.mod-root \.workspace-tab-header\.is-active \{\s*background-color: var\(--ph-void\)/)
  for(const file of ['theme.css','manifest.json']) {
    assert.equal(read(join(vault,theme,file)),read(join(project,'dist/obsidian',file)))
  }
  log('Verified backup '+hash(original)+' and installed CSS '+hash(updated))
  cli('diff obsidian')
  const edited=updated+'\n/* local edit */\n'
  writeFileSync(installed,edited)
  cli('install obsidian',/local edits/)
  assert.equal(read(installed),edited)
  log('PASS: local edit preserved')
} catch(error) {
  log(error.stack)
  process.exitCode=1
} finally {
  try { await browser?.close() } finally { rmSync(scratch,{recursive:true,force:true}) }
}
