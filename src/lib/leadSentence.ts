const MAX_LEAD = 190

// Splits a description into its opening sentence, to be shown large, and the paragraphs that follow.
// An opening too long to read large stays with the rest.
export const leadSentence = (text: string | null | undefined): { lead: string | null; rest: string[] } => {
  const paragraphs = (text ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
  if (!paragraphs.length) return { lead: null, rest: [] }
  const [first, ...others] = paragraphs
  // A full stop only ends the sentence when a new one starts after it, so "5.5 m" and "approx. 3" stay whole.
  const [, lead, tail] = /^([\s\S]+?[.!?])\s+(?=[A-Z"“'])([\s\S]+)$/.exec(first) ?? [null, first, '']
  if (lead.length > MAX_LEAD) return { lead: null, rest: paragraphs }
  return { lead, rest: [...(tail ? [tail] : []), ...others] }
}
