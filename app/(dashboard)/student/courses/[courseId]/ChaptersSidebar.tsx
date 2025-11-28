'use client'

import { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  CheckCircle,
  Trophy,
} from "lucide-react";
import { useRouter } from "next/navigation";
import useSidebar from "@/hooks/useSidebar";
import { Loading } from "@/components/ui/loader";
import  useCourseProgressData  from "@/hooks/courses/useCourseProgressData";
import { cn } from "@/lib/utils";
import { IChapter, ISection, ILearningMaterial, IChapterProgress, ISectionProgress } from "@/types/user";

const ChaptersSidebar = () => {
  const router = useRouter();
  const { setOpen } = useSidebar();
  const [expandedChapters, setExpandedChapters] = useState<string[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  const {
    user,
    course,
    userProgress,
    currentMaterialId, // Assuming this replaces chapterId
    courseId,
    isLoading,
    updateSectionProgress,
  } = useCourseProgressData();

  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <Loading />;
  if (!user) return <div>Please sign in to view course progress.</div>;
  if (!course || !userProgress) return <div>Error loading course content</div>;

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId]
    );
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleMaterialClick = (chapterId: string, sectionId: string, materialId: string) => {
    router.push(`/user/courses/${courseId}/chapters/${chapterId}/sections/${sectionId}/materials/${materialId}`, {
      scroll: false,
    });
  };

  return (
    <div ref={sidebarRef} className="chapters-sidebar">
      <div className="chapters-sidebar__header">
        <h2 className="chapters-sidebar__title">{course.title}</h2>
        <hr className="chapters-sidebar__divider" />
      </div>

      {course.chapters?.map((chapter: IChapter, chapterIndex: number) => (
        <Chapter
          key={chapter.id}
          chapter={chapter}
          chapterIndex={chapterIndex}
          chapterProgress={userProgress.chapters.find(
            (cp: IChapterProgress) => cp.chapterId === chapter.id
          )}
          currentMaterialId={currentMaterialId as string}
          courseId={courseId as string}
          expandedChapters={expandedChapters}
          expandedSections={expandedSections}
          toggleChapter={toggleChapter}
          toggleSection={toggleSection}
          handleMaterialClick={handleMaterialClick}
          updateSectionProgress={updateSectionProgress}
        />
      ))}
    </div>
  );
};

const Chapter = ({
  chapter,
  chapterIndex,
  chapterProgress,
  currentMaterialId,
  courseId,
  expandedChapters,
  expandedSections,
  toggleChapter,
  toggleSection,
  handleMaterialClick,
  updateSectionProgress,
}: {
  chapter: IChapter;
  chapterIndex: number;
  chapterProgress?: IChapterProgress;
  currentMaterialId: string;
  courseId: string;
  expandedChapters: string[];
  expandedSections: string[];
  toggleChapter: (chapterId: string) => void;
  toggleSection: (sectionId: string) => void;
  handleMaterialClick: (chapterId: string, sectionId: string, materialId: string) => void;
  updateSectionProgress: (
    chapterId: string,
    sectionId: string,
    completed: boolean
  ) => void;
}) => {
  const isChapterExpanded = expandedChapters.includes(chapter.id);
  const completedSections = chapterProgress?.sections.filter(sp => sp.completed).length || 0;
  const totalSections = chapter.sections.length;

  return (
    <div className="chapters-sidebar__chapter-container">
      <div
        onClick={() => toggleChapter(chapter.id)}
        className="chapters-sidebar__chapter-header"
      >
        <div className="chapters-sidebar__chapter-title-wrapper">
          <p className="chapters-sidebar__chapter-number">
            Chapter {chapterIndex + 1}
          </p>
          {isChapterExpanded ? (
            <ChevronUp className="chapters-sidebar__chevron" />
          ) : (
            <ChevronDown className="chapters-sidebar__chevron" />
          )}
        </div>
        <h3 className="chapters-sidebar__chapter-title">{chapter.title}</h3>
        <p className="chapters-sidebar__progress-text">
          {completedSections}/{totalSections} sections completed
        </p>
      </div>
      <hr className="chapters-sidebar__divider" />

      {isChapterExpanded && (
        <div className="chapters-sidebar__chapter-content">
          {chapter.sections.map((section: ISection, sectionIndex: number) => (
            <Section
              key={section.id}
              section={section}
              sectionIndex={sectionIndex}
              chapterId={chapter.id}
              sectionProgress={chapterProgress?.sections.find(
                (sp: ISectionProgress) => sp.sectionId === section.id
              )}
              currentMaterialId={currentMaterialId}
              courseId={courseId}
              expandedSections={expandedSections}
              toggleSection={toggleSection}
              handleMaterialClick={handleMaterialClick}
              updateSectionProgress={updateSectionProgress}
            />
          ))}
        </div>
      )}
      <hr className="chapters-sidebar__divider" />
    </div>
  );
};

const Section = ({
  section,
  sectionIndex,
  chapterId,
  sectionProgress,
  currentMaterialId,
  courseId,
  expandedSections,
  toggleSection,
  handleMaterialClick,
  updateSectionProgress,
}: {
  section: ISection;
  sectionIndex: number;
  chapterId: string;
  sectionProgress?: ISectionProgress;
  currentMaterialId: string;
  courseId: string;
  expandedSections: string[];
  toggleSection: (sectionId: string) => void;
  handleMaterialClick: (chapterId: string, sectionId: string, materialId: string) => void;
  updateSectionProgress: (
    chapterId: string,
    sectionId: string,
    completed: boolean
  ) => void;
}) => {
  const isExpanded = expandedSections.includes(section.id);
  const totalMaterials = section.learningMaterials.length;
  const isCompleted = sectionProgress?.completed || false;

  return (
    <div className="chapters-sidebar__section">
      <div
        onClick={() => toggleSection(section.id)}
        className="chapters-sidebar__section-header"
      >
        <div className="chapters-sidebar__section-title-wrapper">
          <p className="chapters-sidebar__section-number">
            Section {sectionIndex + 1}
          </p>
          {isExpanded ? (
            <ChevronUp className="chapters-sidebar__chevron" />
          ) : (
            <ChevronDown className="chapters-sidebar__chevron" />
          )}
        </div>
        <h4 className="chapters-sidebar__section-title">{section.title}</h4>
      </div>
      <hr className="chapters-sidebar__divider" />

      {isExpanded && (
        <div className="chapters-sidebar__section-content">
          <ProgressVisuals
            section={section}
            sectionProgress={sectionProgress}
            totalMaterials={totalMaterials}
            isCompleted={isCompleted}
          />
          <LearningMaterialsList
            section={section}
            chapterId={chapterId}
            sectionProgress={sectionProgress}
            currentMaterialId={currentMaterialId}
            courseId={courseId}
            handleMaterialClick={handleMaterialClick}
            updateSectionProgress={updateSectionProgress}
          />
        </div>
      )}
      <hr className="chapters-sidebar__divider" />
    </div>
  );
};

const ProgressVisuals = ({
  section,
  sectionProgress,
  totalMaterials,
  isCompleted,
}: {
  section: ISection;
  sectionProgress?: ISectionProgress;
  totalMaterials: number;
  isCompleted: boolean;
}) => {
  return (
    <>
      <div className="chapters-sidebar__progress">
        <div className="chapters-sidebar__progress-bars">
          {section.learningMaterials.map((lm: ILearningMaterial) => (
            <div
              key={lm.id}
              className={cn(
                "chapters-sidebar__progress-bar",
                isCompleted && "chapters-sidebar__progress-bar--completed"
              )}
            />
          ))}
        </div>
        <div className="chapters-sidebar__trophy">
          <Trophy className="chapters-sidebar__trophy-icon" />
        </div>
      </div>
      <p className="chapters-sidebar__progress-text">
        {isCompleted ? totalMaterials : 0}/{totalMaterials} COMPLETED
      </p>
    </>
  );
};

const LearningMaterialsList = ({
  section,
  chapterId,
  sectionProgress,
  currentMaterialId,
  courseId,
  handleMaterialClick,
  updateSectionProgress,
}: {
  section: ISection;
  chapterId: string;
  sectionProgress?: ISectionProgress;
  currentMaterialId: string;
  courseId: string;
  handleMaterialClick: (chapterId: string, sectionId: string, materialId: string) => void;
  updateSectionProgress: (
    chapterId: string,
    sectionId: string,
    completed: boolean
  ) => void;
}) => {
  return (
    <ul className="chapters-sidebar__materials">
      {section.learningMaterials.map((lm: ILearningMaterial, index: number) => (
        <LearningMaterial
          key={lm.id}
          material={lm}
          index={index}
          chapterId={chapterId}
          sectionId={section.id}
          sectionProgress={sectionProgress}
          currentMaterialId={currentMaterialId}
          courseId={courseId}
          handleMaterialClick={handleMaterialClick}
          updateSectionProgress={updateSectionProgress}
        />
      ))}
    </ul>
  );
};

const LearningMaterial = ({
  material,
  index,
  chapterId,
  sectionId,
  sectionProgress,
  currentMaterialId,
  courseId,
  handleMaterialClick,
  updateSectionProgress,
}: {
  material: ILearningMaterial;
  index: number;
  chapterId: string;
  sectionId: string;
  sectionProgress?: ISectionProgress;
  currentMaterialId: string;
  courseId: string;
  handleMaterialClick: (chapterId: string, sectionId: string, materialId: string) => void;
  updateSectionProgress: (
    chapterId: string,
    sectionId: string,
    completed: boolean
  ) => void;
}) => {
  const isCompleted = sectionProgress?.completed || false;
  const isCurrent = currentMaterialId === material.id;

  const handleToggleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateSectionProgress(chapterId, sectionId, !isCompleted);
  };

  return (
    <li
      className={cn("chapters-sidebar__material", {
        "chapters-sidebar__material--current": isCurrent,
      })}
      onClick={() => handleMaterialClick(chapterId, sectionId, material.id)}
    >
      {isCompleted ? (
        <div
          className="chapters-sidebar__material-check"
          onClick={handleToggleComplete}
          title="Toggle completion status"
        >
          <CheckCircle className="chapters-sidebar__check-icon" />
        </div>
      ) : (
        <div
          className={cn("chapters-sidebar__material-number", {
            "chapters-sidebar__material-number--current": isCurrent,
          })}
        >
          {index + 1}
        </div>
      )}

      <span
        className={cn("chapters-sidebar__material-title", {
          "chapters-sidebar__material-title--completed": isCompleted,
          "chapters-sidebar__material-title--current": isCurrent,
        })}
      >
        {material.title}
      </span>

      {material.type === "document" && (
        <FileText className="chapters-sidebar__material-icon" />
      )}
    </li>
  );
};

export default ChaptersSidebar;
// import { useState, useEffect, useRef } from "react";
// import {
//   ChevronDown,
//   ChevronUp,
//   FileText,
//   CheckCircle,
//   Trophy,
// } from "lucide-react";
// import { useRouter } from "next/navigation";
// import { cn } from "@/lib/utils";
// import { useSidebar } from "@/components/ui/sidebar";
// import Loading from "@/components/Loading";
// import { useCourseProgressData } from "@/hooks/course";
// import { ISection, ILearningMaterial } from "@/types/course"; // adjust import path
//
// const ChaptersSidebar = () => {
//   const router = useRouter();
//   const { setOpen } = useSidebar();
//   const [expandedSections, setExpandedSections] = useState<string[]>([]);
//
//   const {
//     user,
//     course,
//     userProgress,
//     chapterId,
//     courseId,
//     isLoading,
//     updateChapterProgress,
//   } = useCourseProgressData();
//
//   const sidebarRef = useRef<HTMLDivElement>(null);
//
//   useEffect(() => {
//     setOpen(false);
//   }, []); // eslint-disable-line react-hooks/exhaustive-deps
//
//   if (isLoading) return <Loading />;
//   if (!user) return <div>Please sign in to view course progress.</div>;
//   if (!course || !userProgress) return <div>Error loading course content</div>;
//
//   const toggleSection = (sectionId: string) => {
//     setExpandedSections((prevSections) =>
//       prevSections.includes(sectionId)
//         ? prevSections.filter((id) => id !== sectionId)
//         : [...prevSections, sectionId]
//     );
//   };
//
//   const handleChapterClick = (sectionId: string, materialId: string) => {
//     router.push(`/user/courses/${courseId}/chapters/${materialId}`, {
//       scroll: false,
//     });
//   };
//
//   return (
//     <div ref={sidebarRef} className="chapters-sidebar">
//       <div className="chapters-sidebar__header">
//         <h2 className="chapters-sidebar__title">{course.title}</h2>
//         <hr className="chapters-sidebar__divider" />
//       </div>
//       {course.sections.map((section: ISection, index: number) => (
//         <Section
//           key={section.id}
//           section={section}
//           index={index}
//           sectionProgress={userProgress.sections.find(
//             (s: any) => s.sectionId === section.id
//           )}
//           chapterId={chapterId as string}
//           courseId={courseId as string}
//           expandedSections={expandedSections}
//           toggleSection={toggleSection}
//           handleChapterClick={handleChapterClick}
//           updateChapterProgress={updateChapterProgress}
//         />
//       ))}
//     </div>
//   );
// };
//
// const Section = ({
//   section,
//   index,
//   sectionProgress,
//   chapterId,
//   courseId,
//   expandedSections,
//   toggleSection,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   section: ISection;
//   index: number;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   expandedSections: string[];
//   toggleSection: (sectionId: string) => void;
//   handleChapterClick: (sectionId: string, materialId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     materialId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   const completedMaterials =
//     sectionProgress?.learningMaterials.filter((lm: any) => lm.completed).length || 0;
//   const totalMaterials = section.learningMaterials.length;
//   const isExpanded = expandedSections.includes(section.id);
//
//   return (
//     <div className="chapters-sidebar__section">
//       <div
//         onClick={() => toggleSection(section.id)}
//         className="chapters-sidebar__section-header"
//       >
//         <div className="chapters-sidebar__section-title-wrapper">
//           <p className="chapters-sidebar__section-number">
//             Section 0{index + 1}
//           </p>
//           {isExpanded ? (
//             <ChevronUp className="chapters-sidebar__chevron" />
//           ) : (
//             <ChevronDown className="chapters-sidebar__chevron" />
//           )}
//         </div>
//         <h3 className="chapters-sidebar__section-title">{section.title}</h3>
//       </div>
//       <hr className="chapters-sidebar__divider" />
//
//       {isExpanded && (
//         <div className="chapters-sidebar__section-content">
//           <ProgressVisuals
//             section={section}
//             sectionProgress={sectionProgress}
//             completedMaterials={completedMaterials}
//             totalMaterials={totalMaterials}
//           />
//           <ChaptersList
//             section={section}
//             sectionProgress={sectionProgress}
//             chapterId={chapterId}
//             courseId={courseId}
//             handleChapterClick={handleChapterClick}
//             updateChapterProgress={updateChapterProgress}
//           />
//         </div>
//       )}
//       <hr className="chapters-sidebar__divider" />
//     </div>
//   );
// };
//
// const ProgressVisuals = ({
//   section,
//   sectionProgress,
//   completedMaterials,
//   totalMaterials,
// }: {
//   section: ISection;
//   sectionProgress: any;
//   completedMaterials: number;
//   totalMaterials: number;
// }) => {
//   return (
//     <>
//       <div className="chapters-sidebar__progress">
//         <div className="chapters-sidebar__progress-bars">
//           {section.learningMaterials.map((lm: ILearningMaterial) => {
//             const isCompleted = sectionProgress?.learningMaterials.find(
//               (c: any) => c.id === lm.id
//             )?.completed;
//             return (
//               <div
//                 key={lm.id}
//                 className={cn(
//                   "chapters-sidebar__progress-bar",
//                   isCompleted && "chapters-sidebar__progress-bar--completed"
//                 )}
//               ></div>
//             );
//           })}
//         </div>
//         <div className="chapters-sidebar__trophy">
//           <Trophy className="chapters-sidebar__trophy-icon" />
//         </div>
//       </div>
//       <p className="chapters-sidebar__progress-text">
//         {completedMaterials}/{totalMaterials} COMPLETED
//       </p>
//     </>
//   );
// };
//
// const ChaptersList = ({
//   section,
//   sectionProgress,
//   chapterId,
//   courseId,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   section: ISection;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   handleChapterClick: (sectionId: string, materialId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     materialId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   return (
//     <ul className="chapters-sidebar__chapters">
//       {section.learningMaterials.map((lm: ILearningMaterial, index: number) => (
//         <Chapter
//           key={lm.id}
//           material={lm}
//           index={index}
//           sectionId={section.id}
//           sectionProgress={sectionProgress}
//           chapterId={chapterId}
//           courseId={courseId}
//           handleChapterClick={handleChapterClick}
//           updateChapterProgress={updateChapterProgress}
//         />
//       ))}
//     </ul>
//   );
// };
//
// const Chapter = ({
//   material,
//   index,
//   sectionId,
//   sectionProgress,
//   chapterId,
//   courseId,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   material: ILearningMaterial;
//   index: number;
//   sectionId: string;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   handleChapterClick: (sectionId: string, materialId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     materialId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   const materialProgress = sectionProgress?.learningMaterials.find(
//     (c: any) => c.id === material.id
//   );
//   const isCompleted = materialProgress?.completed;
//   const isCurrent = chapterId === material.id;
//
//   const handleToggleComplete = (e: React.MouseEvent) => {
//     e.stopPropagation();
//     updateChapterProgress(sectionId, material.id, !isCompleted);
//   };
//
//   return (
//     <li
//       className={cn("chapters-sidebar__chapter", {
//         "chapters-sidebar__chapter--current": isCurrent,
//       })}
//       onClick={() => handleChapterClick(sectionId, material.id)}
//     >
//       {isCompleted ? (
//         <div
//           className="chapters-sidebar__chapter-check"
//           onClick={handleToggleComplete}
//           title="Toggle completion status"
//         >
//           <CheckCircle className="chapters-sidebar__check-icon" />
//         </div>
//       ) : (
//         <div
//           className={cn("chapters-sidebar__chapter-number", {
//             "chapters-sidebar__chapter-number--current": isCurrent,
//           })}
//         >
//           {index + 1}
//         </div>
//       )}
//       <span
//         className={cn("chapters-sidebar__chapter-title", {
//           "chapters-sidebar__chapter-title--completed": isCompleted,
//           "chapters-sidebar__chapter-title--current": isCurrent,
//         })}
//       >
//         {material.title}
//       </span>
//       {material.type === "document" && (
//         <FileText className="chapters-sidebar__text-icon" />
//       )}
//     </li>
//   );
// };
//
// export default ChaptersSidebar;
//

// import { useState, useEffect, useRef } from "react";
// import {
//   ChevronDown,
//   ChevronUp,
//   FileText,
//   CheckCircle,
//   Trophy,
// } from "lucide-react";
// import { useRouter } from "next/navigation";
// import { cn } from "@/lib/utils";
// import { useSidebar } from "@/components/ui/sidebar";
// import Loading from "@/components/Loading";
// import { useCourseProgressData } from "@/hooks/useCourseProgressData";
//
// const ChaptersSidebar = () => {
//   const router = useRouter();
//   const { setOpen } = useSidebar();
//   const [expandedSections, setExpandedSections] = useState<string[]>([]);
//
//   const {
//     user,
//     course,
//     userProgress,
//     chapterId,
//     courseId,
//     isLoading,
//     updateChapterProgress,
//   } = useCourseProgressData();
//
//   const sidebarRef = useRef<HTMLDivElement>(null);
//
//   useEffect(() => {
//     setOpen(false);
//   }, []); // eslint-disable-line react-hooks/exhaustive-deps
//
//   if (isLoading) return <Loading />;
//   if (!user) return <div>Please sign in to view course progress.</div>;
//   if (!course || !userProgress) return <div>Error loading course content</div>;
//
//   const toggleSection = (sectionTitle: string) => {
//     setExpandedSections((prevSections) =>
//       prevSections.includes(sectionTitle)
//         ? prevSections.filter((title) => title !== sectionTitle)
//         : [...prevSections, sectionTitle]
//     );
//   };
//
//   const handleChapterClick = (sectionId: string, chapterId: string) => {
//     router.push(`/user/courses/${courseId}/chapters/${chapterId}`, {
//       scroll: false,
//     });
//   };
//
//   return (
//     <div ref={sidebarRef} className="chapters-sidebar">
//       <div className="chapters-sidebar__header">
//         <h2 className="chapters-sidebar__title">{course.title}</h2>
//         <hr className="chapters-sidebar__divider" />
//       </div>
//       {course.sections.map((section, index) => (
//         <Section
//           key={section.sectionId}
//           section={section}
//           index={index}
//           sectionProgress={userProgress.sections.find(
//             (s) => s.sectionId === section.sectionId
//           )}
//           chapterId={chapterId as string}
//           courseId={courseId as string}
//           expandedSections={expandedSections}
//           toggleSection={toggleSection}
//           handleChapterClick={handleChapterClick}
//           updateChapterProgress={updateChapterProgress}
//         />
//       ))}
//     </div>
//   );
// };
//
// const Section = ({
//   section,
//   index,
//   sectionProgress,
//   chapterId,
//   courseId,
//   expandedSections,
//   toggleSection,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   section: any;
//   index: number;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   expandedSections: string[];
//   toggleSection: (sectionTitle: string) => void;
//   handleChapterClick: (sectionId: string, chapterId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     chapterId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   const completedChapters =
//     sectionProgress?.chapters.filter((c: any) => c.completed).length || 0;
//   const totalChapters = section.chapters.length;
//   const isExpanded = expandedSections.includes(section.sectionTitle);
//
//   return (
//     <div className="chapters-sidebar__section">
//       <div
//         onClick={() => toggleSection(section.sectionTitle)}
//         className="chapters-sidebar__section-header"
//       >
//         <div className="chapters-sidebar__section-title-wrapper">
//           <p className="chapters-sidebar__section-number">
//             Section 0{index + 1}
//           </p>
//           {isExpanded ? (
//             <ChevronUp className="chapters-sidebar__chevron" />
//           ) : (
//             <ChevronDown className="chapters-sidebar__chevron" />
//           )}
//         </div>
//         <h3 className="chapters-sidebar__section-title">
//           {section.sectionTitle}
//         </h3>
//       </div>
//       <hr className="chapters-sidebar__divider" />
//
//       {isExpanded && (
//         <div className="chapters-sidebar__section-content">
//           <ProgressVisuals
//             section={section}
//             sectionProgress={sectionProgress}
//             completedChapters={completedChapters}
//             totalChapters={totalChapters}
//           />
//           <ChaptersList
//             section={section}
//             sectionProgress={sectionProgress}
//             chapterId={chapterId}
//             courseId={courseId}
//             handleChapterClick={handleChapterClick}
//             updateChapterProgress={updateChapterProgress}
//           />
//         </div>
//       )}
//       <hr className="chapters-sidebar__divider" />
//     </div>
//   );
// };
//
// const ProgressVisuals = ({
//   section,
//   sectionProgress,
//   completedChapters,
//   totalChapters,
// }: {
//   section: any;
//   sectionProgress: any;
//   completedChapters: number;
//   totalChapters: number;
// }) => {
//   return (
//     <>
//       <div className="chapters-sidebar__progress">
//         <div className="chapters-sidebar__progress-bars">
//           {section.chapters.map((chapter: any) => {
//             const isCompleted = sectionProgress?.chapters.find(
//               (c: any) => c.chapterId === chapter.chapterId
//             )?.completed;
//             return (
//               <div
//                 key={chapter.chapterId}
//                 className={cn(
//                   "chapters-sidebar__progress-bar",
//                   isCompleted && "chapters-sidebar__progress-bar--completed"
//                 )}
//               ></div>
//             );
//           })}
//         </div>
//         <div className="chapters-sidebar__trophy">
//           <Trophy className="chapters-sidebar__trophy-icon" />
//         </div>
//       </div>
//       <p className="chapters-sidebar__progress-text">
//         {completedChapters}/{totalChapters} COMPLETED
//       </p>
//     </>
//   );
// };
//
// const ChaptersList = ({
//   section,
//   sectionProgress,
//   chapterId,
//   courseId,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   section: any;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   handleChapterClick: (sectionId: string, chapterId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     chapterId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   return (
//     <ul className="chapters-sidebar__chapters">
//       {section.chapters.map((chapter: any, index: number) => (
//         <Chapter
//           key={chapter.chapterId}
//           chapter={chapter}
//           index={index}
//           sectionId={section.sectionId}
//           sectionProgress={sectionProgress}
//           chapterId={chapterId}
//           courseId={courseId}
//           handleChapterClick={handleChapterClick}
//           updateChapterProgress={updateChapterProgress}
//         />
//       ))}
//     </ul>
//   );
// };
//
// const Chapter = ({
//   chapter,
//   index,
//   sectionId,
//   sectionProgress,
//   chapterId,
//   courseId,
//   handleChapterClick,
//   updateChapterProgress,
// }: {
//   chapter: any;
//   index: number;
//   sectionId: string;
//   sectionProgress: any;
//   chapterId: string;
//   courseId: string;
//   handleChapterClick: (sectionId: string, chapterId: string) => void;
//   updateChapterProgress: (
//     sectionId: string,
//     chapterId: string,
//     completed: boolean
//   ) => void;
// }) => {
//   const chapterProgress = sectionProgress?.chapters.find(
//     (c: any) => c.chapterId === chapter.chapterId
//   );
//   const isCompleted = chapterProgress?.completed;
//   const isCurrentChapter = chapterId === chapter.chapterId;
//
//   const handleToggleComplete = (e: React.MouseEvent) => {
//     e.stopPropagation();
//
//     updateChapterProgress(sectionId, chapter.chapterId, !isCompleted);
//   };
//
//   return (
//     <li
//       className={cn("chapters-sidebar__chapter", {
//         "chapters-sidebar__chapter--current": isCurrentChapter,
//       })}
//       onClick={() => handleChapterClick(sectionId, chapter.chapterId)}
//     >
//       {isCompleted ? (
//         <div
//           className="chapters-sidebar__chapter-check"
//           onClick={handleToggleComplete}
//           title="Toggle completion status"
//         >
//           <CheckCircle className="chapters-sidebar__check-icon" />
//         </div>
//       ) : (
//         <div
//           className={cn("chapters-sidebar__chapter-number", {
//             "chapters-sidebar__chapter-number--current": isCurrentChapter,
//           })}
//         >
//           {index + 1}
//         </div>
//       )}
//       <span
//         className={cn("chapters-sidebar__chapter-title", {
//           "chapters-sidebar__chapter-title--completed": isCompleted,
//           "chapters-sidebar__chapter-title--current": isCurrentChapter,
//         })}
//       >
//         {chapter.title}
//       </span>
//       {chapter.type === "Text" && (
//         <FileText className="chapters-sidebar__text-icon" />
//       )}
//     </li>
//   );
// };
//
// export default ChaptersSidebar;
