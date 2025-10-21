'use client';

import React from 'react';
import { PersonaSummary } from '@/app/types/persona';

interface PersonaCardProps {
  persona: PersonaSummary;
  onFork?: (personaId: string) => void;
  onSelect?: (persona: PersonaSummary) => void;
  isLoading?: boolean;
}

export default function PersonaCard({ 
  persona, 
  onFork, 
  onSelect, 
  isLoading = false 
}: PersonaCardProps) {
  const handleFork = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFork && !isLoading) {
      onFork(persona.id);
    }
  };

  const handleSelect = () => {
    if (onSelect && !isLoading) {
      onSelect(persona);
    }
  };

  return (
    <div 
      className={`
        bg-[var(--chatgpt-bg-primary)] 
        border border-[var(--chatgpt-border-light)] 
        rounded-lg p-4 
        hover:border-[var(--chatgpt-border-medium)] 
        hover:bg-[var(--chatgpt-hover)]
        transition-all duration-200 
        cursor-pointer
        ${isLoading ? 'opacity-50 pointer-events-none' : ''}
      `}
      onClick={handleSelect}
    >
      {/* Avatar and Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className="flex-shrink-0">
          {persona.avatar_url ? (
            <img
              src={persona.avatar_url}
              alt={`${persona.name} avatar`}
              className="w-10 h-10 rounded-full object-cover border border-[var(--chatgpt-border-light)]"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[var(--chatgpt-primary-light)] flex items-center justify-center border border-[var(--chatgpt-border-light)]">
              <span className="text-[var(--chatgpt-primary)] font-semibold text-sm">
                {persona.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-[var(--chatgpt-text-primary)] text-sm truncate">
            {persona.name}
          </h3>
          <p className="text-xs text-[var(--chatgpt-text-secondary)] mt-1">
            by {persona.creator}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-[var(--chatgpt-text-secondary)] mb-3 line-clamp-2">
        {persona.tagline}
      </p>

      {/* Footer with stats and actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-[var(--chatgpt-text-tertiary)]">
          <span>🍴 {persona.fork_count}</span>
        </div>
        
        {onFork && (
          <button
            onClick={handleFork}
            disabled={isLoading}
            className={`
              px-3 py-1 text-xs font-medium rounded-md
              bg-[var(--chatgpt-primary)] text-white
              hover:bg-[var(--chatgpt-primary-hover)]
              transition-colors duration-200
              ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {isLoading ? 'Forking...' : 'Fork'}
          </button>
        )}
      </div>
    </div>
  );
}