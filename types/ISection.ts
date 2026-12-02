import { ILearningMaterial } from "./user";

export interface ISection {
  id: string;
  title: string;
  description?: string;
  learningMaterials: ILearningMaterial[];
  order: number;
  isCompleted?: boolean; // student-side progress, not set while editing
  duration?: number;     // total minutes, can be calculated later
}
