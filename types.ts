export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface PlayerAnalysisAttributes {
  strengths: string[];
  weaknesses: string[];
  strategy: string; // General playstyle approach
  tactics: string; // Specific point construction patterns
}

export interface PlayerProfile {
  name: string;
  style: string; // e.g., Looper, Chopper, Blocker
  level: string; // e.g., Beginner, Intermediate, Advanced
  blade: string;
  forehandRubber: string;
  backhandRubber: string;
  notes: string;
  analysis?: PlayerAnalysisAttributes; // New field for detailed analysis
}

export interface Recommendation {
  id: string;
  name: string;
  type: 'Blade' | 'Rubber' | 'Accessory';
  date: string;
  confidence?: string; // e.g. "High Match"
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  timestamp: number;
  isThinking?: boolean;
  groundingChunks?: GroundingChunk[];
}

export interface ChatSession {
  id: string;
  title: string;
  profile: PlayerProfile;
  messages: Message[];
  recommendations: Recommendation[];
  createdAt: number;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
}

export enum ModelMode {
  EXPERT_ANALYSIS = 'expert', // gemini-3-pro-preview
  WEB_SEARCH = 'search'       // gemini-2.5-flash + search
}

export interface AppSettings {
  thinkingLevel: 'standard' | 'deep';
  units: 'metric' | 'imperial';
  apiKey?: string;
}