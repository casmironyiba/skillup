import { IChapter, ISection } from "@/types/user";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

// interface InitialStateTypes {
//   courseEditor: {
//     // sections: ISection[];
//     chapters: IChapter[];
//     isChapterModalOpen: boolean;
//     isSectionModalOpen: boolean;
//     selectedSectionIndex: number | null;
//     selectedChapterIndex: number | null;
//   };
interface CourseEditorState {
  chapters: IChapter[];
  isChapterModalOpen: boolean;
  isSectionModalOpen: boolean;
  selectedChapterIndex: number | null;
  selectedSectionIndex: number | null;
}

interface InitialStateTypes {
  courseEditor: CourseEditorState;
  // ...keep any other state you already have here
}
const initialState: InitialStateTypes = {
  courseEditor: {
    chapters: [],
    isChapterModalOpen: false,
    isSectionModalOpen: false,
    selectedChapterIndex: null,
    selectedSectionIndex: null,
  },
}

// const initialState: InitialStateTypes = {
//   courseEditor: {
//     sections: [],
//     isChapterModalOpen: false,
//     isSectionModalOpen: false,
//     selectedSectionIndex: null,
//     selectedChapterIndex: null,
//   },
// };

export const globalSlice = createSlice({
  name: "global",
  initialState,
  reducers: {
    // ...keep your other reducers

    // ----- Chapters (top level) -----
    setChapters: (state, action: PayloadAction<IChapter[]>) => {
      state.courseEditor.chapters = action.payload;
    },
    addChapter: (state, action: PayloadAction<IChapter>) => {
      state.courseEditor.chapters.push(action.payload);
    },
    editChapter: (state, action: PayloadAction<{ index: number; chapter: IChapter }>) => {
      state.courseEditor.chapters[action.payload.index] = action.payload.chapter;
    },
    deleteChapter: (state, action: PayloadAction<number>) => {
      state.courseEditor.chapters.splice(action.payload, 1);
    },
    openChapterModal: (state, action: PayloadAction<{ chapterIndex: number | null }>) => {
      state.courseEditor.isChapterModalOpen = true;
      state.courseEditor.selectedChapterIndex = action.payload.chapterIndex;
    },
    closeChapterModal: (state) => {
      state.courseEditor.isChapterModalOpen = false;
      state.courseEditor.selectedChapterIndex = null;
    },

    // ----- Sections (inside a chapter) -----
    addSection: (state, action: PayloadAction<{ chapterIndex: number; section: ISection }>) => {
      const { chapterIndex, section } = action.payload;
      const chapter = state.courseEditor.chapters[chapterIndex];
      if (!chapter) return;
      chapter.sections = [...(chapter.sections ?? []), section];
    },
    editSection: (
      state,
      action: PayloadAction<{ chapterIndex: number; sectionIndex: number; section: ISection }>
    ) => {
      const { chapterIndex, sectionIndex, section } = action.payload;
      const chapter = state.courseEditor.chapters[chapterIndex];
      if (chapter?.sections?.[sectionIndex]) chapter.sections[sectionIndex] = section;
    },
    deleteSection: (state, action: PayloadAction<{ chapterIndex: number; sectionIndex: number }>) => {
      state.courseEditor.chapters[action.payload.chapterIndex]?.sections?.splice(
        action.payload.sectionIndex,
        1
      );
    },
    openSectionModal: (
      state,
      action: PayloadAction<{ chapterIndex: number; sectionIndex: number | null }>
    ) => {
      state.courseEditor.isSectionModalOpen = true;
      state.courseEditor.selectedChapterIndex = action.payload.chapterIndex;
      state.courseEditor.selectedSectionIndex = action.payload.sectionIndex;
    },
    closeSectionModal: (state) => {
      state.courseEditor.isSectionModalOpen = false;
      state.courseEditor.selectedChapterIndex = null;
      state.courseEditor.selectedSectionIndex = null;
    },
  },
});
export const {
  // ...your other actions
  setChapters,
  addChapter,
  editChapter,
  deleteChapter,
  openChapterModal,
  closeChapterModal,
  addSection,
  editSection,
  deleteSection,
  openSectionModal,
  closeSectionModal,
} = globalSlice.actions;

export default globalSlice.reducer;
// export const {
//   setSections,
//   openChapterModal,
//   closeChapterModal,
//   openSectionModal,
//   closeSectionModal,
//   addSection,
//   editSection,
//   deleteSection,
//   addChapter,
//   editChapter,
//   deleteChapter,
// } = globalSlice.actions;
//
// export default globalSlice.reducer;
