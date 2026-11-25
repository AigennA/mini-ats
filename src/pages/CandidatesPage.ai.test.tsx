import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import CandidatesPage from './CandidatesPage'
import { renderWithProviders } from '@/test/render'
import { axeViolations } from '@/test/axe'
import {
  COMPANY,
  FAKE_AI_SUMMARY,
  createFakeRepositories,
  makeApplication,
  makeCandidate,
  makeJob,
} from '@/test/fakeRepositories'
import { RepositoryError } from '@/data/repositories'
import { t } from '@/i18n/sv'

const CV = `${COMPANY.id}/c1/x_anna.pdf`

function setup({ cv = CV, description = 'Python och SQL', scored = false } = {}) {
  const fake = createFakeRepositories({
    jobs: [makeJob({ id: 'j1', title: 'Data Scientist', description })],
    candidates: [makeCandidate({ id: 'c1', full_name: 'Anna Andersson', cv_path: cv })],
    applications: [
      makeApplication({
        id: 'a1',
        candidate_id: 'c1',
        job_id: 'j1',
        ...(scored ? { ai_score: 6, ai_summary: { ...FAKE_AI_SUMMARY, summary: 'Tidigare bedömning.' } } : {}),
      }),
    ],
  })
  const view = renderWithProviders(<CandidatesPage />, { repos: fake.repos })
  const open = async () => {
    await view.user.click(await screen.findByRole('button', { name: t.candidates.open('Anna Andersson') }))
    return screen.findByRole('dialog', { name: 'Anna Andersson' })
  }
  return { ...view, open }
}

describe('AI-bedömning i kandidatpanelen', () => {
  it('bedömer CV:t mot jobbet och visar betyg, motivering och att beslutet är rekryterarens', async () => {
    const { user, repos, open } = setup()
    const panel = await open()

    await user.click(within(panel).getByRole('button', { name: t.ai.assessFor('Data Scientist') }))

    expect(repos.applications.scoreCv).toHaveBeenCalledWith('a1')
    expect(await within(panel).findByText(t.ai.score(8))).toBeInTheDocument()
    expect(within(panel).getByText(FAKE_AI_SUMMARY.summary)).toBeInTheDocument()
    for (const point of [...FAKE_AI_SUMMARY.strengths, ...FAKE_AI_SUMMARY.gaps]) {
      expect(within(panel).getByText(point)).toBeInTheDocument()
    }
    expect(within(panel).getByText(t.ai.disclaimer)).toBeInTheDocument()
    expect(within(panel).getByText(t.ai.done)).toHaveAttribute('role', 'status')
    expect(within(panel).getByRole('button', { name: t.ai.reassess })).toBeInTheDocument()
    expect(await axeViolations(panel)).toEqual([])
  })

  it('visar en tidigare bedömning direkt', async () => {
    const { open } = setup({ scored: true })
    const panel = await open()
    expect(within(panel).getByText(t.ai.score(6))).toBeInTheDocument()
    expect(within(panel).getByText('Tidigare bedömning.')).toBeInTheDocument()
  })

  it('förklarar varför knappen inte går att använda utan CV', async () => {
    const { repos, open } = setup({ cv: null as unknown as string })
    const panel = await open()
    const button = within(panel).getByRole('button', { name: t.ai.assessFor('Data Scientist') })
    expect(button).toBeDisabled()
    expect(button).toHaveAccessibleDescription(t.ai.needCv)
    expect(repos.applications.scoreCv).not.toHaveBeenCalled()
  })

  it('förklarar varför knappen inte går att använda när jobbet saknar beskrivning', async () => {
    const { open } = setup({ description: '' })
    const panel = await open()
    const button = within(panel).getByRole('button', { name: t.ai.assessFor('Data Scientist') })
    expect(button).toBeDisabled()
    expect(button).toHaveAccessibleDescription(t.ai.needDescription)
  })

  it('visar felet från tjänsten, t.ex. att AI inte är aktiverad', async () => {
    const { user, repos, open } = setup()
    repos.applications.scoreCv = vi.fn(async () =>
      Promise.reject(new RepositoryError('AI-bedömning är inte aktiverad.')),
    )
    const panel = await open()
    await user.click(within(panel).getByRole('button', { name: t.ai.assessFor('Data Scientist') }))
    expect(await within(panel).findByRole('alert')).toHaveTextContent('AI-bedömning är inte aktiverad.')
  })

  it('visar en standardtext när felet saknar förklaring', async () => {
    const { user, repos, open } = setup()
    repos.applications.scoreCv = vi.fn(async () => Promise.reject(new RepositoryError('')))
    const panel = await open()
    await user.click(within(panel).getByRole('button', { name: t.ai.assessFor('Data Scientist') }))
    expect(await within(panel).findByRole('alert')).toHaveTextContent(t.ai.failed)
  })
})
