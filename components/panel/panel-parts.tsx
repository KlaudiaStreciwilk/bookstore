import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen } from 'lucide-react'
import { BookCover } from '@/components/catalog/book-cover'
import type { Book } from '@/lib/dane/types'

export function PanelHeading({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <header className="panel-heading">
      <p className="eyebrow panel-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {lead && <p className="panel-lead">{lead}</p>}
    </header>
  )
}

export function PanelEmpty({ title, text, href = '/#katalog', cta = 'Przeglądaj katalog' }: { title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className="empty-state panel-empty">
      <div className="empty-icon"><BookOpen aria-hidden="true" /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      <Link className="primary-cta compact-cta" href={href}>{cta} <ArrowRight aria-hidden="true" /></Link>
    </div>
  )
}

// One book in a panel list: cover and title on the left, its controls on the right.
export function PanelBookRow({ book, meta, children }: { book: Book; meta?: ReactNode; children?: ReactNode }) {
  const href = `/ksiazka/${book.slug}`
  return (
    <article className="panel-book">
      <Link className="panel-book-cover" href={href} scroll={false} tabIndex={-1} aria-hidden="true"><BookCover book={book} /></Link>
      <div className="panel-book-text">
        <h3><Link href={href} scroll={false}>{book.title}</Link></h3>
        <p>{book.author} · {book.genre}</p>
        {meta}
      </div>
      {children && <div className="panel-book-controls">{children}</div>}
    </article>
  )
}
