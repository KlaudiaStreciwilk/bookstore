import { CatalogProvider } from '@/components/katalog/catalog-provider'
import { CatalogSection } from '@/components/katalog/catalog-section'
import { HeroSection } from '@/components/strona_glowna/hero-section'
import { MonthlyPicksSection } from '@/components/strona_glowna/monthly-picks-section'
import { SiteFooter } from '@/components/uklad/site-footer'
import { SiteHeader } from '@/components/uklad/site-header'
import { WeeklyBookSection } from '@/components/strona_glowna/weekly-book-section'
import { getCurrentUser } from '@/lib/logowanie/session'
import { getBooks, getFeaturedBook, getGenres, getMonthlyPicks, getWeeklyBook } from '@/lib/dane'

export default async function Page() {
  const [books, genres, featuredBook, weeklyBook, monthlyPicks, user] = await Promise.all([getBooks(), getGenres(), getFeaturedBook(), getWeeklyBook(), getMonthlyPicks(), getCurrentUser()])

  return (
    <main id="top" className="folio-page">
      <CatalogProvider books={books}>
        <SiteHeader user={user} />
        <HeroSection featuredBook={featuredBook} />
        <MonthlyPicksSection picks={monthlyPicks} />
        <WeeklyBookSection chapters={weeklyBook?.chapters ?? []} />
        <CatalogSection genres={genres} />
        <SiteFooter />
      </CatalogProvider>
    </main>
  )
}
