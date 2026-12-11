// The small Markdown the entries use: paragraphs, **bold**, *italic*, and "- " lists. Text is never parsed as HTML.
import { Fragment, type ReactNode } from 'react'

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(m[1] ? <strong key={k++}>{m[1]}</strong> : <em key={k++}>{m[2]}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/).map(block => block.trim()).filter(Boolean)
  return <div className="prose">{blocks.map((block, i) => {
    if (/^#{1,6}\s/.test(block)) return <h3 key={i}>{inline(block.replace(/^#+\s*/, ''))}</h3>
    const lines = block.split('\n')
    if (lines.every(line => /^[-*]\s/.test(line))) return <ul key={i}>{lines.map((line, j) => <li key={j}>{inline(line.slice(2))}</li>)}</ul>
    return <p key={i}>{lines.map((line, j) => <Fragment key={j}>{j > 0 && <br />}{inline(line)}</Fragment>)}</p>
  })}</div>
}
