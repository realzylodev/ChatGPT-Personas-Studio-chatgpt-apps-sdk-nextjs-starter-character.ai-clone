"use client";

import { useState, useEffect } from 'react';
import { PersonaConfig } from '../types/persona';

interface PersonaBuilderProps {
  initialPersona?: PersonaConfig;
  onSave?: (persona: PersonaConfig) => void;
  onCancel?: () => void;
  onError?: (error: string) => void;
}

interface ValidationErrors {
  name?: string;
  bio?: string;
  general?: string;
}

export default function PersonaBuilder({ 
  initialPersona, 
  onSave, 
  onCancel,
  onError 
}: PersonaBuilderProps) {
  const [persona, setPersona] = useState<PersonaConfig>(
    initialPersona || {
      name: '',
      bio: '',
      tone: {
        formality: 50,
        humor: 50,
        warmth: 50,
      },
      behavior: {
        verbosity: 'balanced',
        memory_enabled: true,
      },
      visibility: 'private',
    }
  );

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Real-time validation
  const validateField = (field: keyof ValidationErrors, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Persona name is required';
        if (value.length < 3) return 'Name must be at least 3 characters';
        if (value.length > 100) return 'Name must be less than 100 characters';
        // Check for inappropriate content
        const nameContent = value.toLowerCase();
        const blockedKeywords = ['explicit', 'nsfw', 'adult', 'violence', 'harm', 'hate', 'spam'];
        const flaggedKeyword = blockedKeywords.find(keyword => nameContent.includes(keyword));
        if (flaggedKeyword) return 'Name contains inappropriate content';
        break;
      
      case 'bio':
        if (!value.trim()) return 'Bio is required';
        if (value.length < 10) return 'Bio must be at least 10 characters';
        if (value.length > 1000) return 'Bio must be less than 1000 characters';
        // Check for inappropriate content
        const bioContent = value.toLowerCase();
        const blockedBioKeywords = ['explicit', 'nsfw', 'adult', 'violence', 'harm', 'hate', 'spam'];
        const flaggedBioKeyword = blockedBioKeywords.find(keyword => bioContent.includes(keyword));
        if (flaggedBioKeyword) return 'Bio contains inappropriate content';
        // Check for suspicious patterns (URLs, emails, phone numbers)
        const suspiciousPatterns = [
          /https?:\/\/[^\s]+/gi,
          /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi,
          /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/gi,
        ];
        const hasSuspiciousContent = suspiciousPatterns.some(pattern => pattern.test(value));
        if (hasSuspiciousContent) return 'Bio cannot contain URLs, emails, or phone numbers';
        break;
    }
    return undefined;
  };

  const handleInputChange = (field: string, value: any) => {
    setPersona(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Real-time validation for name and bio
    if (field === 'name' || field === 'bio') {
      const error = validateField(field as keyof ValidationErrors, value);
      setErrors(prev => ({
        ...prev,
        [field]: error,
        general: undefined, // Clear general error when user makes changes
      }));
    }
    
    // Clear save status when user makes changes
    setSaveStatus('idle');
  };

  const handleToneChange = (toneType: keyof PersonaConfig['tone'], value: number) => {
    setPersona(prev => ({
      ...prev,
      tone: {
        ...prev.tone,
        [toneType]: value
      }
    }));
  };

  const handleBehaviorChange = (behaviorType: keyof PersonaConfig['behavior'], value: any) => {
    setPersona(prev => ({
      ...prev,
      behavior: {
        ...prev.behavior,
        [behaviorType]: value
      }
    }));
    setSaveStatus('idle');
  };

  // Validate entire form
  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    
    const nameError = validateField('name', persona.name);
    if (nameError) newErrors.name = nameError;
    
    const bioError = validateField('bio', persona.bio);
    if (bioError) newErrors.bio = bioError;
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Save persona using MCP tool
  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setSaveStatus('idle');
    setErrors(prev => ({ ...prev, general: undefined }));

    try {
      // Call the MCP savePersona tool
      const response = await fetch('/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: {
            name: 'savePersona',
            arguments: {
              persona: persona,
              isPublic: persona.visibility === 'public',
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Network error');
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(result.error.message || 'Save failed');
      }

      // Check if the MCP tool returned an error
      const toolResult = result.result;
      if (toolResult?.structuredContent?.status === 'error') {
        setErrors(prev => ({
          ...prev,
          general: toolResult.structuredContent.error || 'Save failed',
        }));
        setSaveStatus('error');
        return;
      }

      // Success
      setSaveStatus('success');
      
      // Update persona with returned ID if it's a new persona
      if (toolResult?.structuredContent?.id && !persona.id) {
        const updatedPersona = {
          ...persona,
          id: toolResult.structuredContent.id,
          created_at: toolResult.structuredContent.timestamp,
          updated_at: toolResult.structuredContent.timestamp,
        };
        setPersona(updatedPersona);
        onSave?.(updatedPersona);
      } else {
        onSave?.(persona);
      }

      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);

    } catch (error: any) {
      console.error('Save error:', error);
      const errorMessage = error.message || 'Failed to save persona. Please try again.';
      setErrors(prev => ({
        ...prev,
        general: errorMessage,
      }));
      setSaveStatus('error');
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-[var(--chatgpt-bg-primary)] rounded-2xl border border-[var(--chatgpt-border-light)]">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-[var(--chatgpt-text-primary)] mb-2">
          {initialPersona ? 'Edit Persona' : 'Create New Persona'}
        </h2>
        <p className="text-[var(--chatgpt-text-secondary)]">
          Design a unique AI personality with custom traits and behaviors
        </p>
      </div>

      {/* General Error/Success Messages */}
      {errors.general && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-red-800 dark:text-red-200">{errors.general}</p>
          </div>
        </div>
      )}

      {saveStatus === 'success' && (
        <div className="mb-4 p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-green-800 dark:text-green-200">
              Persona saved successfully!
            </p>
          </div>
        </div>
      )}

      <form className="space-y-6">
        {/* Name Field */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-[var(--chatgpt-text-primary)] mb-2">
            Persona Name *
          </label>
          <input
            type="text"
            id="name"
            value={persona.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            placeholder="e.g., Creative Writing Assistant"
            className={`w-full px-4 py-3 rounded-lg border bg-[var(--chatgpt-bg-secondary)] text-[var(--chatgpt-text-primary)] placeholder-[var(--chatgpt-text-tertiary)] focus:outline-none focus:ring-2 focus:border-transparent ${
              errors.name 
                ? 'border-[var(--chatgpt-error)] focus:ring-red-500' 
                : 'border-[var(--chatgpt-border-medium)] focus:ring-[var(--chatgpt-primary)]'
            }`}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-[var(--chatgpt-error)] flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {errors.name}
            </p>
          )}
        </div>

        {/* Bio Field */}
        <div>
          <label htmlFor="bio" className="block text-sm font-medium text-[var(--chatgpt-text-primary)] mb-2">
            Bio & Description *
          </label>
          <textarea
            id="bio"
            value={persona.bio}
            onChange={(e) => handleInputChange('bio', e.target.value)}
            placeholder="Describe this persona's expertise, personality, and how they should interact..."
            rows={4}
            className={`w-full px-4 py-3 rounded-lg border bg-[var(--chatgpt-bg-secondary)] text-[var(--chatgpt-text-primary)] placeholder-[var(--chatgpt-text-tertiary)] focus:outline-none focus:ring-2 focus:border-transparent resize-vertical ${
              errors.bio 
                ? 'border-[var(--chatgpt-error)] focus:ring-red-500' 
                : 'border-[var(--chatgpt-border-medium)] focus:ring-[var(--chatgpt-primary)]'
            }`}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.bio ? (
              <p className="text-sm text-[var(--chatgpt-error)] flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.bio}
              </p>
            ) : (
              <span></span>
            )}
            <span className="text-xs text-[var(--chatgpt-text-tertiary)]">
              {persona.bio.length}/1000
            </span>
          </div>
        </div>

        {/* Personality Traits Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-[var(--chatgpt-text-primary)]">
            Personality Traits
          </h3>
          
          {/* Formality Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                Formality
              </label>
              <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                {persona.tone.formality}%
              </span>
            </div>
            <div className="relative">
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.formality}
                onChange={(e) => handleToneChange('formality', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-[var(--chatgpt-text-tertiary)] mt-1">
                <span>Casual</span>
                <span>Professional</span>
              </div>
            </div>
          </div>

          {/* Humor Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                Humor
              </label>
              <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                {persona.tone.humor}%
              </span>
            </div>
            <div className="relative">
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.humor}
                onChange={(e) => handleToneChange('humor', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-[var(--chatgpt-text-tertiary)] mt-1">
                <span>Serious</span>
                <span>Playful</span>
              </div>
            </div>
          </div>

          {/* Warmth Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-[var(--chatgpt-text-primary)]">
                Warmth
              </label>
              <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                {persona.tone.warmth}%
              </span>
            </div>
            <div className="relative">
              <input
                type="range"
                min="0"
                max="100"
                value={persona.tone.warmth}
                onChange={(e) => handleToneChange('warmth', parseInt(e.target.value))}
                className="w-full h-2 bg-[var(--chatgpt-bg-tertiary)] rounded-lg appearance-none cursor-pointer slider"
              />
              <div className="flex justify-between text-xs text-[var(--chatgpt-text-tertiary)] mt-1">
                <span>Direct</span>
                <span>Empathetic</span>
              </div>
            </div>
          </div>
        </div>

        {/* Behavior Options Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-[var(--chatgpt-text-primary)]">
            Behavior Options
          </h3>
          
          {/* Verbosity Toggle */}
          <div>
            <label className="block text-sm font-medium text-[var(--chatgpt-text-primary)] mb-3">
              Response Length
            </label>
            <div className="flex gap-2">
              {(['concise', 'balanced', 'detailed'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleBehaviorChange('verbosity', option)}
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

          {/* Memory Toggle */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={persona.behavior.memory_enabled}
                onChange={(e) => handleBehaviorChange('memory_enabled', e.target.checked)}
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

          {/* Visibility Toggle */}
          <div>
            <label className="block text-sm font-medium text-[var(--chatgpt-text-primary)] mb-3">
              Visibility
            </label>
            <div className="flex gap-2">
              {(['private', 'public'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleInputChange('visibility', option)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    persona.visibility === option
                      ? 'bg-[var(--chatgpt-primary)] text-white'
                      : 'bg-[var(--chatgpt-bg-secondary)] text-[var(--chatgpt-text-primary)] hover:bg-[var(--chatgpt-hover)]'
                  }`}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={handleSave}
            disabled={isLoading || !persona.name.trim() || !persona.bio.trim()}
            className="flex-1 bg-[var(--chatgpt-primary)] hover:bg-[var(--chatgpt-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isLoading && (
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            {isLoading ? 'Saving...' : 'Save Persona'}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="px-6 py-3 border border-[var(--chatgpt-border-medium)] text-[var(--chatgpt-text-primary)] hover:bg-[var(--chatgpt-hover)] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}