import { Link } from 'react-router-dom'
import { t } from '@/i18n/sv'
import { ROUTES, SUPPORT_EMAIL } from '@/config'

/** "Kontakt"-länk till kontaktsidan (fungerar även utan e-postprogram, till skillnad från mailto). */
export function ContactLink() {
  return (
    <Link to={ROUTES.contact} className="text-fg-muted underline underline-offset-2 hover:text-fg">
      {t.contact.link}
    </Link>
  )
}

/** Adressen utskriven, t.ex. på integritetssidan. */
export function ContactEmail() {
  const email = SUPPORT_EMAIL ?? t.contact.placeholderEmail
  return (
    <>
      <a href={`mailto:${email}`} className="underline underline-offset-2">
        {email}
      </a>
      {!SUPPORT_EMAIL && <span className="text-fg-muted"> {t.contact.placeholderNote}</span>}
    </>
  )
}
