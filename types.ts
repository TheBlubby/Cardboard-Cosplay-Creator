export interface ReferenceImage {
  id: string;
  file: File;
  previewUrl: string;
  base64?: string;
}

export interface GenerationResult {
  step: number;
  imageUrl: string | null;
  loading: boolean;
  error: string | null;
  promptType: 'prep' | 'final' | 'fail';
  description: string;
}

export interface UserInput {
  characterName: string;
  sourceName: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  step: number;
  imageUrl: string;
  promptType: 'prep' | 'final' | 'fail';
  characterName: string;
}

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}