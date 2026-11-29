import { CustomFormField } from "@/components/CustomFormField";
import CustomModal from "@/components/CustomModal";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { SectionFormData, sectionSchema } from "@/lib/schemas";
import { addSection, closeSectionModal, editSection } from "@/state";
import { useAppDispatch, useAppSelector } from "@/state/redux";
import { ISection } from "@/types/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";

const SectionModal = () => {
  const dispatch = useAppDispatch();
  const { isSectionModalOpen, selectedChapterIndex, selectedSectionIndex, chapters } =
    useAppSelector((state) => state.global.courseEditor);

  // The section being edited (null when adding a new one)
  const section =
    selectedChapterIndex !== null && selectedSectionIndex !== null
      ? chapters[selectedChapterIndex]?.sections?.[selectedSectionIndex] ?? null
      : null;

  const methods = useForm<SectionFormData>({
    resolver: zodResolver(sectionSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  // Also reset when the modal opens, so "Add" never shows the last section's text
  useEffect(() => {
    methods.reset({
      title: section?.title ?? "",
      description: section?.description ?? "",
    });
  }, [section, isSectionModalOpen, methods]);

  const onClose = () => {
    dispatch(closeSectionModal());
  };

  const onSubmit = (data: SectionFormData) => {
    if (selectedChapterIndex === null) return; // a section always belongs to a chapter

    const siblings = chapters[selectedChapterIndex]?.sections ?? [];

    const newSection: ISection = {
      id: section?.id || uuidv4(),
      title: data.title,
      description: data.description,
      learningMaterials: section?.learningMaterials ?? [],
      order: section?.order ?? siblings.length + 1,
      isPublished: section?.isPublished ?? false,
      duration: section?.duration ?? 0,
      preview:section?.preview ?? false
    };

    if (selectedSectionIndex === null) {
      dispatch(addSection({ chapterIndex: selectedChapterIndex, section: newSection }));
    } else {
      dispatch(
        editSection({
          chapterIndex: selectedChapterIndex,
          sectionIndex: selectedSectionIndex,
          section: newSection,
        })
      );
    }

    toast.success(
      `Section ${selectedSectionIndex === null ? "added" : "updated"} successfully but you need to save the course to apply the changes`
    );
    onClose();
  };

  return (
    <CustomModal isOpen={isSectionModalOpen} onClose={onClose}>
      <div className="section-modal">
        <div className="section-modal__header">
          <h2 className="section-modal__title">
            {selectedSectionIndex === null ? "Add" : "Edit"} Section
          </h2>
          <button type="button" onClick={onClose} className="section-modal__close">
            <X className="w-6 h-6" />
          </button>
        </div>

        <Form {...methods}>
          <form
            onSubmit={methods.handleSubmit(onSubmit)}
            className="section-modal__form"
          >
            <CustomFormField
              name="title"
              label="Section Title"
              placeholder="Write section title here"
            />

            <CustomFormField
              name="description"
              label="Section Description"
              type="textarea"
              placeholder="Write section description here"
            />

            <div className="section-modal__actions">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" className="bg-primary-700">
                Save
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </CustomModal>
  );
};

export default SectionModal;
