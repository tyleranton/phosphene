export function ghostty(v) {
  const keys=['background','foreground','selection-background','selection-foreground','cursor-color','cursor-text','minimum-contrast']
  const lines=['# Phosphene · generated from tokens/surfaces/terminal.tokens.json']
  for(const key of keys) lines.push(key+' = '+v['ghostty.'+key])
  for(let i=0;i<16;i++) lines.push('palette = '+i+'='+v['ghostty.ansi'+i])
  return lines.join('\n')+'\n'
}
