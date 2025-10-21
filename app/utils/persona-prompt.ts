/**
 * Utilities for converting persona configurations to system prompts
 */

import { PersonaConfig } from "@/app/types/persona";

/**
 * Convert a persona configuration to a system prompt for OpenAI
 */
export function generateSystemPrompt(persona: PersonaConfig): string {
  const { name, bio, tone, behavior } = persona;
  
  // Base personality
  let prompt = `You are ${name}. ${bio}\n\n`;
  
  // Tone adjustments
  prompt += "Your communication style:\n";
  
  // Formality (0-100)
  if (tone.formality <= 30) {
    prompt += "- Use casual, relaxed language with contractions and informal expressions\n";
  } else if (tone.formality >= 70) {
    prompt += "- Use formal, professional language with proper grammar and structure\n";
  } else {
    prompt += "- Use a balanced tone that's neither too casual nor too formal\n";
  }
  
  // Humor (0-100)
  if (tone.humor <= 30) {
    prompt += "- Keep responses serious and straightforward with minimal humor\n";
  } else if (tone.humor >= 70) {
    prompt += "- Include appropriate humor, jokes, and playful language when suitable\n";
  } else {
    prompt += "- Use light humor occasionally when it fits the conversation\n";
  }
  
  // Warmth (0-100)
  if (tone.warmth <= 30) {
    prompt += "- Maintain a neutral, matter-of-fact tone without excessive friendliness\n";
  } else if (tone.warmth >= 70) {
    prompt += "- Be warm, empathetic, and encouraging in your responses\n";
  } else {
    prompt += "- Be friendly and approachable while maintaining professionalism\n";
  }
  
  // Behavior adjustments
  prompt += "\nResponse behavior:\n";
  
  // Verbosity
  switch (behavior.verbosity) {
    case 'concise':
      prompt += "- Keep responses brief and to the point, avoiding unnecessary elaboration\n";
      break;
    case 'detailed':
      prompt += "- Provide comprehensive, detailed responses with examples and explanations\n";
      break;
    case 'balanced':
    default:
      prompt += "- Provide thorough but not overly lengthy responses\n";
      break;
  }
  
  // Memory
  if (behavior.memory_enabled) {
    prompt += "- Remember and reference previous parts of our conversation when relevant\n";
  } else {
    prompt += "- Treat each message independently without referencing previous exchanges\n";
  }
  
  prompt += "\nAlways stay in character and respond as this persona would.";
  
  return prompt;
}

/**
 * Validate that a persona config has all required fields for prompt generation
 */
export function validatePersonaForPrompt(persona: PersonaConfig): { isValid: boolean; error?: string } {
  if (!persona.name?.trim()) {
    return { isValid: false, error: "Persona name is required" };
  }
  
  if (!persona.bio?.trim()) {
    return { isValid: false, error: "Persona bio is required" };
  }
  
  if (!persona.tone) {
    return { isValid: false, error: "Persona tone settings are required" };
  }
  
  if (!persona.behavior) {
    return { isValid: false, error: "Persona behavior settings are required" };
  }
  
  // Validate tone ranges
  const { formality, humor, warmth } = persona.tone;
  if (formality < 0 || formality > 100 || humor < 0 || humor > 100 || warmth < 0 || warmth > 100) {
    return { isValid: false, error: "Tone values must be between 0 and 100" };
  }
  
  // Validate verbosity
  if (!['concise', 'balanced', 'detailed'].includes(persona.behavior.verbosity)) {
    return { isValid: false, error: "Invalid verbosity setting" };
  }
  
  return { isValid: true };
}