import Link from 'next/link'

type Props = { heading?: string | null; intro?: string | null; action?: { label: string; href: string } }

// Big capitals, a quiet line under them and one button on the right.
export function SectionHead({ heading, intro, action }: Props) {
  if (!heading && !intro) return null
  return (
    <div className="reveal flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        {heading && <h2 className="section-title">{heading}</h2>}
        {intro && <p className="mt-2 max-w-sm whitespace-pre-line text-lg font-medium leading-snug text-fg/80">{intro}</p>}
      </div>
      {action && (
        <Link href={action.href} className="btn">
          {action.label}
        </Link>
      )}
    </div>
  )
}
