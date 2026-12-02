import type { IChapter } from '@/types/user'

// Saved chapters, sections and materials come back from MongoDB with `_id`, but the course editor keys
// everything by a string `id`. This gives every node an `id` (taken from `_id` when there is one).
// It has no browser-only code, so the API routes can use it too.

type Raw = Record<string, unknown>

const asList = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : [])
const idOf = (node: Raw, fallback: string) => String(node._id ?? node.id ?? fallback)

export function toClientChapters(raw: unknown): IChapter[] {
  return asList(raw).map((chapter, ci) => {
    const { _id: _c, ...c } = chapter
    return {
      ...c,
      id: idOf(chapter, `chapter-${ci}`),
      sections: asList(chapter.sections).map((section, si) => {
        const { _id: _s, ...s } = section
        return {
          ...s,
          id: idOf(section, `chapter-${ci}-section-${si}`),
          learningMaterials: asList(section.learningMaterials).map((material, mi) => {
            const { _id: _m, ...m } = material
            return { ...m, id: idOf(material, `chapter-${ci}-section-${si}-material-${mi}`) }
          }),
        }
      }),
    }
  }) as unknown as IChapter[]
}
