import { describe, expect, it } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import BoardPage from './BoardPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import { COMPANY, createFakeRepositories, makeApplication, makeCandidate, makeJob } from '@/test/fakeRepositories'
import { t } from '@/i18n/sv'
import { BOARD_COLUMN_PAGE_SIZE } from '@/config'

const b = t.board

function setup(route = '/board') {
  const fake = createFakeRepositories({
    jobs: [makeJob({ id: 'j1', title: 'Frontend' }), makeJob({ id: 'j2', title: 'Backend' })],
    candidates: [
      makeCandidate({ id: 'c1', full_name: 'Anna Andersson' }),
      makeCandidate({ id: 'c2', full_name: 'Björn Berg' }),
    ],
    applications: [
      makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1', stage: 'new', position: 0 }),
      makeApplication({ id: 'a2', candidate_id: 'c2', job_id: 'j2', stage: 'interview', position: 0 }),
    ],
  })
  return { ...renderWithProviders(<BoardPage />, { repos: fake.repos, route }), fake }
}

const column = (stage: string) => screen.getByRole('region', { name: new RegExp(`^${stage}`) })

describe('BoardPage', () => {
  it('visar en kolumn per steg med antal och inga tillgänglighetsfel', async () => {
    const { container } = setup()
    expect(await screen.findByRole('button', { name: b.openCard('Anna Andersson', 'Frontend') })).toBeInTheDocument()
    expect(within(column(t.stages.new)).getByText('Anna Andersson')).toBeInTheDocument()
    expect(column(t.stages.new)).toHaveAccessibleName(b.columnLabel(t.stages.new, 1))
    expect(within(column(t.stages.interview)).getByText('Björn Berg')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('visar AI-betyget på kortet, även för skärmläsare', async () => {
    const { fake } = setup()
    fake.data.applications[0].ai_score = 8
    fake.emitChange()
    const card = await screen.findByRole('button', {
      name: `${b.openCard('Anna Andersson', 'Frontend')}, ${t.ai.badgeLabel(8)}`,
    })
    // Märket sticker ut: omvända färger (fg/surface, kontrasten testas i contrast.test.ts) och AI-ikon.
    const badge = within(card.closest('li')!).getByText(t.ai.badge(8)).closest('[data-ai-badge]')!
    expect(badge).toHaveClass('bg-fg', 'text-surface', 'font-bold')
    expect(badge.querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: b.openCard('Björn Berg', 'Backend') })).toBeInTheDocument()
  })

  it('filtrerar på kandidatnamn', async () => {
    const { user } = setup()
    await screen.findByText('Anna Andersson')
    await user.type(screen.getByLabelText(t.candidates.search), 'björn')
    expect(screen.queryByText('Anna Andersson')).not.toBeInTheDocument()
    expect(screen.getByText('Björn Berg')).toBeInTheDocument()
  })

  it('filtrerar på jobb från adressen', async () => {
    setup('/board?job=j1')
    expect(await screen.findByText('Anna Andersson')).toBeInTheDocument()
    expect(screen.queryByText('Björn Berg')).not.toBeInTheDocument()
  })

  it('flyttar ett kort till nästa steg utan att dra (WCAG 2.5.7)', async () => {
    const { user, repos } = setup()
    await user.click(await screen.findByRole('button', { name: b.moveNext('Anna Andersson', t.stages.contacted) }))

    // Tom kolumn: kortet läggs på plats 0.
    expect(repos.applications.move).toHaveBeenCalledWith('a1', 'contacted', 0)
    expect(within(column(t.stages.contacted)).getByText('Anna Andersson')).toBeInTheDocument()
    // dnd-kit har en egen live region, så vår statusrad hittas på texten.
    expect(await screen.findByText(b.moved('Anna Andersson', t.stages.contacted))).toHaveAttribute('role', 'status')
  })

  it('backar flytten och visar fel om den inte kan sparas', async () => {
    const { user, fake } = setup()
    fake.repos.applications.move = async () => Promise.reject(new Error('nät'))
    await user.click(await screen.findByRole('button', { name: b.moveNext('Anna Andersson', t.stages.contacted) }))

    expect(await screen.findByRole('alert')).toHaveTextContent(b.moveFailed)
    expect(within(column(t.stages.new)).getByText('Anna Andersson')).toBeInTheDocument()
  })

  it('behåller tavlan om en omladdning i bakgrunden misslyckas', async () => {
    const { fake } = setup()
    await screen.findByText('Anna Andersson')
    fake.repos.applications.listForBoard = async () => Promise.reject(new Error('nät'))
    await act(async () => fake.emitChange())
    expect(await screen.findByRole('alert')).toHaveTextContent(b.loadFailed)
    expect(screen.getByText('Anna Andersson')).toBeInTheDocument()
  })

  it('visar inte ett gammalt lyckat meddelande bredvid ett nytt fel', async () => {
    const { user, fake } = setup()
    await user.click(await screen.findByRole('button', { name: b.moveNext('Anna Andersson', t.stages.contacted) }))
    await screen.findByText(b.moved('Anna Andersson', t.stages.contacted))

    fake.repos.applications.move = async () => Promise.reject(new Error('nät'))
    await user.click(screen.getByRole('button', { name: b.moveNext('Björn Berg', t.stages.offer) }))
    await screen.findByRole('alert')
    expect(screen.queryByText(b.moved('Anna Andersson', t.stages.contacted))).not.toBeInTheDocument()
  })

  it('har ingen knapp för föregående steg i första kolumnen', async () => {
    setup()
    await screen.findByText('Anna Andersson')
    expect(
      screen.queryByRole('button', { name: new RegExp(b.movePreviousPrefix('Anna Andersson')) }),
    ).not.toBeInTheDocument()
  })

  it('uppdateras när någon annan ändrar tavlan (realtid)', async () => {
    const { fake } = setup()
    await screen.findByText('Anna Andersson')
    expect(fake.repos.applications.subscribe).toHaveBeenCalledWith(COMPANY.id, expect.any(Function))

    fake.data.applications.find((a) => a.id === 'a1')!.stage = 'offer'
    await act(async () => fake.emitChange())
    await waitFor(() => expect(within(column(t.stages.offer)).getByText('Anna Andersson')).toBeInTheDocument())
  })

  it('visar vägen vidare när tavlan är tom (heuristik: hjälp användaren att komma igång)', async () => {
    const fake = createFakeRepositories()
    renderWithProviders(<BoardPage />, { repos: fake.repos, route: '/board' })
    expect(await screen.findByRole('link', { name: t.jobs.new })).toHaveAttribute('href', '/jobs?new=1')
    expect(screen.getByRole('link', { name: t.candidates.new })).toHaveAttribute('href', '/candidates?new=1')
  })

  it('visar hela namnet och jobbet som verktygstips när de kapas på en rad', async () => {
    setup()
    const card = await screen.findByRole('button', { name: b.openCard('Anna Andersson', 'Frontend') })
    expect(within(card).getByText('Anna Andersson')).toHaveAttribute('title', 'Anna Andersson')
    expect(within(card).getByText('Anna Andersson')).toHaveClass('truncate')
    expect(within(card).getByText('Frontend')).toHaveAttribute('title', 'Frontend')
  })

  it('visar på kortet om kandidaten har CV, med text och inte bara färg', async () => {
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Frontend' })],
      candidates: [
        makeCandidate({ id: 'c1', full_name: 'Med Cv', cv_path: `${COMPANY.id}/c1/x_cv.pdf` }),
        makeCandidate({ id: 'c2', full_name: 'Utan Cv' }),
      ],
      applications: [
        makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1' }),
        makeApplication({ id: 'a2', candidate_id: 'c2', job_id: 'j1' }),
      ],
    })
    renderWithProviders(<BoardPage />, { repos: fake.repos, route: '/board' })
    const withCv = await screen.findByRole('button', { name: b.openCard('Med Cv', 'Frontend') })
    const withoutCv = screen.getByRole('button', { name: b.openCard('Utan Cv', 'Frontend') })
    expect(withCv).toHaveAccessibleDescription(b.hasCv)
    expect(withoutCv).toHaveAccessibleDescription(b.noCv)
  })

  it('visar både CV- och AI-märket på en egen rad när CV:t är bedömt', async () => {
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Frontend' })],
      candidates: [makeCandidate({ id: 'c1', full_name: 'Bedömd', cv_path: `${COMPANY.id}/c1/x_cv.pdf` })],
      applications: [makeApplication({ id: 'a1', candidate_id: 'c1', job_id: 'j1', ai_score: 9 })],
    })
    renderWithProviders(<BoardPage />, { repos: fake.repos, route: '/board' })
    const card = await screen.findByRole('button', {
      name: `${b.openCard('Bedömd', 'Frontend')}, ${t.ai.badgeLabel(9)}`,
    })
    const item = card.closest('li')!
    expect(within(item).getByText(t.ai.badge(9))).toBeInTheDocument()
    const badges = within(item).getByText(b.cvBadge).closest('[data-card-badges]')!
    expect(badges).toContainElement(within(item).getByText(t.ai.badge(9)))
    expect(within(badges as HTMLElement).queryByRole('button')).not.toBeInTheDocument()
    expect(card).toHaveAccessibleDescription(b.hasCv)
  })

  it(`visar ${BOARD_COLUMN_PAGE_SIZE} kort per kolumn och fler på begäran, med fokus på första nya kortet`, async () => {
    const total = BOARD_COLUMN_PAGE_SIZE + 5
    const candidates = Array.from({ length: total }, (_, i) =>
      makeCandidate({ id: `c${i}`, full_name: `Kandidat ${String(i).padStart(2, '0')}` }),
    )
    const fake = createFakeRepositories({
      jobs: [makeJob({ id: 'j1', title: 'Frontend' })],
      candidates,
      applications: candidates.map((c, i) =>
        makeApplication({ id: `a${i}`, candidate_id: c.id, job_id: 'j1', stage: 'new', position: i }),
      ),
    })
    const { user } = renderWithProviders(<BoardPage />, { repos: fake.repos, route: '/board' })

    await screen.findByRole('button', { name: b.openCard('Kandidat 00', 'Frontend') })
    const col = column(t.stages.new)
    expect(col).toHaveAccessibleName(b.columnLabel(t.stages.new, total))
    expect(within(col).getAllByRole('button', { name: /^Öppna / })).toHaveLength(BOARD_COLUMN_PAGE_SIZE)

    await user.click(within(col).getByRole('button', { name: b.showMore(5, 5) }))
    expect(within(col).getAllByRole('button', { name: /^Öppna / })).toHaveLength(total)
    expect(within(col).queryByRole('button', { name: /^Visa / })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: b.openCard(`Kandidat ${BOARD_COLUMN_PAGE_SIZE}`, 'Frontend') }),
    ).toHaveFocus()
  })

  it('öppnar kandidatpanelen från kortet', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: b.openCard('Anna Andersson', 'Frontend') }))
    expect(await screen.findByRole('dialog', { name: 'Anna Andersson' })).toBeInTheDocument()
  })
})
