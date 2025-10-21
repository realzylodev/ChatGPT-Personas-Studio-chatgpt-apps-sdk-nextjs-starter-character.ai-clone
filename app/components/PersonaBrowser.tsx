'use client';

import React, { useState, useEffect } from 'react';
import { PersonaSummary } from '@/app/types/persona';
import PersonaCard from './PersonaCard';

interface PersonaBrowserProps {
  onPersonaSelect?: (persona: any) => void; // Will be converted to PersonaConfig
  onPersonaFork?: (persona: any) => void; // Will be converted to PersonaConfig
  onError?: (error: string) => void;
}

export default function PersonaBrowser({ 
  onPersonaSelect, 
  onPersonaFork,
  onError 
}: PersonaBrowserProps) {
  const [personas, setPersonas] = useState<PersonaSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'public' | 'user'>('public');
  const [forkingId, setForkingId] = useState<string | null>(null);

  // Load personas from MCP tool
  const loadPersonas = async (type: 'public' | 'user') => {
    try {
      setLoading(true);
      setError(null);
      
      // Call the listPersonas MCP tool
      const response = await fetch('/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: {
            name: 'listPersonas',
            arguments: {
              type,
              limit: 20,
            },
          },
        }),
      });

      if (!response.ok) {
        console.error('MCP Response not OK:', response.status, response.statusText);
        const errorText = await response.text();
        console.error('MCP Error response:', errorText);
        throw new Error(`Failed to load personas: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log('MCP Response data:', data);
      
      if (data.result?.structuredContent?.personas) {
        setPersonas(data.result.structuredContent.personas);
      } else if (data.error) {
        throw new Error(data.error.message || 'MCP tool returned an error');
      } else {
        // No error, just no personas found
        setPersonas([]);
      }
    } catch (err) {
      console.error('Error loading personas:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to load personas. Please try again.';
      setError(errorMessage);
      setPersonas([]);
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Handle persona forking
  const handleFork = async (personaId: string) => {
    try {
      setForkingId(personaId);
      
      // Call the forkPersona MCP tool
      const response = await fetch('/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: {
            name: 'forkPersona',
            arguments: {
              personaId,
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fork persona');
      }

      const data = await response.json();
      
      if (data.result?.structuredContent?.status === 'forked') {
        // Find the original persona to pass to parent
        const originalPersona = personas.find(p => p.id === personaId);
        if (originalPersona && onPersonaFork) {
          onPersonaFork(originalPersona);
        }
        
        // Reload user personas if we're on that tab
        if (activeTab === 'user') {
          loadPersonas('user');
        }
      } else {
        throw new Error(data.result?.structuredContent?.error || 'Fork failed');
      }
    } catch (err) {
      console.error('Error forking persona:', err);
      const errorMessage = 'Failed to fork persona. Please try again.';
      onError?.(errorMessage);
    } finally {
      setForkingId(null);
    }
  };

  // Load personas when component mounts or tab changes
  useEffect(() => {
    loadPersonas(activeTab);
  }, [activeTab]);

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-[var(--chatgpt-text-primary)] mb-2">
          Discover Personas
        </h2>
        <p className="text-sm text-[var(--chatgpt-text-secondary)]">
          Browse and fork personas created by the community
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-[var(--chatgpt-border-light)] mb-6">
        <button
          onClick={() => setActiveTab('public')}
          className={`
            px-4 py-2 text-sm font-medium border-b-2 transition-colors duration-200
            ${activeTab === 'public'
              ? 'border-[var(--chatgpt-primary)] text-[var(--chatgpt-primary)]'
              : 'border-transparent text-[var(--chatgpt-text-secondary)] hover:text-[var(--chatgpt-text-primary)]'
            }
          `}
        >
          Public Personas
        </button>
        <button
          onClick={() => setActiveTab('user')}
          className={`
            px-4 py-2 text-sm font-medium border-b-2 transition-colors duration-200
            ${activeTab === 'user'
              ? 'border-[var(--chatgpt-primary)] text-[var(--chatgpt-primary)]'
              : 'border-transparent text-[var(--chatgpt-text-secondary)] hover:text-[var(--chatgpt-text-primary)]'
            }
          `}
        >
          My Personas
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-[var(--chatgpt-text-secondary)]">
            <div className="w-4 h-4 border-2 border-[var(--chatgpt-primary)] border-t-transparent rounded-full animate-spin"></div>
            <span>Loading personas...</span>
          </div>
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <div className="text-[var(--chatgpt-error)] mb-2">⚠️ {error}</div>
          <button
            onClick={() => loadPersonas(activeTab)}
            className="px-4 py-2 text-sm bg-[var(--chatgpt-primary)] text-white rounded-md hover:bg-[var(--chatgpt-primary-hover)] transition-colors duration-200"
          >
            Try Again
          </button>
        </div>
      ) : personas.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-[var(--chatgpt-text-secondary)] mb-2">
            {activeTab === 'public' 
              ? 'No public personas available yet' 
              : 'You haven\'t created any personas yet'
            }
          </div>
          {activeTab === 'user' && (
            <p className="text-sm text-[var(--chatgpt-text-tertiary)]">
              Create your first persona to get started!
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {personas.map((persona) => (
            <PersonaCard
              key={persona.id}
              persona={persona}
              onFork={handleFork}
              onSelect={onPersonaSelect}
              isLoading={forkingId === persona.id}
            />
          ))}
        </div>
      )}

      {/* Footer */}
      {personas.length > 0 && (
        <div className="mt-8 text-center">
          <p className="text-xs text-[var(--chatgpt-text-tertiary)]">
            Showing {personas.length} {activeTab} personas
          </p>
        </div>
      )}
    </div>
  );
}