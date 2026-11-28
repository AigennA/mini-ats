import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { t } from '@/i18n/sv'
import { stageLabel } from '@/domain/stages'
import { stepStage, type BoardCard, type BoardColumn } from '@/domain/board'
import type { Stage } from '@/lib/types'
import Avatar from './Avatar'
import { STAGE_STYLES } from './stageStyles'
import { BOARD_COLUMN_PAGE_SIZE } from '@/config'

const b = t.board
const COLUMN_PREFIX = 'column:'

/** Hur långt pekaren måste röra sig innan en dragning startar, så att klick fungerar. */
const POINTER_DISTANCE = 6
/** Tryck och håll på touch innan dragning, så att sidan går att scrolla. */
const TOUCH_DELAY_MS = 200
const TOUCH_TOLERANCE = 8

type Props = {
  columns: BoardColumn[]
  onMove: (cardId: string, toStage: Stage, toIndex: number) => void
  onOpen: (card: BoardCard) => void
}

// Kanban med dnd-kit. Fungerar med mus, touch och tangentbord, och varje kort har dessutom
// knappar för att flytta ett steg utan att dra (WCAG 2.2, 2.5.7).
export default function KanbanBoard({ columns, onMove, onOpen }: Props) {
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null)
  // Mus och touch hålls isär (inte PointerSensor), annars tar pekaren touch-dragningen
  // innan tryck-och-håll hinner gälla och sidan blir svår att scrolla på mobil.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: POINTER_DISTANCE } }),
    useSensor(TouchSensor, { activationConstraint: { delay: TOUCH_DELAY_MS, tolerance: TOUCH_TOLERANCE } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const cards = columns.flatMap((c) => c.cards)
  const cardById = (id: UniqueIdentifier | undefined) => cards.find((c) => c.id === id)
  const stageOf = (id: UniqueIdentifier): Stage | undefined =>
    String(id).startsWith(COLUMN_PREFIX) ? (String(id).slice(COLUMN_PREFIX.length) as Stage) : cardById(id)?.stage
  const nameOf = (id: UniqueIdentifier) => cardById(id)?.candidate_name ?? ''

  const announcements: Announcements = {
    onDragStart: ({ active }) => b.dnd.pickedUp(nameOf(active.id)),
    onDragOver: ({ active, over }) => {
      const stage = over && stageOf(over.id)
      return stage ? b.dnd.over(nameOf(active.id), stageLabel(stage)) : b.dnd.notOver(nameOf(active.id))
    },
    onDragEnd: ({ active, over }) => {
      const stage = over && stageOf(over.id)
      return stage ? b.dnd.dropped(nameOf(active.id), stageLabel(stage)) : b.dnd.cancelled(nameOf(active.id))
    },
    onDragCancel: ({ active }) => b.dnd.cancelled(nameOf(active.id)),
  }

  const onDragStart = ({ active }: DragStartEvent) => setActiveId(active.id)

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    if (!over) return
    const toStage = stageOf(over.id)
    if (!toStage) return
    const column = columns.find((c) => c.stage === toStage)!.cards

    let toIndex: number
    if (String(over.id).startsWith(COLUMN_PREFIX)) {
      toIndex = column.filter((c) => c.id !== active.id).length
    } else {
      // Inom samma kolumn hamnar kortet där det släpps (som arrayMove);
      // i en annan kolumn läggs det före kortet det släpps på.
      toIndex = column.findIndex((c) => c.id === over.id)
    }
    onMove(String(active.id), toStage, toIndex)
  }

  const active = cardById(activeId ?? undefined)

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{ announcements, screenReaderInstructions: { draggable: b.dnd.instructions } }}
    >
      {/* På stora skärmar fyller tavlan sidans återstående höjd och varje kolumn scrollar inuti.
          På datorn är kolumnerna minst 12,5 rem, så att alla sex syns utan scroll från 1366 px; på mindre skärmar är de 16 rem och tavlan scrollar i sidled en kolumn i taget. */}
      <div className="-mx-4 grid snap-x snap-mandatory scroll-px-4 auto-cols-[min(85vw,16rem)] grid-flow-col gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:thin] sm:-mx-6 sm:scroll-px-6 sm:auto-cols-[16rem] sm:px-6 lg:mx-0 lg:min-h-0 lg:flex-1 lg:scroll-px-0 lg:auto-cols-[minmax(12.5rem,1fr)] lg:px-0">
        {columns.map((column) => (
          <Column key={column.stage} column={column} onMove={onMove} onOpen={onOpen} />
        ))}
      </div>
      <DragOverlay>{active ? <CardView card={active} overlay /> : null}</DragOverlay>
    </DndContext>
  )
}

function Column({ column, onMove, onOpen }: { column: BoardColumn } & Pick<Props, 'onMove' | 'onOpen'>) {
  const { setNodeRef, isOver } = useDroppable({ id: `${COLUMN_PREFIX}${column.stage}` })
  const label = stageLabel(column.stage)
  // Långa kolumner visar BOARD_COLUMN_PAGE_SIZE kort åt gången; antalet i rubriken är alltid totalen.
  const [limit, setLimit] = useState(BOARD_COLUMN_PAGE_SIZE)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const visible = column.cards.slice(0, limit)
  const rest = column.cards.length - visible.length
  const next = Math.min(BOARD_COLUMN_PAGE_SIZE, rest)

  // Fokus till första nya kortet, så att tangentbordsanvändare fortsätter där listan växte (WCAG 2.4.3).
  useEffect(() => {
    if (focusIndex === null) return
    listRef.current?.children[focusIndex]?.querySelector<HTMLElement>('[data-open-card]')?.focus()
    setFocusIndex(null)
  }, [focusIndex])

  const showMore = () => {
    setFocusIndex(limit)
    setLimit((current) => current + BOARD_COLUMN_PAGE_SIZE)
  }

  return (
    <section
      ref={setNodeRef}
      aria-label={b.columnLabel(label, column.cards.length)}
      className={`flex min-w-0 snap-start flex-col rounded-xl border-t-4 bg-subtle p-2 transition-shadow lg:min-h-0 ${
        STAGE_STYLES[column.stage].topBorder
      } ${isOver ? 'ring-2 ring-focus' : ''}`}
    >
      <h2 className="flex items-center gap-2 px-1 pt-1 pb-2 text-sm font-semibold">
        <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${STAGE_STYLES[column.stage].dot}`} />
        <span className="truncate">{label}</span>
        {/* Antalet ingår redan i kolumnens namn för skärmläsare. */}
        <span aria-hidden="true" className="ml-auto rounded-full bg-surface px-2 text-xs font-semibold text-fg">
          {column.cards.length}
        </span>
      </h2>
      <SortableContext id={column.stage} items={visible.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        {/* Kolumnen scrollar inuti när den fylls, så att rubrikerna alltid syns. Utrymme runt
            korten så att skugga och lyft vid hover inte klipps av. */}
        <ul
          ref={listRef}
          className="flex min-h-16 flex-1 flex-col gap-2 overflow-x-hidden p-1 lg:min-h-0 lg:overflow-y-auto"
        >
          {column.cards.length === 0 ? (
            <li className="px-1 py-3 text-center text-xs text-fg-muted">{b.emptyColumn}</li>
          ) : (
            visible.map((card) => <SortableCard key={card.id} card={card} onMove={onMove} onOpen={onOpen} />)
          )}
        </ul>
        {rest > 0 && (
          <button
            type="button"
            onClick={showMore}
            className="mx-1.5 mb-1 rounded-md border border-control bg-surface px-3 py-2 text-xs font-semibold text-fg hover:bg-surface/70"
          >
            {b.showMore(next, rest)}
          </button>
        )}
      </SortableContext>
    </section>
  )
}

// Läggs sist i målkolumnen; moveCard begränsar indexet till kolumnens längd.
const END_OF_COLUMN = Number.MAX_SAFE_INTEGER

function SortableCard({ card, onMove, onOpen }: { card: BoardCard } & Pick<Props, 'onMove' | 'onOpen'>) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  })
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition }
  const previous = stepStage(card.stage, -1)
  const next = stepStage(card.stage, 1)

  return (
    <li ref={setNodeRef} style={style} className={isDragging ? 'opacity-40' : undefined}>
      <CardView
        card={card}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={b.dragHandle(card.candidate_name)}
            className="flex h-7 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-fg-muted hover:bg-subtle active:cursor-grabbing"
          >
            <svg aria-hidden="true" width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
              <circle cx="3" cy="3" r="1.3" />
              <circle cx="9" cy="3" r="1.3" />
              <circle cx="3" cy="8" r="1.3" />
              <circle cx="9" cy="8" r="1.3" />
              <circle cx="3" cy="13" r="1.3" />
              <circle cx="9" cy="13" r="1.3" />
            </svg>
          </button>
        }
        actions={
          <>
            {previous && (
              <StepButton
                label={b.movePrevious(card.candidate_name, stageLabel(previous))}
                direction={-1}
                onClick={() => onMove(card.id, previous, END_OF_COLUMN)}
              />
            )}
            {next && (
              <StepButton
                label={b.moveNext(card.candidate_name, stageLabel(next))}
                direction={1}
                onClick={() => onMove(card.id, next, END_OF_COLUMN)}
              />
            )}
          </>
        }
        onOpen={() => onOpen(card)}
      />
    </li>
  )
}

function StepButton({ label, direction, onClick }: { label: string; direction: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded text-fg-muted hover:bg-subtle hover:text-fg"
    >
      <svg
        aria-hidden="true"
        width="14"
        height="14"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d={direction === 1 ? 'M7 4l6 6-6 6' : 'M13 4l-6 6 6 6'} />
      </svg>
    </button>
  )
}

function CardView({
  card,
  handle,
  actions,
  onOpen,
  overlay = false,
}: {
  card: BoardCard
  handle?: ReactNode
  actions?: ReactNode
  onOpen?: () => void
  overlay?: boolean
}) {
  const cvId = useId()
  return (
    <div
      className={`group relative flex flex-col gap-0.5 rounded-xl border border-l-4 border-line bg-surface p-1.5 text-sm transition duration-150 ${
        STAGE_STYLES[card.stage].leftBorder
      } ${
        overlay
          ? 'rotate-1 shadow-xl ring-2 ring-focus'
          : 'shadow-sm hover:shadow-md motion-safe:hover:-translate-y-0.5'
      }`}
    >
      <div className="flex min-w-0 items-center">
        <button
          type="button"
          onClick={onOpen}
          aria-label={
            card.ai_score === null
              ? b.openCard(card.candidate_name, card.job_title)
              : `${b.openCard(card.candidate_name, card.job_title)}, ${t.ai.badgeLabel(card.ai_score)}`
          }
          aria-describedby={cvId}
          data-open-card
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left"
          tabIndex={overlay ? -1 : undefined}
        >
          <Avatar name={card.candidate_name} />
          {/* En rad per text så att alla kort blir lika höga; hela texten finns som verktygstips. */}
          <span className="min-w-0">
            <span title={card.candidate_name} className="block truncate font-semibold">
              {card.candidate_name}
            </span>
            <span title={card.job_title} className="block truncate text-xs text-fg-muted">
              {card.job_title}
            </span>
          </span>
        </button>
      </div>
      {/* Andra raden: dragreglage, CV- och AI-märken och flyttknappar, så att namnet får hela första raden
          även när sex kolumner delar på en bärbar skärm. */}
      <div className="flex items-center gap-1">
        {handle}
        {/* Om kandidaten har CV: ikon, text och färg (inte bara färg); läses upp som kortets beskrivning.
            Kortet är relative, så att den dolda texten (sr-only) stannar i tavlans scrollyta och inte breddar sidan. */}
        {/* CV-status för skärmläsare finns alltid, som kortets beskrivning. */}
        <span id={cvId} className="sr-only">
          {card.has_cv ? b.hasCv : b.noCv}
        </span>
        {/* Ett bedömt CV visas bara med AI-märket (bedömning kräver CV), så att raden får plats i en smal kolumn. */}
        {!(card.has_cv && card.ai_score !== null) && (
          <span
            aria-hidden="true"
            className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
              card.has_cv ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'
            }`}
          >
            <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3">
              <path d={card.has_cv ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'} />
            </svg>
            <span>{b.cvBadge}</span>
          </span>
        )}
        {card.ai_score !== null && (
          // Betyget ingår redan i kortknappens namn för skärmläsare. Omvända färger (mörkt i ljust läge,
          // ljust i mörkt) och samma ikon som AI-knappen, så att AI-förslaget syns direkt på tavlan.
          <span
            aria-hidden="true"
            data-ai-badge
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-fg px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-surface shadow-sm"
          >
            <svg width="11" height="11" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2l1.6 4.4L16 8l-4.4 1.6L10 14l-1.6-4.4L4 8l4.4-1.6zM15.5 12.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
            </svg>
            <span>{t.ai.badge(card.ai_score)}</span>
          </span>
        )}
        {actions && <div className="ml-auto flex shrink-0">{actions}</div>}
      </div>
    </div>
  )
}
