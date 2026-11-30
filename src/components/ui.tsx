import { useId, type ButtonHTMLAttributes, type ChangeEvent, type ReactNode, type Ref } from 'react'
import { t } from '@/i18n/sv'

// Delade byggstenar så att formulär och knappar ser ut och beter sig likadant överallt
// (heuristik: konsekvens och standarder). Bara semantiska färgtokens från index.css.

export const controlClass =
  'w-full rounded-md border border-control bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-muted aria-[invalid=true]:border-danger'

type Variant = 'primary' | 'secondary' | 'danger' | 'ai'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-control bg-surface text-fg hover:bg-subtle',
  danger: 'border border-danger bg-surface text-danger hover:bg-danger-soft',
  // Två färger (primär till lila) så att AI-funktioner känns igen; kontrasten testas i contrast.test.ts.
  ai: 'bg-linear-to-r from-primary to-stage-interview text-on-primary shadow-sm hover:brightness-110',
}

const buttonBase =
  'inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50'

/** Samma utseende som Button, för länkar som leder till en åtgärd. */
export const linkButtonClass = (variant: Variant = 'secondary') => `${buttonBase} ${variants[variant]}`

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; ref?: Ref<HTMLButtonElement> }) {
  return <button type={type} className={`${buttonBase} ${variants[variant]} ${className}`} {...props} />
}

export type ControlProps = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}

// Kopplar etikett, hjälptext och felmeddelande till kontrollen (WCAG 1.3.1, 3.3.1, 3.3.2).
export function Field({
  label,
  hint,
  error,
  hideLabel = false,
  children,
}: {
  label: string
  hint?: string
  error?: string
  hideLabel?: boolean
  children: (props: ControlProps) => ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-1">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-sm font-medium'}>
        {label}
      </label>
      {children({ id, 'aria-describedby': describedBy, ...(error ? { 'aria-invalid': true } : {}) })}
      {hint && (
        <p id={hintId} className="text-xs text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

/** Fel som ska avbryta skärmläsaren direkt. */
export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
      {children}
    </p>
  )
}

/**
 * Lugn statusrad (sparat, antal träffar). Regionen finns alltid i DOM:en så att
 * skärmläsare läser upp ändringar (WCAG 4.1.3).
 */
export function StatusMessage({ children, visuallyHidden = false }: { children: ReactNode; visuallyHidden?: boolean }) {
  return (
    // Tom rad tar ingen plats men finns kvar i DOM:en, så att nästa meddelande läses upp.
    <p role="status" className={visuallyHidden ? 'sr-only' : 'text-sm text-success empty:sr-only'}>
      {children}
    </p>
  )
}

/** Segmenterad knappgrupp där ett alternativ är valt (aria-pressed). */
export function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-lg bg-subtle p-1 text-sm">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-9 flex-1 rounded-md px-3 sm:flex-none ${
            value === option.value ? 'bg-surface font-semibold shadow-sm' : 'text-fg-muted hover:text-fg'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-control bg-surface p-8 text-center text-sm text-fg-muted">
      {children}
    </div>
  )
}

/**
 * Filväljare med svensk text. Webbläsarens egen knapp ("Choose file") följer webbläsarens språk,
 * så själva fältet döljs visuellt och en etikett ser ut som en knapp. Fältet är kvar i
 * tabbordningen och fokusringen visas på knappen (WCAG 2.4.7).
 */
export function FileInput({
  id,
  label,
  accept,
  fileName,
  disabled = false,
  inputRef,
  onChange,
  chooseLabel = t.files.choose,
  onRemove,
  removeLabel,
  ...aria
}: {
  id: string
  label?: string
  accept: string
  fileName: string | null
  disabled?: boolean
  inputRef?: Ref<HTMLInputElement>
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  /** Texten på väljarknappen, t.ex. "Byt CV" när en fil redan finns. */
  chooseLabel?: string
  /** Visar en knapp som tar bort den valda filen (bara när en fil är vald). */
  onRemove?: () => void
  removeLabel?: string
  'aria-describedby'?: string
  'aria-invalid'?: true
}) {
  const buttonId = `${id}-button`
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        {...aria}
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={onChange}
        aria-label={label}
        className="peer sr-only"
      />
      <label
        id={buttonId}
        htmlFor={id}
        className={`${buttonBase} ${variants.primary} cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-disabled:cursor-not-allowed peer-disabled:opacity-50`}
      >
        {chooseLabel}
      </label>
      <span className="min-w-0 truncate text-sm text-fg-muted">{fileName ?? t.files.none}</span>
      {fileName && onRemove && removeLabel && (
        <Button variant="danger" onClick={onRemove} disabled={disabled}>
          {removeLabel}
        </Button>
      )}
    </div>
  )
}
