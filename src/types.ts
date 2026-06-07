export type ResourceType = 'Lesson Plan' | 'Worksheet' | 'Activity Sheet' | 'Quiz' | 'Assessment' | 'Activity Book' | 'Workbook' | 'Powerpoints' | 'Flashcards';
export type Orientation = 'portrait' | 'landscape';
export type ColorScheme = 'blackWhite' | 'colored';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: any;
  updatedAt: any;
  plan?: string;
}

export interface PromptInputs {
  subject: string;
  grade: string;
  topic: string;
  abilityLevel: string;
  lessonLength?: string; // primarily for Lesson Plans
  numPages?: number; // for Activity Book, Workbook, PowerPoint slides
  flashcardSize?: 'standard' | 'large' | 'mini' | string; // for Flashcards size option
  userIncludes?: string; // optional user custom inclusions
  brandColors?: string; // optional brand colors
  footerCopyright?: string; // optional footer copyright name
  instructions?: string;
  learningGoals?: string;
  vocabulary?: string;
  examples?: string;
  extraInstructions?: string;
  hasCurriculumMatch: boolean;
  curriculumRegion?: 'UK' | 'USA' | '';
  curriculumName?: string;
  matchedObjective?: string;
}

export interface EducationalResource {
  id: string;
  userId: string;
  title: string;
  resourceType: ResourceType;
  orientation: Orientation;
  resourceSize: string;
  colorScheme: ColorScheme;
  content: string; // HTML string rendered as printable document
  promptInputs: PromptInputs;
  createdAt: any;
  updatedAt: any;
}

export interface UploadedFile {
  id: string;
  userId: string;
  name: string;
  size: number;
  type: string;
  uploadDate: any;
  base64: string;
  description?: string;
  downloadUrl?: string;
  storagePath?: string;
}

