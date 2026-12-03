/**
 * Text as one `[data-word]` span per word, for word-by-word reveals.
 * Spaces stay inside the spans, so the text wraps and reads as normal.
 */
export function SplitWords({ text }: { readonly text: string }) {
  const words = text.split(/\s+/)
  return (
    <>
      {words.map((word, index) => (
        <span key={index} data-word>
          {word}
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  )
}
