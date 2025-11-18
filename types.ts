
export interface Persona {
  id: string;
  name: string;
  title: string;
  imageUrl: string;
  personaPrompt: string;
  elevenLabsVoiceId?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  personaId?: string;
}

export interface GeminiResponse {
  personaName: string;
  response: string;
}

export interface Session {
  id: string;
  name: string;
  summary: string;
  messages: Message[];
  timestamp: number;
}