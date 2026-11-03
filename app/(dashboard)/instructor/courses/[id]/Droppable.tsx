"use client";

import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Trash2, Edit, Plus, GripVertical } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/state/redux";
import {
  setChapters,
  deleteChapter,
  deleteSection,
  openChapterModal,
  openSectionModal,
} from "@/state";
import { IChapter, ISection } from "@/types/user";

const SECTION_DROP_PREFIX = "sections:";

const renumber = <T extends { order: number }>(items: T[]) =>
  items.map((item, i) => ({ ...item, order: i + 1 }));

export default function DroppableComponent() {
  const dispatch = useAppDispatch();
  const { chapters } = useAppSelector((state) => state.global.courseEditor);

  const handleDragEnd = (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    // Reordering chapters
    if (type === "CHAPTER") {
      const next = [...chapters];
      const [moved] = next.splice(source.index, 1);
      next.splice(destination.index, 0, moved);
      dispatch(setChapters(renumber(next)));
      return;
    }

    // Moving a section (inside a chapter, or into another chapter)
    const fromIndex = chapters.findIndex((c: IChapter) => `${SECTION_DROP_PREFIX}${c.id}` === source.droppableId);
    const toIndex = chapters.findIndex((c: IChapter) => `${SECTION_DROP_PREFIX}${c.id}` === destination.droppableId);
    if (fromIndex < 0 || toIndex < 0) return;

    const next = chapters.map((c: IChapter) => ({ ...c, sections: [...(c.sections ?? [])] }));
    const [moved] = next[fromIndex].sections.splice(source.index, 1);
    next[toIndex].sections.splice(destination.index, 0, moved);
    next[fromIndex].sections = renumber(next[fromIndex].sections);
    next[toIndex].sections = renumber(next[toIndex].sections);
    dispatch(setChapters(next));
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="chapters" type="CHAPTER">
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps}>
            {chapters.map((chapter: IChapter, chapterIndex: number) => (
              <Draggable key={chapter.id} draggableId={chapter.id} index={chapterIndex}>
                {(chapterDrag) => (
                  <div
                    ref={chapterDrag.innerRef}
                    {...chapterDrag.draggableProps}
                    className={`droppable-section ${
                      chapterIndex % 2 === 0 ? "droppable-section--even" : "droppable-section--odd"
                    }`}
                  >
                    <ChapterHeader
                      chapter={chapter}
                      chapterIndex={chapterIndex}
                      dragHandleProps={chapterDrag.dragHandleProps}
                    />

                    <Droppable droppableId={`${SECTION_DROP_PREFIX}${chapter.id}`} type="SECTION">
                      {(sectionsDrop) => (
                        <div ref={sectionsDrop.innerRef} {...sectionsDrop.droppableProps}>
                          {(chapter.sections ?? []).map((section: ISection, sectionIndex: number) => (
                            <Draggable key={section.id} draggableId={section.id} index={sectionIndex}>
                              {(sectionDrag) => (
                                <SectionItem
                                  section={section}
                                  sectionIndex={sectionIndex}
                                  chapterIndex={chapterIndex}
                                  draggableProvider={sectionDrag}
                                />
                              )}
                            </Draggable>
                          ))}
                          {sectionsDrop.placeholder}
                        </div>
                      )}
                    </Droppable>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => dispatch(openSectionModal({ chapterIndex, sectionIndex: null }))}
                      className="add-chapter-button group"
                    >
                      <Plus className="add-chapter-button__icon" />
                      <span className="add-chapter-button__text">Add Section</span>
                    </Button>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}

const ChapterHeader = ({
  chapter,
  chapterIndex,
  dragHandleProps,
}: {
  chapter: IChapter;
  chapterIndex: number;
  dragHandleProps: any;
}) => {
  const dispatch = useAppDispatch();

  return (
    <div className="droppable-section__header" {...dragHandleProps}>
      <div className="droppable-section__title-wrapper">
        <div className="droppable-section__title-container">
          <div className="droppable-section__title">
            <GripVertical className="h-6 w-6 mb-1" />
            <h3 className="text-lg font-medium">{chapter.title}</h3>
          </div>
          <div className="droppable-chapter__actions">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="p-0"
              onClick={() => dispatch(openChapterModal({ chapterIndex }))}
            >
              <Edit className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="p-0"
              onClick={() => {
                if (window.confirm("Delete this chapter with all its sections and lessons?")) {
                  dispatch(deleteChapter(chapterIndex));
                }
              }}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          </div>
        </div>
        {chapter.description && (
          <p className="droppable-section__description">{chapter.description}</p>
        )}
      </div>
    </div>
  );
};

const SectionItem = ({
  section,
  sectionIndex,
  chapterIndex,
  draggableProvider,
}: {
  section: ISection;
  sectionIndex: number;
  chapterIndex: number;
  draggableProvider: any;
}) => {
  const dispatch = useAppDispatch();
  const lessons = section.learningMaterials?.length ?? 0;

  return (
    <div
      ref={draggableProvider.innerRef}
      {...draggableProvider.draggableProps}
      {...draggableProvider.dragHandleProps}
      className={`droppable-chapter ${
        sectionIndex % 2 === 1 ? "droppable-chapter--odd" : "droppable-chapter--even"
      }`}
    >
      <div className="droppable-chapter__title">
        <GripVertical className="h-4 w-4 mb-[2px]" />
        <p className="text-sm">
          {`${sectionIndex + 1}. ${section.title}`}
          <span className="ml-2 text-xs opacity-60">
            {lessons} {lessons === 1 ? "lesson" : "lessons"}
          </span>
        </p>
      </div>
      <div className="droppable-chapter__actions">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="droppable-chapter__button"
          onClick={() => dispatch(openSectionModal({ chapterIndex, sectionIndex }))}
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="droppable-chapter__button"
          onClick={() => dispatch(deleteSection({ chapterIndex, sectionIndex }))}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
