"use client";

import { useState, useEffect, useRef } from 'react';
import { PersonaConfig, Message } from '../types/persona';

interface PersonaPreviewProps {
  persona: PersonaConfig | null;
  onPersonaChange?: (persona: PersonaConfig) => void;
  onError?: (error: string) => void;
}

export default function PersonaPreview({ 
  persona, 
  onPersonaChange,
  onError 
}: PersonaPreviewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPersonaSnapshot, setLastPersonaSnapshot] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when new messages are added
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle real-time persona updates
  useEffect(() => {
    if (!persona) return;
    
    const currentPersonaSnapshot = JSON.stringify({
      name: persona.name,
      bio: persona.bio,
      tone: persona.tone,
      behavior: persona.behavior,
    });

    // Check if this is the first load
    if (!lastPersonaSnapshot) {
      setLastPersonaSnapshot(currentPersonaSnapshot);
      return;
    }

    // Check if persona has changed significantly
    if (currentPersonaSnapshot !== lastPersonaSnapshot) {
      const previousPersona = JSON.parse(lastPersonaSnapshot);
      const currentPersona = JSON.parse(currentPersonaSnapshot);

      // Major changes that should clear conversation
      const majorChanges = 
        previousPersona.name !== currentPersona.name ||
        previousPersona.bio !== currentPersona.bio;

      // Minor changes that should show update indicator but keep conversation
      const minorChanges = 
        JSON.stringify(previousPersona.tone) !== JSON.stringify(currentPersona.tone) ||
        JSON.stringify(previousPersona.behavior) !== JSON.stringify(currentPersona.behavior);

      if (majorChanges) {
        // Clear conversation for major changes
        setMessages([]);
        setError(null);
        setRetryCount(0);
      } else if (minorChanges && messages.length > 0) {
        // Show update indicator for minor changes
        const updateMessage: Message = {
          role: 'assistant',
          content: `✨ ${persona.name}'s personality has been updated. Future responses will reflect these changes.`,
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, updateMessage]);
      }

      setLastPersonaSnapshot(currentPersonaSnapshot);
    }
  }, [persona, lastPersonaSnapshot, messages.length]);

  const handleSendMessage = async (messageContent?: string, isRetry: boolean = false) => {
    const messageToSend = messageContent || currentMessage.trim();
    if (!messageToSend || isLoading || !persona) return;

    let updatedMessages = messages;

    // Only add user message if this is not a retry
    if (!isRetry) {
      const userMessage: Message = {
        role: 'user',
        content: messageToSend,
        timestamp: new Date().toISOString(),
      };
      updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setCurrentMessage('');
      setRetryCount(0);
    }

    setIsLoading(true);
    setError(null);

    try {
      // Prepare conversation history for context management
      const conversationHistory = persona.behavior.memory_enabled 
        ? updatedMessages.slice(-10).filter(m => m.role !== 'assistant' || !m.content.startsWith('✨'))
        : [];

      // Call the generatePersonaPreview MCP tool
      const response = await fetch('/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          method: 'tools/call',
          params: {
            name: 'generatePersonaPreview',
            arguments: {
              persona: persona,
              message: messageToSend,
              conversationHistory: conversationHistory,
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Network error');
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(result.error.message || 'Preview generation failed');
      }

      const toolResult = result.result;
      
      if (toolResult?.structuredContent?.status === 'error') {
        throw new Error(toolResult.structuredContent.error || 'Preview generation failed');
      }

      // Extract response from tool result
      const assistantResponse = toolResult?.structuredContent?.response || 
                               toolResult?.content?.[0]?.text || 
                               'No response generated';

      const assistantMessage: Message = {
        role: 'assistant',
        content: assistantResponse,
        timestamp: new Date().toISOString(),
      };

      // Add assistant response to conversation
      setMessages(prev => [...prev, assistantMessage]);
      setRetryCount(0); // Reset retry count on success

    } catch (error: any) {
      console.error('Preview generation error:', error);
      const errorMessage = error.message || 'Failed to generate preview. Please try again.';
      setError(errorMessage);
      setRetryCount(prev => prev + 1);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleRetry = () => {
    if (messages.length > 0) {
      const lastUserMessage = messages.filter(m => m.role === 'user').pop();
      if (lastUserMessage) {
        // Remove any failed assistant responses after the last user message
        const lastUserIndex = messages.findLastIndex(m => m.role === 'user');
        if (lastUserIndex >= 0) {
          const messagesUpToLastUser = messages.slice(0, lastUserIndex + 1);
          setMessages(messagesUpToLastUser);
          
          // Retry with the last user message
          handleSendMessage(lastUserMessage.content, true);
        }
      }
    }
    setError(null);
  };

  const clearConversation = () => {
    setMessages([]);
    setError(null);
    setCurrentMessage('');
    setRetryCount(0);
  };

  // Handle case where no persona is selected
  if (!persona) {
    return (
      <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto bg-[var(--chatgpt-bg-primary)] rounded-2xl border border-[var(--chatgpt-border-light)] p-8">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-[var(--chatgpt-bg-secondary)] rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-[var(--chatgpt-text-tertiary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-[var(--chatgpt-text-primary)] mb-2">
            No Persona Selected
          </h3>
          <p className="text-[var(--chatgpt-text-secondary)]">
            Create or select a persona to start previewing conversations
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto bg-[var(--chatgpt-bg-primary)] rounded-2xl border border-[var(--chatgpt-border-light)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--chatgpt-border-light)]">
        <div>
          <h3 className="text-lg font-semibold text-[var(--chatgpt-text-primary)]">
            Preview: {persona.name}
          </h3>
          <p className="text-sm text-[var(--chatgpt-text-secondary)]">
            Test how your persona responds to messages
          </p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearConversation}
            className="px-3 py-1 text-sm text-[var(--chatgpt-text-secondary)] hover:text-[var(--chatgpt-text-primary)] hover:bg-[var(--chatgpt-hover)] rounded-lg transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {messages.length === 0 && !error && (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-[var(--chatgpt-bg-secondary)] rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-[var(--chatgpt-text-tertiary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-[var(--chatgpt-text-secondary)]">
              Start a conversation to see how {persona.name} responds
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                message.role === 'user'
                  ? 'bg-[var(--chatgpt-primary)] text-white'
                  : 'bg-[var(--chatgpt-bg-secondary)] text-[var(--chatgpt-text-primary)]'
              }`}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.timestamp && (
                <p className={`text-xs mt-1 ${
                  message.role === 'user' 
                    ? 'text-white/70' 
                    : 'text-[var(--chatgpt-text-tertiary)]'
                }`}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-[var(--chatgpt-bg-secondary)] px-4 py-3 rounded-2xl">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-[var(--chatgpt-text-tertiary)] rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-[var(--chatgpt-text-tertiary)] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-[var(--chatgpt-text-tertiary)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-[var(--chatgpt-text-secondary)]">
                  {persona.name} is typing...
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-red-800 dark:text-red-200 mb-2">
                  Preview unavailable: {error}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleRetry}
                    disabled={isLoading}
                    className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    {isLoading ? 'Retrying...' : 'Try again'}
                  </button>
                  {retryCount > 0 && (
                    <span className="text-xs text-red-600 dark:text-red-400">
                      Attempt {retryCount + 1}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-[var(--chatgpt-border-light)]">
        <div className="flex gap-3">
          <div className="flex-1">
            <textarea
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={`Message ${persona.name}...`}
              rows={1}
              className="w-full px-4 py-3 bg-[var(--chatgpt-bg-secondary)] border border-[var(--chatgpt-border-medium)] rounded-lg text-[var(--chatgpt-text-primary)] placeholder-[var(--chatgpt-text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--chatgpt-primary)] focus:border-transparent resize-none"
              style={{ minHeight: '48px', maxHeight: '120px' }}
            />
          </div>
          <button
            onClick={() => handleSendMessage()}
            disabled={!currentMessage.trim() || isLoading}
            className="px-4 py-3 bg-[var(--chatgpt-primary)] hover:bg-[var(--chatgpt-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center justify-center"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        
        {/* Conversation context indicators */}
        <div className="flex flex-col gap-1 mt-2">
          {persona.behavior.memory_enabled && messages.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[var(--chatgpt-text-tertiary)]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Memory enabled - {persona.name} remembers this conversation</span>
            </div>
          )}
          
          {!persona.behavior.memory_enabled && messages.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[var(--chatgpt-text-tertiary)]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Memory disabled - each message is independent</span>
            </div>
          )}

          {messages.length > 10 && persona.behavior.memory_enabled && (
            <div className="flex items-center gap-2 text-xs text-[var(--chatgpt-text-tertiary)]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Remembering last 10 messages for context</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}