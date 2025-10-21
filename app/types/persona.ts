/**
 * Core data types for ChatGPT Personas Studio
 */

export interface PersonaConfig {
  id?: string;
  name: string;
  bio: string;
  avatar_url?: string;
  tone: {
    formality: number; // 0-100
    humor: number;     // 0-100  
    warmth: number;    // 0-100
  };
  behavior: {
    verbosity: 'concise' | 'balanced' | 'detailed';
    memory_enabled: boolean;
  };
  visibility?: 'private' | 'public';
  created_at?: string;
  updated_at?: string;
}

export interface PersonaSummary {
  id: string;
  name: string;
  bio: string;
  avatar_url?: string;
  tagline: string;
  creator: string;
  fork_count: number;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}