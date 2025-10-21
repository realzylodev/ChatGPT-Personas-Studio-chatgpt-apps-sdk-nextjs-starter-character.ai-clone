"use client";

import PersonaBuilder from "./components/PersonaBuilder";
import { PersonaConfig } from "./types/persona";

export default function TestPersonaBuilder() {
  const handlePersonaSave = (persona: PersonaConfig) => {
    console.log('Persona saved:', persona);
    alert(`Persona "${persona.name}" saved successfully!`);
  };

  const handleCancel = () => {
    console.log('Persona creation cancelled');
  };

  return (
    <div className="min-h-screen bg-[var(--chatgpt-bg-primary)] p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-[var(--chatgpt-text-primary)] mb-8 text-center">
          PersonaBuilder Component Test
        </h1>
        <PersonaBuilder 
          onSave={handlePersonaSave}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}