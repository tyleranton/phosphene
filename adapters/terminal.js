export function ghostty(v) {
  const keys=['background','foreground','selection-background','selection-foreground','cursor-color','cursor-text']
  const lines=['# Phosphene draft. ANSI roles need visual review.']
  for(const key of keys) lines.push(key+' = '+v['ghostty.'+key])
  for(let i=0;i<16;i++) lines.push('palette = '+i+'='+v['ghostty.ansi'+i])
  return lines.join('\n')+'\n'
}
