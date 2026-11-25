import { t } from '@/i18n/sv'
import { THEME_PREFERENCES, useTheme, type ThemePreference } from './theme'

const ICONS: Record<ThemePreference, string> = {
  light:
    'M10 3v1.5M10 15.5V17M3 10h1.5M15.5 10H17M5 5l1 1M14 14l1 1M5 15l1-1M14 6l1-1M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z',
  dark: 'M15.5 12.5A6.5 6.5 0 017.5 4.5a6.5 6.5 0 108 8z',
  system: 'M3 4.5h14v9H3zM7.5 16.5h5M10 13.5v3',
}

// Tre lägen som en knappgrupp; varje knapp har ett namn för skärmläsare och visar sitt läge.
// Gruppen har en egen yta, så ikonerna syns även på den färgade varumärkesytan (WCAG 1.4.11).
// sm används bredvid den lilla logotypen; 24 px är minsta träffyta enligt WCAG 2.5.8.
const SIZES = {
  md: { button: 'h-8 w-8', icon: 16 },
  sm: { button: 'h-6 w-6', icon: 14 },
} as const

export default function ThemeSwitcher({ size = 'md' }: { size?: keyof typeof SIZES }) {
  const { preference, setPreference } = useTheme()
  const s = SIZES[size]

  return (
    <div
      role="group"
      aria-label={t.theme.label}
      className="inline-flex rounded-md border border-line bg-surface p-0.5 shadow-sm"
    >
      {THEME_PREFERENCES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={preference === option}
          aria-label={t.theme[option]}
          title={t.theme[option]}
          onClick={() => setPreference(option)}
          className={`flex ${s.button} items-center justify-center rounded ${
            preference === option ? 'bg-subtle text-fg' : 'text-fg-muted hover:text-fg'
          }`}
        >
          <svg
            aria-hidden="true"
            width={s.icon}
            height={s.icon}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d={ICONS[option]} />
          </svg>
        </button>
      ))}
    </div>
  )
}
