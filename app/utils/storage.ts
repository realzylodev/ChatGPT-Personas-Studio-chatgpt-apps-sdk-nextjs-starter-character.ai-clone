/**
 * Local storage utilities for persona data persistence
 */

import { PersonaConfig, PersonaSummary } from '@/app/types/persona';

const STORAGE_KEYS = {
  PERSONAS: 'chatgpt-personas-studio:personas',
  USER_PERSONAS: 'chatgpt-personas-studio:user-personas',
} as const;

/**
 * Storage utility class for managing persona data in localStorage
 */
export class PersonaStorage {
  /**
   * Save a persona to localStorage
   */
  static savePersona(persona: PersonaConfig): string {
    try {
      const personas = this.getAllPersonas();
      const id = persona.id || this.generateId();
      const timestamp = new Date().toISOString();
      
      const updatedPersona: PersonaConfig = {
        ...persona,
        id,
        created_at: persona.created_at || timestamp,
        updated_at: timestamp,
      };

      personas[id] = updatedPersona;
      localStorage.setItem(STORAGE_KEYS.PERSONAS, JSON.stringify(personas));
      
      return id;
    } catch (error) {
      console.error('Failed to save persona:', error);
      throw new Error('Failed to save persona to storage');
    }
  }

  /**
   * Get a persona by ID
   */
  static getPersona(id: string): PersonaConfig | null {
    try {
      const personas = this.getAllPersonas();
      return personas[id] || null;
    } catch (error) {
      console.error('Failed to get persona:', error);
      return null;
    }
  }

  /**
   * Get all personas from localStorage
   */
  static getAllPersonas(): Record<string, PersonaConfig> {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.PERSONAS);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('Failed to get personas from storage:', error);
      return {};
    }
  }

  /**
   * Get user's personas (private and public)
   */
  static getUserPersonas(): PersonaConfig[] {
    try {
      const personas = this.getAllPersonas();
      return Object.values(personas);
    } catch (error) {
      console.error('Failed to get user personas:', error);
      return [];
    }
  }

  /**
   * Get public personas only
   */
  static getPublicPersonas(): PersonaSummary[] {
    try {
      const personas = this.getAllPersonas();
      return Object.values(personas)
        .filter(persona => persona.visibility === 'public')
        .map(persona => this.toPersonaSummary(persona));
    } catch (error) {
      console.error('Failed to get public personas:', error);
      return [];
    }
  }

  /**
   * Delete a persona by ID
   */
  static deletePersona(id: string): boolean {
    try {
      const personas = this.getAllPersonas();
      if (personas[id]) {
        delete personas[id];
        localStorage.setItem(STORAGE_KEYS.PERSONAS, JSON.stringify(personas));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete persona:', error);
      return false;
    }
  }

  /**
   * Fork a persona (create a copy with new ID)
   */
  static forkPersona(id: string): string | null {
    try {
      const originalPersona = this.getPersona(id);
      if (!originalPersona) {
        return null;
      }

      const forkedPersona: PersonaConfig = {
        ...originalPersona,
        id: undefined, // Will be generated in savePersona
        name: `${originalPersona.name} (Fork)`,
        visibility: 'private', // Forks are always private initially
        created_at: undefined, // Will be set in savePersona
        updated_at: undefined, // Will be set in savePersona
      };

      return this.savePersona(forkedPersona);
    } catch (error) {
      console.error('Failed to fork persona:', error);
      return null;
    }
  }

  /**
   * Clear all personas from storage
   */
  static clearAll(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.PERSONAS);
      localStorage.removeItem(STORAGE_KEYS.USER_PERSONAS);
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }

  /**
   * Check if localStorage is available
   */
  static isStorageAvailable(): boolean {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a unique ID for personas
   */
  private static generateId(): string {
    return `persona_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Convert PersonaConfig to PersonaSummary
   */
  private static toPersonaSummary(persona: PersonaConfig): PersonaSummary {
    return {
      id: persona.id!,
      name: persona.name,
      bio: persona.bio,
      avatar_url: persona.avatar_url,
      tagline: persona.bio.length > 100 ? `${persona.bio.substring(0, 100)}...` : persona.bio,
      creator: 'User', // In MVP, all personas are created by current user
      fork_count: 0, // In MVP, we don't track fork counts
    };
  }
}