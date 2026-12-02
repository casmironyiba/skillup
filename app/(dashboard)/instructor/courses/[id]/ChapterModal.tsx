import { CustomFormField } from "@/components/CustomFormField";
import CustomModal from "@/components/CustomModal";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { ChapterFormData, chapterSchema } from "@/lib/schemas";
import { addChapter, closeChapterModal, editChapter } from "@/state";
import { useAppDispatch, useAppSelector } from "@/state/redux";
import { IChapter } from "@/types/user";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";

const ChapterModal = () => {
  const dispatch = useAppDispatch();
  const { isChapterModalOpen, selectedChapterIndex, chapters } = useAppSelector(
    (state) => state.global.courseEditor
  );

  const chapter = selectedChapterIndex !== null ? chapters[selectedChapterIndex] ?? null : null;

  const methods = useForm<ChapterFormData>({
    resolver: zodResolver(chapterSchema),
    defaultValues: { title: "", description: "" },
  });

  useEffect(() => {
    methods.reset({
      title: chapter?.title ?? "",
      description: chapter?.description ?? "",
    });
  }, [chapter, isChapterModalOpen, methods]);

  const onClose = () => dispatch(closeChapterModal());

  const onSubmit = (data: ChapterFormData) => {
    const newChapter: IChapter = {
      id: chapter?.id || uuidv4(),
      title: data.title,
      description: data.description,
      sections: chapter?.sections ?? [],
      order: chapter?.order ?? chapters.length + 1,
      isPublished:true
    };

    if (selectedChapterIndex === null) {
      dispatch(addChapter(newChapter));
    } else {
      dispatch(editChapter({ index: selectedChapterIndex, chapter: newChapter }));
    }

    toast.success(
      `Chapter ${selectedChapterIndex === null ? "added" : "updated"} successfully but you need to save the course to apply the changes`
    );
    onClose();
  };

  return (
    <CustomModal isOpen={isChapterModalOpen} onClose={onClose}>
      <div className="section-modal">
        <div className="section-modal__header">
          <h2 className="section-modal__title">
            {selectedChapterIndex === null ? "Add" : "Edit"} Chapter
          </h2>
          <button type="button" onClick={onClose} className="section-modal__close">
            <X className="w-6 h-6" />
          </button>
        </div>

        <Form {...methods}>
          <form onSubmit={methods.handleSubmit(onSubmit)} className="section-modal__form">
            <CustomFormField
              name="title"
              label="Chapter Title"
              placeholder="Write chapter title here"
            />

            <CustomFormField
              name="description"
              label="Chapter Description"
              type="textarea"
              placeholder="Write chapter description here"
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

export default ChapterModal;
