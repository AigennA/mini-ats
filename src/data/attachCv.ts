import type { Repositories } from './repositories'

/**
 * Laddar upp ett CV och kopplar det till kandidaten. Misslyckas kopplingen tas filen bort igen,
 * så att inga CV (personuppgifter) blir kvar i lagringen utan en kandidat som pekar på dem.
 */
export async function attachCv(
  repos: Pick<Repositories, 'cvs' | 'candidates'>,
  companyId: string,
  candidateId: string,
  file: File,
): Promise<string> {
  const path = await repos.cvs.upload(companyId, candidateId, file)
  try {
    await repos.candidates.setCvPath(candidateId, path)
  } catch (error) {
    await repos.cvs.remove(path).catch((err) => console.error('Kunde inte städa bort CV som inte kopplades', err))
    throw error
  }
  return path
}
