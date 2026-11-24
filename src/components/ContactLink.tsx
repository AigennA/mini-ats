import { t } from '@/i18n/sv'
import { SUPPORT_EMAIL } from '@/config'

const linkClass = 'text-fg-muted underline underline-offset-2 hover:text-fg'

/** "Kontakt"-länk till supporten. Utan inställd adress pekar den på en tydligt markerad exempeladress. */
export function ContactLink() {
  const email = SUPPORT_EMAIL ?? t.contact.placeholderEmail
  return (
    <a href={`mailto:${email}`} className={linkClass}>
      {t.contact.link}
    </a>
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
