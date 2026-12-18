export type WorkspaceView = 'chat' | 'create' | 'refactor' | 'ecosystem' | 'catalog' | 'workspace';

export type BackgroundThemeId =
  | 'original'
  | 'matrix-emerald'
  | 'neon-circuits'
  | 'holographic-waves';

export type GeminiModelId =
  | 'gemini-3.1-flash-lite'
  | 'gemini-4-hydrogen';

export type ThinkingLevelOption = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export type VoiceStyleId = 'hombre-grave' | 'hombre-natural' | 'mujer';

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'video' | 'text';
  data: string; // base64/dataURL for image/video, utf-8 string for text/code
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  model?: GeminiModelId;
  attachments?: AttachmentItem[];
  sources?: GroundingSource[];
  usage?: {
    promptTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  model: GeminiModelId;
  messages: ChatMessage[];
}

export type RefactorMode = 'clean' | 'audit' | 'types' | 'performance';

export interface RefactorResult {
  summary: string;
  suggestedFileName: string;
  issuesFound: string[];
  improvements: string[];
  cleanCode: string;
}

export interface ProjectBlueprint {
  id: string;
  name: string;
  ownerEmail: string;
  companionEmail: string;
  stack: string;
  status: 'En construcción' | 'Revisión' | 'Limpio';
  updatedAt: string;
  notes: string;
  files: Array<{
    name: string;
    language: string;
    content: string;
  }>;
}

export interface ConnectedPlatform {
  id: string;
  name: string;
  family: string;
  description: string;
  launcherPath: string;
  targetUrl: string;
  accountNote: string;
}

export interface SxcanerDoor {
  id: string;
  name: string;
  url: string;
  note?: string;
}

export interface ConnectedDocument {
  id: 'soul' | 'memory' | 'agents';
  title: string;
  subtitle: string;
  fileName: string;
  pdfPath?: string;
  content: string;
}

export interface CatalogModelSpec {
  id: string;
  displayName: string;
  family: string;
  summary: string;
  freeTier: boolean;
  inputPricePaid: string;
  outputPricePaid: string;
  contextWindow: string;
  searchGrounding: string;
  mapsGrounding: string;
  bestFor: string;
  chatModelId?: GeminiModelId;
}

export type AppDecision = 'Pendiente' | 'Se queda' | 'Se fusiona' | 'Se borra';

export interface EcosystemApp {
  id: string;
  name: string;
  category: string;
  origin: 'skner18-code' | 'henrybojorquez24-sys' | 'Google AI Studio';
  repo?: string;
  url?: string;
  launcherPath?: string;
  decision: AppDecision;
  notes: string;
  nextStep: string;
}

export interface GitHubRepoSummary {
  fullName: string;
  description: string;
  defaultBranch: string;
  private: boolean;
  htmlUrl: string;
  updatedAt: string;
  latestCommit?: {
    sha: string;
    message: string;
    date: string;
    author: string;
  };
  rootFiles: Array<{
    name: string;
    type: 'file' | 'dir';
    size: number;
  }>;
}

