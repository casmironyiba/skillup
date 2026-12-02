import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FileText } from "lucide-react";
import { IChapter } from "@/models/Course";
// import { IChapter, ISection } from "@/types/course";

// interface IAccordionSectionsProps {
//   sections: ISection[]
//   expandedSections?: string[]
//   onSectionToggle?: (sectionId: string) => void
// }

const AccordionSections = ({ chapters }: any) => {
  console.log(chapters);

  return (
    <Accordion type="multiple" className="w-full">
      {chapters?.map((chapter:IChapter) => (
        <AccordionItem
          key={chapter._id as any}
          value={chapter.title}
          className="accordion-section"
        >
          <AccordionTrigger className="accordion-section__trigger">
            <h5 className="accordion-section__title">{chapter.title}</h5>
          </AccordionTrigger>
          <AccordionContent className="accordion-section__content">
            <ul>
              {(chapter.sections ?? []).map((section: any) => (
                <li
                  key={section.id}
                  className="accordion-section__chapter"
                >
                  <FileText className="mr-2 w-4 h-4" />
                  <span className="text-sm">{section.title}</span>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};

// const AccordionSections = ({ sections }: IAccordionSectionsProps) => {
//   console.log(sections)
//   return (
//     <Accordion type="multiple" className="w-full">
//       {sections?.map((section) => (
//         <AccordionItem
//           key={section.sectionId}
//           value={section.sectionTitle}
//           className="accordion-section"
//         >
//           <AccordionTrigger className="accordion-section__trigger">
//             <h5 className="accordion-section__title">{section.sectionTitle}</h5>
//           </AccordionTrigger>
//           <AccordionContent className="accordion-section__content">
//             <ul>
//               {section.chapters.map((chapter:any) => (
//                 <li
//                   key={chapter.chapterId}
//                   className="accordion-section__chapter"
//                 >
//                   <FileText className="mr-2 w-4 h-4" />
//                   <span className="text-sm">{chapter.title}</span>
//                 </li>
//               ))}
//             </ul>
//           </AccordionContent>
//         </AccordionItem>
//       ))}
//     </Accordion>
//   );
// };

export default AccordionSections;
