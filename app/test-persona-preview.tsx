"use client";

import { useState } from 'react';
import PersonaPreview from './components/PersonaPreview';
import { PersonaConfig } from './types/persona';

export default function TestPersonaPreview() {
  const [persona, setPersona] = useState<PersonaConfig>({
    name: 'Helpful Assistant',
    bio: 'A friendly and knowledgeable assistant ready to help with any questions you might have.',
    tone: {
      formality: 60,
      humor: 40,
      warmth: 80,
    },
    behavior: {
      verbosity: 'balanced',
      memory_enabled: true,
    },
    visibility: 'private',
  });

  const updatePersonaTone = (toneType: keyof PersonaConfig['tone'], value: number) => {
    setPersona(prev => ({
      ...prev,
      tone: {
        ...prev.tone,
        [toneType]: value
      }
    }));
  };

  const toggleMemory = () => {
    setPersona(prev => ({
      ...prev,
      behavior: {
        ...prev.behavior,
        memory_enabled: !prev.behavior.memory_enabled
      }
    }));
  };

  const changeVerbosity = (verbosity: 'concise' | 'balanced' | 'detailed') => {
    setPersona(prev => ({
      ...prev,
      behavior: {
        ...prev.behavior,
        verbosity
      }
    }));
  };

  return (
    <div className="min-h-screen bg-[var(--chatgpt-bg-secondary)] p-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls Panel */}
        <div className="bg-[var(--chatgpt-bg-primary)] rounded-2xl border border-[var(--chatgpt-border-light)] p-6">
          <h2 className="text-xl font-bold text-[var(--chatgpt-text-primary)] mb-4">
            Persona Controls
          </h2>
          
          {/* Persona Info */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-[var(--chatgpt-text-primary)] mb-2">
              {persona.name}
            </h3>
            <p className="text-sm text-[var(--chatgpt-text-secondary)]">
              {persona.bio}
            </p>
          </div>

          {/* Tone Controls */}
          <div className="space-y-4 mb-6">
            <h4 className="font-medium text-[var(--chatgpt-text-primary)]">Personality Traits</h4>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                  Formality
                </label>
                <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                  {persona.tone.formality}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.formality}
                onChange={(e) => updatePersonaTone('formality', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                  Humor
                </label>
                <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                  {persona.tone.humor}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.humor}
                onChange={(e) => updatePersonaTone('humor', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                  Warmth
                </label>
                <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                  {persona.tone.warmth}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.warmth}
                onChange={(e) => updatePersonaTone('warmth', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
            </div>
          </div>

          {/* Behavior Controls */}
          <div className="space-y-4">
            <h4 className="font-medium text-[var(--chatgpt-text-primary)]">Behavior Options</h4>
            
            <div>
              <label className="block text-sm font-medium text-[var(--chatgpt-text-primary)] mb-3">
                Response Length
              </label>
              <div className="flex gap-2">
                {(['concise', 'balanced', 'detailed'] as const).map((option) => (
                  <button
                    key={option}
                    onClick={() => changeVerbosity(option)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      persona.behavior.verbosity === option
                        ? 'bg-[var(--chatgpt-primary)] text-white'
                        : 'bg-[var(--chatgpt-bg-secondary)] text-[var(--chatgpt-text-primary)] hover:bg-[var(--chatgpt-hover)]'
                    }`}
                  >
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={persona.behavior.memory_enabled}
                  onChange={toggleMemory}
                  className="w-5 h-5 text-[var(--chatgpt-primary)] bg-[var(--chatgpt-bg-secondary)] border-[var(--chatgpt-border-medium)] rounded focus:ring-[var(--chatgpt-primary)] focus:ring-2"
                />
                <div>
                  <span className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                    Enable Memory
                  </span>
                  <p className="text-xs text-[var(--chatgpt-text-secondary)]">
                    Allow this persona to remember context from previous conversations
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className="h-[600px]">
          <PersonaPreview 
            persona={persona}
            onPersonaChange={setPersona}
          />
        </div>
      </div>
    </div>
  );
}