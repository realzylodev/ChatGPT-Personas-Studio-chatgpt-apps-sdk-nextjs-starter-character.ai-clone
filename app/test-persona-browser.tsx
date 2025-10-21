'use client';

import React from 'react';
import PersonaBrowser from './components/PersonaBrowser';
import { PersonaSummary } from './types/persona';

export default function TestPersonaBrowser() {
  const handlePersonaSelect = (persona: PersonaSummary) => {
    console.log('Selected persona:', persona);
    alert(`Selected persona: ${persona.name}`);
  };

  const handlePersonaFork = (personaId: string) => {
    console.log('Forked persona:', personaId);
  };

  return (
    <div className="min-h-screen bg-[var(--chatgpt-bg-secondary)] p-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-[var(--chatgpt-text-primary)] mb-6">
          PersonaBrowser Test Page
        </h1>
        
        <PersonaBrowser
          onPersonaSelect={handlePersonaSelect}
          onPersonaFork={handlePersonaFork}
        />
      </div>
    </div>
  );
}