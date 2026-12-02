import { ISection } from "./user";

interface IChapter {
  id: string;
  title: string;
  description?: string;
  sections: ISection[];
  order: number;
}

