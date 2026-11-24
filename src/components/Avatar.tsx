import { avatarColorIndex, initials } from '@/domain/avatar'

// Klasserna skrivs ut fullt så att Tailwind hittar dem (inga dynamiskt sammansatta namn).
const COLORS = ['bg-avatar-1', 'bg-avatar-2', 'bg-avatar-3', 'bg-avatar-4', 'bg-avatar-5', 'bg-avatar-6']

const SIZES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-10 w-10 text-sm',
} as const

// Dekorativ: namnet står alltid bredvid, så skärmläsare ska inte läsa initialerna också.
export default function Avatar({ name, size = 'sm' }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-on-avatar ${SIZES[size]} ${COLORS[avatarColorIndex(name, COLORS.length)]}`}
    >
      {initials(name)}
    </span>
  )
}
