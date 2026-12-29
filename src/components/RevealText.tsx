const DURATION = 1200

/** Fades text in letter by letter, left to right. */
export function RevealText({ text }: { text: string }) {
  const chars = Array.from(text.normalize('NFC'))
  const step = DURATION / Math.max(chars.length, 1)
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden className="reveal">
        {chars.map((char, i) => (
          <span key={i} style={{ animationDelay: `${Math.round(i * step)}ms` }}>
            {char}
          </span>
        ))}
      </span>
    </>
  )
}
