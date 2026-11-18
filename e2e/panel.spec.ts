import { createClient } from '@supabase/supabase-js'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { recommendBooks } from '../lib/panel/recommendations'
import type { Book } from '../lib/dane/types'

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((line) => line.includes('=')).map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).replace(/^"|"$/g, '')]))
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const BOOK = { slug: 'diuna', id: 'diuna', title: 'Diuna' }
const PASSWORD = 'tajne-haslo-123'
const stamp = Date.now()
const alice = { name: 'Alicja Testowa', email: `alicja-${stamp}@example.com` }
const bob = { name: 'Bartek Testowy', email: `bartek-${stamp}@example.com` }

async function signUp(page: Page, user: { name: string; email: string }) {
  await page.goto('/rejestracja')
  await page.getByLabel('Nazwa wyświetlana').fill(user.name)
  await page.getByLabel('E-mail').fill(user.email)
  await page.getByLabel('Hasło', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Powtórz hasło').fill(PASSWORD)
  await page.getByLabel(/Akceptuję regulamin/).check()
  await page.getByRole('button', { name: 'Załóż konto' }).click()
  await expect(page).toHaveURL(/\/panel$/)
}

async function newUserPage(browser: Browser, user: { name: string; email: string }) {
  const context = await browser.newContext({ baseURL: 'http://localhost:3100', reducedMotion: 'reduce' })
  const page = await context.newPage()
  await signUp(page, user)
  return page
}

// As a real attacker would: straight to the database API with the user's own session.
async function apiClientFor(email: string) {
  const client = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } })
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD })
  expect(error).toBeNull()
  return client
}

test.describe.configure({ mode: 'serial' })

test('a guest is sent to the login page and returns to the panel afterwards', async ({ page }) => {
  for (const path of ['/panel', '/panel/polki', '/panel/oceny', '/panel/recenzje', '/panel/ulubione', '/panel/ustawienia']) {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/logowanie\\?next=${encodeURIComponent(path)}`))
  }
})

test('an external "next" address cannot redirect away after login', async ({ browser }) => {
  const page = await newUserPage(browser, { name: 'Ktoś Inny', email: `next-${stamp}@example.com` })
  await page.context().clearCookies()
  await page.goto('/logowanie?next=//evil.example.com')
  await page.getByLabel('E-mail').fill(`next-${stamp}@example.com`)
  await page.getByLabel('Hasło', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(page).toHaveURL(/localhost:3100\/panel$/)
  await page.context().close()
})

test('wrong password shows a message; right password opens the panel with a greeting', async ({ browser }) => {
  const page = await newUserPage(browser, alice)
  await expect(page.getByRole('heading', { name: `Witaj, ${alice.name}!` })).toBeVisible()
  await expect(page.getByText(/Dzień dobry|Dobry wieczór/)).toBeVisible()
  await page.getByRole('navigation', { name: 'Panel użytkownika' }).getByRole('button', { name: 'Wyloguj' }).click()
  await expect(page).toHaveURL(/localhost:3100\/$/)

  await page.goto('/logowanie')
  await page.getByLabel('E-mail').fill(alice.email)
  await page.getByLabel('Hasło', { exact: true }).fill('zle-haslo-000')
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(page.getByText('Nieprawidłowy e-mail lub hasło')).toBeVisible()
  await page.getByLabel('Hasło', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
  await expect(page).toHaveURL(/\/panel$/)
  await page.context().close()
})

test('rating: add, change, average on the book page, list in the panel', async ({ browser }) => {
  const page = await newUserPage(browser, { name: 'Celina Oceny', email: `celina-${stamp}@example.com` })
  const votes = async () => Number((await page.locator('.book-score').innerText()).match(/(\d+) głos/)?.[1] ?? 0)
  await page.goto(`/ksiazka/${BOOK.slug}`)
  const before = await votes()
  await page.locator('.star-option', { hasText: '5 gwiazdek' }).click()
  await expect(page.getByText('Zapisano ocenę: 5★')).toBeVisible()
  await expect.poll(votes).toBe(before + 1)

  await page.goto('/panel/oceny')
  await expect(page.getByRole('heading', { name: BOOK.title })).toBeVisible()
  await page.locator('.star-option', { hasText: '3 gwiazdki' }).click()
  await expect(page.getByText('Zapisano ocenę: 3★')).toBeVisible()

  // Still one vote: the rating was changed, not added again.
  await page.goto(`/ksiazka/${BOOK.slug}`)
  await expect.poll(votes).toBe(before + 1)
  await page.context().close()
})

test('review: validation, escaped markup, public, editable, removable', async ({ browser }) => {
  const page = await newUserPage(browser, { name: `Dorota ${stamp}`, email: `dorota-${stamp}@example.com` })
  await page.goto(`/ksiazka/${BOOK.slug}`)

  await page.getByLabel('Treść recenzji').fill('Za krótka')
  await page.getByRole('button', { name: 'Opublikuj recenzję' }).click()
  await expect(page.getByText('Recenzja musi mieć co najmniej 20 znaków')).toBeVisible()

  let scriptRan = false
  page.on('dialog', async (dialog) => { scriptRan = true; await dialog.dismiss() })
  const attack = '<script>alert(1)</script><img src=x onerror=alert(2)> świetna książka'
  await page.getByLabel('Tytuł (opcjonalnie)').fill('<b>Tytuł</b>')
  await page.getByLabel('Treść recenzji').fill(attack)
  await page.getByRole('button', { name: 'Opublikuj recenzję' }).click()
  await expect(page.locator('.review-body').first()).toHaveText(attack)
  await expect(page.locator('.review-title').first()).toHaveText('<b>Tytuł</b>')
  expect(await page.locator('.review-card img[src="x"]').count()).toBe(0)
  expect(scriptRan).toBe(false)

  // A guest sees it, with the author's name.
  const guest = await page.context().browser()!.newPage({ baseURL: 'http://localhost:3100' })
  await guest.goto(`/ksiazka/${BOOK.slug}`)
  const guestCard = guest.locator('.review-card', { hasText: `Dorota ${stamp}` })
  await expect(guestCard).toBeVisible()
  await expect(guestCard.getByRole('button', { name: 'Edytuj' })).toHaveCount(0)
  await guest.close()

  await page.goto('/panel/recenzje')
  await page.getByRole('button', { name: 'Edytuj' }).click()
  await page.getByLabel('Treść recenzji').fill('Zmieniona recenzja, teraz dużo spokojniejsza.')
  await page.getByRole('button', { name: 'Zapisz zmiany' }).click()
  await expect(page.locator('.review-body')).toHaveText('Zmieniona recenzja, teraz dużo spokojniejsza.')

  await page.getByRole('button', { name: 'Usuń' }).click()
  await page.getByRole('button', { name: 'Tak, usuń recenzję' }).click()
  await expect(page.getByText('Nie masz jeszcze żadnych recenzji')).toBeVisible()
  await page.context().close()
})

test('shelves and favorites: change, remove, stats and activity follow', async ({ browser }) => {
  const page = await newUserPage(browser, { name: 'Ewa Półki', email: `ewa-${stamp}@example.com` })

  await page.getByRole('searchbox').fill('diuna')
  await page.getByLabel(`Półka: ${BOOK.title}`).selectOption({ label: 'Czytam teraz' })
  await expect(page.getByText('Dodano do półki „Czytam teraz”')).toBeVisible()
  await page.getByRole('button', { name: `Dodaj ${BOOK.title} do ulubionych` }).click()
  await expect(page.getByText('Dodano do ulubionych')).toBeVisible()

  await page.goto('/panel/polki?polka=czytam')
  await expect(page.getByRole('heading', { name: BOOK.title })).toBeVisible()
  await page.getByLabel(`Półka: ${BOOK.title}`).selectOption({ label: 'Przeczytane' })
  await expect(page.getByText('Dodano do półki „Przeczytane”')).toBeVisible()
  await expect(page.getByText('Półka „Czytam teraz” jest pusta')).toBeVisible()

  await page.goto('/panel')
  await expect(page.locator('.stat-tile', { hasText: 'Przeczytane' }).locator('strong')).toHaveText('1')
  await expect(page.locator('.stat-tile', { hasText: 'Ulubione' }).locator('strong')).toHaveText('1')
  await expect(page.locator('.activity-list')).toContainText('Dodano „Diuna” do półki „Przeczytane”')

  await page.getByLabel('Liczba książek').fill('4')
  await page.getByRole('button', { name: 'Zapisz cel' }).click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25')

  // Taking it off the shelf keeps it among favorites, which is an independent state.
  await page.goto('/panel/polki?polka=przeczytane')
  await page.getByRole('button', { name: `Zdejmij ${BOOK.title} z półki` }).click()
  await expect(page.getByText('Półka „Przeczytane” jest pusta')).toBeVisible()
  await page.goto('/panel/ulubione')
  await expect(page.getByRole('heading', { name: BOOK.title })).toBeVisible()
  await page.context().close()
})

test("another user can neither see controls for nor change someone else's data", async ({ browser }) => {
  const alicePage = await newUserPage(browser, { name: `Alicja ${stamp}`, email: alice.email.replace('alicja', 'autorka') })
  const aliceEmail = alice.email.replace('alicja', 'autorka')
  const original = 'Oryginalna recenzja napisana przez autorkę.'
  await alicePage.goto(`/ksiazka/${BOOK.slug}`)
  await alicePage.getByLabel('Treść recenzji').fill(original)
  await alicePage.getByRole('button', { name: 'Opublikuj recenzję' }).click()
  await expect(alicePage.locator('.review-body').first()).toHaveText(original)
  await alicePage.locator('.star-option', { hasText: '4 gwiazdki' }).click()
  await expect(alicePage.getByText('Zapisano ocenę: 4★')).toBeVisible()

  const bobPage = await newUserPage(browser, bob)
  await bobPage.goto(`/ksiazka/${BOOK.slug}`)
  const aliceCard = bobPage.locator('.review-card', { hasText: `Alicja ${stamp}` })
  await expect(aliceCard).toBeVisible()
  await expect(aliceCard.getByRole('button')).toHaveCount(0)

  const aliceApi = await apiClientFor(aliceEmail)
  const bobApi = await apiClientFor(bob.email)
  const { data: { user: aliceUser } } = await aliceApi.auth.getUser()
  const { data: reviews } = await aliceApi.from('reviews').select('id').eq('user_id', aliceUser!.id)
  const reviewId = reviews![0].id

  const edited = await bobApi.from('reviews').update({ body: 'Przejęta przez kogoś innego, a nie autorkę.' }).eq('id', reviewId).select()
  expect(edited.data).toEqual([])
  const removed = await bobApi.from('reviews').delete().eq('id', reviewId).select()
  expect(removed.data).toEqual([])
  const forged = await bobApi.from('reviews').insert({ user_id: aliceUser!.id, book_id: 'fourth-wing', body: 'Podszywam się pod inną osobę w tej recenzji.' })
  expect(forged.error).not.toBeNull()
  const changedRating = await bobApi.from('ratings').update({ value: 1 }).eq('user_id', aliceUser!.id).select()
  expect(changedRating.data).toEqual([])
  const changedProfile = await bobApi.from('profiles').update({ display_name: 'Hacker' }).eq('id', aliceUser!.id).select()
  expect(changedProfile.data).toEqual([])
  const peekedShelves = await bobApi.from('user_books').select('*').eq('user_id', aliceUser!.id)
  expect(peekedShelves.data).toEqual([])
  const peekedActivity = await bobApi.from('activity_log').select('*').eq('user_id', aliceUser!.id)
  expect(peekedActivity.data).toEqual([])
  const foreignAvatar = await bobApi.storage.from('avatars').upload(`${aliceUser!.id}/hack.png`, new Uint8Array([0x89, 0x50, 0x4e, 0x47]), { contentType: 'image/png' })
  expect(foreignAvatar.error).not.toBeNull()

  const { data: unchanged } = await aliceApi.from('reviews').select('body').eq('id', reviewId).single()
  expect(unchanged!.body).toBe(original)

  await alicePage.context().close()
  await bobPage.context().close()
})

test('settings: display name, wrong and correct old password', async ({ browser }) => {
  const email = `filip-${stamp}@example.com`
  const page = await newUserPage(browser, { name: 'Filip Ustawienia', email })
  await page.goto('/panel/ustawienia')

  await page.getByLabel('Nazwa wyświetlana').fill('Filip Nowy')
  await page.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(page.getByText('Zapisano nazwę')).toBeVisible()

  await page.getByLabel('Obecne hasło').fill('nie-to-haslo-1')
  await page.getByLabel('Nowe hasło', { exact: true }).fill('nowe-haslo-456')
  await page.getByLabel('Powtórz nowe hasło').fill('nowe-haslo-456')
  await page.getByRole('button', { name: 'Zmień hasło' }).click()
  await expect(page.getByText('Obecne hasło jest nieprawidłowe')).toBeVisible()

  await page.getByLabel('Obecne hasło').fill(PASSWORD)
  await page.getByRole('button', { name: 'Zmień hasło' }).click()
  await expect(page.getByText('Hasło zostało zmienione')).toBeVisible()

  const client = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } })
  expect((await client.auth.signInWithPassword({ email, password: PASSWORD })).error).not.toBeNull()
  expect((await client.auth.signInWithPassword({ email, password: 'nowe-haslo-456' })).error).toBeNull()

  // A file pretending to be an image is refused by its content.
  await page.locator('input[type="file"]').setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload="alert(1)"></svg>') })
  await expect(page.getByText('Dozwolone formaty to JPG, PNG i WebP', { exact: true }).first()).toBeVisible()
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEAQH/7yMK/gAAAABJRU5ErkJggg==', 'base64')
  await page.locator('input[type="file"]').setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByText('Zapisano nowy avatar')).toBeVisible()
  await expect(page.locator('.avatar-preview img')).toBeVisible()
  await page.context().close()
})

test('password reset: the e-mail link leads to a new password, and works once', async ({ browser }) => {
  const email = `gosia-${stamp}@example.com`
  const page = await newUserPage(browser, { name: 'Gosia Reset', email })
  await page.context().clearCookies()

  await page.goto('/reset-hasla')
  await page.getByLabel('E-mail').fill(email)
  await page.getByRole('button', { name: 'Wyślij link' }).click()
  await expect(page.getByText(/wysłaliśmy na nie link/)).toBeVisible()

  // Local Supabase catches outgoing mail in Mailpit.
  await expect.poll(async () => {
    const { messages } = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()
    return messages.length
  }).toBeGreaterThan(0)
  const { messages } = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()
  const message = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${messages[0].ID}`)).json()
  const link = (message.Text as string).match(/https?:\/\/\S+/)![0].replace(/\)$/, '')

  await page.goto(link)
  await expect(page).toHaveURL(/\/nowe-haslo$/)
  await page.getByLabel('Nowe hasło').fill('po-resecie-789')
  await page.getByLabel('Powtórz hasło').fill('po-resecie-789')
  await page.getByRole('button', { name: 'Zapisz nowe hasło' }).click()
  await expect(page).toHaveURL(/\/panel$/)

  const client = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } })
  expect((await client.auth.signInWithPassword({ email, password: 'po-resecie-789' })).error).toBeNull()

  await page.context().clearCookies()
  await page.goto(link)
  await expect(page).toHaveURL(/\/logowanie\?blad=link|\/nowe-haslo/)
  await expect(page.getByLabel('Powtórz hasło')).toHaveCount(0)
  await page.context().close()
})

test('recommendations: same genre first, nothing already owned, top rated as fallback', () => {
  const book = (id: string, genre: string, author: string, rating: number) => ({ id, slug: id, title: id, genre, author, rating }) as Book
  const books = [book('a', 'Fantastyka', 'X', 4), book('b', 'Fantastyka', 'Y', 3), book('c', 'Romans', 'Z', 5), book('d', 'Historia', 'X', 2)]

  const noData = recommendBooks(books, [], [], {})
  expect(noData.map((entry) => entry.book.id)).toEqual(['c', 'a', 'b', 'd'])

  const favorite = [{ bookId: 'a', status: null, isFavorite: true, readAt: null, updatedAt: '' }]
  const liked = recommendBooks(books, favorite, [], {})
  expect(liked.map((entry) => entry.book.id)).toEqual(['d', 'b', 'c'])

  // Readers' votes outweigh the catalog's own score.
  const votes = recommendBooks(books, [], [], { c: { average: 1, votes: 2 } })
  expect(votes[0].book.id).toBe('a')
})
