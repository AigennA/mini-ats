import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import type { CreateUserInput } from '@/data/repositories'
import { useCompany } from '@/lib/company'
import { useAsync } from '@/lib/useAsync'
import type { Company, ProfileWithCompany } from '@/lib/types'
import CreateUserForm from '@/components/CreateUserForm'
import SetPasswordForm from '@/components/SetPasswordForm'
import Drawer from '@/components/Drawer'
import { Button, EmptyState, ErrorText } from '@/components/ui'

const a = t.admin

export default function AdminPage() {
  const repos = useRepositories()
  const { actAs } = useCompany()
  const navigate = useNavigate()

  const loadCompanies = useCallback(() => repos.companies.list(), [repos])
  const loadUsers = useCallback(() => repos.admin.listUsers(), [repos])
  const companies = useAsync(loadCompanies)
  const users = useAsync(loadUsers)
  const [passwordFor, setPasswordFor] = useState<ProfileWithCompany | null>(null)

  const userName = (user: ProfileWithCompany) => user.full_name ?? user.email ?? user.id
  const passwordButton = (user: ProfileWithCompany) => (
    <Button onClick={() => setPasswordFor(user)} aria-label={a.setPasswordFor(userName(user))}>
      {a.setPasswordShort}
    </Button>
  )

  const onActAs = (company: Company) => {
    actAs(company)
    navigate(ROUTES.board)
  }

  const createUser = async (input: CreateUserInput) => {
    await repos.admin.createUser(input)
    await Promise.all([companies.reload(), users.reload()])
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
      <h1 className="text-xl font-semibold">{a.title}</h1>
      <ErrorText>{companies.error || users.error ? a.loadFailed : null}</ErrorText>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section aria-labelledby="admin-customers" className="space-y-3">
            <h2 id="admin-customers" className="font-medium">
              {a.customers}
            </h2>
            {companies.loading ? (
              <p className="text-sm text-fg-muted">{t.app.loading}</p>
            ) : companies.error ? null : (companies.data ?? []).length === 0 ? (
              <EmptyState>{a.noCustomers}</EmptyState>
            ) : (
              <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                {(companies.data ?? []).map((company) => (
                  <li key={company.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0 truncate">{company.name}</span>
                    <Button
                      onClick={() => onActAs(company)}
                      aria-label={a.actAsLabel(company.name)}
                      className="shrink-0"
                    >
                      {a.actAs}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="admin-users" className="space-y-3">
            <h2 id="admin-users" className="font-medium">
              {a.users}
            </h2>
            <ul className="divide-y divide-line rounded-lg border border-line bg-surface md:hidden">
              {(users.data ?? []).map((user) => (
                <li key={user.id} className="space-y-0.5 px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{user.full_name ?? t.app.none}</span>
                    <span className="text-xs text-fg-muted">{t.roles[user.role]}</span>
                  </div>
                  <p className="break-all text-fg-muted">{user.email}</p>
                  {user.company && <p className="text-fg-muted">{user.company.name}</p>}
                  <div className="pt-2">{passwordButton(user)}</div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-lg border border-line bg-surface md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line text-fg-muted">
                  <tr>
                    <th scope="col" className="px-4 py-2 font-medium">
                      {a.columns.name}
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      {a.columns.email}
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      {a.columns.role}
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      {a.columns.company}
                    </th>
                    <th scope="col" className="px-4 py-2 font-medium">
                      <span className="sr-only">{a.columns.actions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(users.data ?? []).map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-2 whitespace-nowrap">{user.full_name ?? t.app.none}</td>
                      <td className="px-4 py-2 break-all">{user.email}</td>
                      <td className="px-4 py-2 whitespace-nowrap">{t.roles[user.role]}</td>
                      <td className="px-4 py-2 whitespace-nowrap">{user.company?.name ?? t.app.none}</td>
                      <td className="px-4 py-2 text-right">{passwordButton(user)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <CreateUserForm companies={companies.data ?? []} onSubmit={createUser} />
      </div>

      {passwordFor && (
        <Drawer title={a.setPasswordTitle} onClose={() => setPasswordFor(null)}>
          <SetPasswordForm
            email={passwordFor.email ?? userName(passwordFor)}
            onSubmit={(password) => repos.admin.setPassword(passwordFor.id, password)}
          />
        </Drawer>
      )}
    </div>
  )
}
