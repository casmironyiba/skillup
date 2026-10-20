'use client'

import { useId, useState } from 'react'
import { ChevronDown, Clock } from 'lucide-react'
import { formatDuration, getCourseStats, plural } from '@/lib/courseStats'
import { ICourse } from '@/types/user'

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8B6DFF]'

export default function Curriculum({
  chapters,
  compact = false,
}: {
  chapters?: ICourse['chapters']
  /** Hides section descriptions, for the narrow side panel */
  compact?: boolean
}) {
  const baseId = useId()
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]))

  if (!chapters?.length) {
    return <p className="text-sm text-[#8D98C4]">The curriculum for this course hasn&apos;t been published yet.</p>
  }

  const stats = getCourseStats({ chapters })
  const allOpen = open.size === chapters.length

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-[13px] text-[#8D98C4]">
        <p>
          {plural(stats.chapters, 'chapter')}, {plural(stats.sections, 'section')}
          {stats.seconds > 0 && `, ${formatDuration(stats.seconds)} total`}
        </p>
        {chapters.length > 1 && (
          <button
            type="button"
            onClick={() => setOpen(allOpen ? new Set() : new Set(chapters.map((_, i) => i)))}
            className={`shrink-0 rounded px-1 font-medium text-[#9C86FF] transition-colors hover:text-[#B8A8FF] ${focusRing}`}
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        )}
      </div>

      <div className="divide-y divide-[#1C2650] overflow-hidden rounded-xl border border-[#243056] bg-[#10172F]">
        {chapters.map((chapter, i) => {
          const isOpen = open.has(i)
          const panelId = `${baseId}-${i}`
          const sections = chapter.sections ?? []
          return (
            <div key={chapter.id ?? i}>
              <h3>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#151D3D] ${focusRing}`}
                >
                  <ChevronDown
                    aria-hidden
                    className={`h-4 w-4 shrink-0 text-[#7F8BB8] transition-transform duration-200 motion-reduce:transition-none ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#F2F4FF]">{chapter.title}</span>
                  <span className="shrink-0 text-xs text-[#8D98C4]">{plural(sections.length, 'section')}</span>
                </button>
              </h3>

              <div
                id={panelId}
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${
                  isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
              >
                <div className="overflow-hidden">
                  <ul className="space-y-1 border-t border-[#1C2650] bg-[#0E1433] px-4 py-3">
                    {chapter.description && !compact && (
                      <li className="pb-2 text-[13px] leading-relaxed text-[#8D98C4]">{chapter.description}</li>
                    )}
                    {sections.map((section) => (
                      <li key={section.id} className="flex items-start gap-3 py-1.5">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3A4780]" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-[#E8ECFF]">{section.title}</p>
                          {section.description && !compact && (
                            <p className="mt-0.5 text-[13px] leading-relaxed text-[#8D98C4]">{section.description}</p>
                          )}
                        </div>
                        {!!section.duration && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#7F8BB8]">
                            <Clock aria-hidden className="h-3 w-3" />
                            {formatDuration(section.duration)}
                          </span>
                        )}
                      </li>
                    ))}
                    {sections.length === 0 && <li className="py-1 text-[13px] text-[#8D98C4]">No sections yet.</li>}
                  </ul>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
