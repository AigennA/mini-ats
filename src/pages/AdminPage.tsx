import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { ROUTES } from '@/config'
import { useRepositories } from '@/data/RepositoriesContext'
import type { CompanyWithStats, CreateUserInput } from '@/data/repositories'
import { useCompany } from '@/lib/company'
import { useAuth } from '@/lib/auth'
import { useAsync } from '@/lib/useAsync'
import { formatDate } from '@/lib/format'
import { filterCompanies, filterUsers, type RoleFilter } from '@/domain/overview'
import type { ProfileWithCompany, Role } from '@/lib/types'
import Avatar from '@/components/Avatar'
import CreateUserForm from '@/components/CreateUserForm'
import SetPasswordForm from '@/components/SetPasswordForm'
import Drawer from '@/components/Drawer'
import { Button, EmptyState, ErrorText, Field, controlClass } from '@/components/ui'

const a = t.admin
const ROLE_FILTERS: RoleFilter[] = ['all', 'customer', 'admin']

const ROLE_BADGE: Record<Role, string> = {
  admin: 'bg-primary text-on-primary',
  customer: 'bg-subtle text-fg',
}

export default function AdminPage() {
  const repos = useRepositories()
  const { actAs } = useCompany()
  const { profile } = useAuth()
  const navigate = useNavigate()

  const loadCompanies = useCallback(() => repos.companies.listWithStats(), [repos])
  const loadUsers = useCallback(() => repos.admin.listUsers(), [repos])
  const companies = useAsync(loadCompanies)
  const users = useAsync(loadUsers)

  const [creating, setCreating] = useState<{ companyId?: string } | null>(null)
  const [passwordFor, setPasswordFor] = useState<ProfileWithCompany | null>(null)
  const [companyQuery, setCompanyQuery] = useState('')
  const [userQuery, setUserQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')

  const visibleCompanies = filterCompanies(companies.data ?? [], companyQuery)
  const visibleUsers = filterUsers(users.data ?? [], { query: userQuery, role: roleFilter })
  const userName = (user: ProfileWithCompany) => user.full_name ?? user.email ?? user.id

  // Bara företagets grunddata sparas för "agera som", inte nyckeltal som snabbt blir inaktuella.
  const onActAs = ({ id, name, created_at }: CompanyWithStats) => {
    actAs({ id, name, created_at })
    navigate(ROUTES.board)
  }

  const createUser = async (input: CreateUserInput) => {
    await repos.admin.createUser(input)
    await Promise.all([companies.reload(), users.reload()])
  }

  // Samma regel som i Edge Functionen: kunder och en själv, inte andra admins.
  const canSetPassword = (user: ProfileWithCompany) => user.role === 'customer' || user.id === profile?.id

  const passwordButton = (user: ProfileWithCompany) =>
    canSetPassword(user) ? (
      <Button onClick={() => setPasswordFor(user)} aria-label={a.setPasswordFor(userName(user))}>
        {a.setPasswordShort}
      </Button>
    ) : null

  const roleBadge = (role: Role) => (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_BADGE[role]}`}>{t.roles[role]}</span>
  )

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
          <p className="text-sm text-fg-muted">{a.intro}</p>
        </div>
        <Button variant="primary" onClick={() => setCreating({})}>
          {a.createButton}
        </Button>
      </div>

      <ErrorText>{companies.error || users.error ? a.loadFailed : null}</ErrorText>

      <section aria-labelledby="admin-customers" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="admin-customers" className="text-lg font-semibold">
            {a.customersCount(companies.data?.length ?? 0)}
          </h2>
          <div className="w-full sm:w-64">
            <Field label={a.searchCustomers} hideLabel>
              {(p) => (
                <input
                  {...p}
                  type="search"
                  placeholder={a.searchCustomers}
                  value={companyQuery}
                  onChange={(e) => setCompanyQuery(e.target.value)}
                  className={controlClass}
                />
              )}
            </Field>
          </div>
        </div>

        {companies.loading ? (
          <p className="text-sm text-fg-muted">{t.app.loading}</p>
        ) : companies.error ? null : (companies.data ?? []).length === 0 ? (
          <EmptyState>{a.noCustomers}</EmptyState>
        ) : visibleCompanies.length === 0 ? (
          <p className="text-sm text-fg-muted">{a.noMatches}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleCompanies.map((company) => (
              <li
                key={company.id}
                className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={company.name} size="md" />
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">{company.name}</h3>
                    <p className="text-xs text-fg-muted">{a.customerSince(formatDate(company.created_at))}</p>
                  </div>
                </div>
                <p className="text-sm">{a.companyStats(company.userCount, company.jobCount, company.candidateCount)}</p>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Button onClick={() => onActAs(company)} aria-label={a.actAsLabel(company.name)}>
                    {a.actAsArrow}
                  </Button>
                  <Button onClick={() => setCreating({ companyId: company.id })} aria-label={a.addUserTo(company.name)}>
                    {a.addUser}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-users" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="admin-users" className="text-lg font-semibold">
            {a.usersCount(users.data?.length ?? 0)}
          </h2>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Field label={a.searchUsers} hideLabel>
                {(p) => (
                  <input
                    {...p}
                    type="search"
                    placeholder={a.searchUsers}
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    className={controlClass}
                  />
                )}
              </Field>
            </div>
            <div className="w-40">
              <Field label={a.roleFilter} hideLabel>
                {(p) => (
                  <select
                    {...p}
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                    className={controlClass}
                  >
                    {ROLE_FILTERS.map((r) => (
                      <option key={r} value={r}>
                        {r === 'all' ? a.allRoles : t.roles[r]}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
          </div>
        </div>

        {users.loading || users.error ? null : (users.data ?? []).length === 0 ? null : visibleUsers.length === 0 ? (
          <p className="text-sm text-fg-muted">{a.noMatches}</p>
        ) : (
          <>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-sm md:hidden">
              {visibleUsers.map((user) => (
                <li key={user.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                  <Avatar name={userName(user)} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{user.full_name ?? t.app.none}</span>
                      {roleBadge(user.role)}
                    </div>
                    <p className="break-all text-fg-muted">{user.email}</p>
                    {user.company && <p className="text-fg-muted">{user.company.name}</p>}
                    <div className="pt-1">{passwordButton(user)}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-xl border border-line bg-surface shadow-sm md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-subtle text-xs font-semibold text-fg-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      {a.columns.name}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {a.columns.email}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {a.columns.role}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {a.columns.company}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      <span className="sr-only">{a.columns.actions}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibleUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3 whitespace-nowrap">
                          <Avatar name={userName(user)} />
                          <span className="font-semibold">{user.full_name ?? t.app.none}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 break-all">{user.email}</td>
                      <td className="px-4 py-3">{roleBadge(user.role)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{user.company?.name ?? t.app.none}</td>
                      <td className="px-4 py-3 text-right">{passwordButton(user)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {creating && (
        <Drawer title={a.createTitle} onClose={() => setCreating(null)}>
          <CreateUserForm
            companies={companies.data ?? []}
            onSubmit={createUser}
            initialCompanyId={creating.companyId}
          />
        </Drawer>
      )}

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
