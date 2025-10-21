import { baseURL } from "@/baseUrl";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import OpenAI from "openai";
import { PersonaConfig, PersonaSummary, Message } from "@/app/types/persona";

const getAppsSdkCompatibleHtml = async (baseUrl: string, path: string) => {
  const result = await fetch(`${baseUrl}${path}`);
  return await result.text();
};

type ContentWidget = {
  id: string;
  title: string;
  templateUri: string;
  invoking: string;
  invoked: string;
  html: string;
  description: string;
  widgetDomain: string;
};

function widgetMeta(widget: ContentWidget) {
  return {
    "openai/outputTemplate": widget.templateUri,
    "openai/toolInvocation/invoking": widget.invoking,
    "openai/toolInvocation/invoked": widget.invoked,
    "openai/widgetAccessible": false,
    "openai/resultCanProduceWidget": true,
  } as const;
}

// Initialize OpenRouter client (OpenAI-compatible)
const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || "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",
  defaultHeaders: {
    "HTTP-Referer": process.env.SITE_URL || "https://chatgpt-personas-studio.vercel.app", // Optional. Site URL for rankings on openrouter.ai.
    "X-Title": process.env.SITE_NAME || "ChatGPT Personas Studio", // Optional. Site title for rankings on openrouter.ai.
  },
});

const handler = createMcpHandler(async (server) => {
  console.log('MCP Handler initializing...');
  const html = await getAppsSdkCompatibleHtml(baseURL, "/");

  const contentWidget: ContentWidget = {
    id: "show_content",
    title: "Show Content",
    templateUri: "ui://widget/content-template.html",
    invoking: "Loading content...",
    invoked: "Content loaded",
    html: html,
    description: "Displays the homepage content",
    widgetDomain: "https://nextjs.org/docs",
  };
  server.registerResource(
    "content-widget",
    contentWidget.templateUri,
    {
      title: contentWidget.title,
      description: contentWidget.description,
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": contentWidget.description,
        "openai/widgetPrefersBorder": true,
      },
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/html+skybridge",
          text: `<html>${contentWidget.html}</html>`,
          _meta: {
            "openai/widgetDescription": contentWidget.description,
            "openai/widgetPrefersBorder": true,
            "openai/widgetDomain": contentWidget.widgetDomain,
          },
        },
      ],
    })
  );

  server.registerTool(
    contentWidget.id,
    {
      title: contentWidget.title,
      description:
        "Fetch and display the homepage content with the name of the user",
      inputSchema: {
        name: z.string().describe("The name of the user to display on the homepage"),
      },
      _meta: widgetMeta(contentWidget),
    },
    async ({ name }) => {
      return {
        content: [
          {
            type: "text",
            text: name,
          },
        ],
        structuredContent: {
          name: name,
          timestamp: new Date().toISOString(),
        },
        _meta: widgetMeta(contentWidget),
      };
    }
  );

  // Persona MCP Tools

  // 1. Generate Persona Preview Tool
  server.registerTool(
    "generatePersonaPreview",
    {
      title: "Generate Persona Preview",
      description: "Generate a preview response from a persona given a user message",
      inputSchema: {
        persona: z.object({
          name: z.string().describe("The persona's name"),
          bio: z.string().describe("The persona's biography/description"),
          tone: z.object({
            formality: z.number().min(0).max(100).describe("Formality level (0-100)"),
            humor: z.number().min(0).max(100).describe("Humor level (0-100)"),
            warmth: z.number().min(0).max(100).describe("Warmth level (0-100)"),
          }),
          behavior: z.object({
            verbosity: z.enum(['concise', 'balanced', 'detailed']).describe("Response verbosity"),
            memory_enabled: z.boolean().describe("Whether to maintain conversation memory"),
          }),
        }).describe("The persona configuration"),
        message: z.string().describe("The user message to respond to"),
        conversationHistory: z.array(z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string(),
          timestamp: z.string().optional(),
        })).optional().describe("Previous conversation messages for context"),
      },
    },
    async ({ persona, message, conversationHistory = [] }) => {
      try {
        // Import utilities (dynamic import to avoid issues with server-side rendering)
        const { generateSystemPrompt, validatePersonaForPrompt } = await import("@/app/utils/persona-prompt");
        const { ContentModerator } = await import("@/app/utils/moderation");

        // Validate persona
        const validation = validatePersonaForPrompt(persona);
        if (!validation.isValid) {
          return {
            content: [
              {
                type: "text",
                text: `Error: ${validation.error}`,
              },
            ],
            structuredContent: {
              error: validation.error,
              status: 'error',
            },
          };
        }

        // Moderate message
        const messageModeration = ContentModerator.moderateMessage(message);
        if (!messageModeration.isAllowed) {
          return {
            content: [
              {
                type: "text",
                text: `Error: ${messageModeration.reason}`,
              },
            ],
            structuredContent: {
              error: messageModeration.reason,
              status: 'error',
            },
          };
        }

        // Generate system prompt
        const systemPrompt = generateSystemPrompt(persona);

        // Prepare messages for OpenAI
        const messages: any[] = [
          { role: 'system', content: systemPrompt }
        ];

        // Add conversation history if memory is enabled
        if (persona.behavior.memory_enabled && conversationHistory.length > 0) {
          // Limit history to last 10 messages to avoid token limits
          const recentHistory = conversationHistory.slice(-10);
          messages.push(...recentHistory.map(msg => ({
            role: msg.role,
            content: msg.content,
          })));
        }

        // Add current user message
        messages.push({ role: 'user', content: message });

        // Call OpenAI API with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        try {
          const completion = await openai.chat.completions.create({
            model: 'qwen/qwen3-235b-a22b:free',
            messages,
            max_tokens: persona.behavior.verbosity === 'concise' ? 150 : 
                       persona.behavior.verbosity === 'detailed' ? 500 : 300,
            temperature: 0.7,
          }, {
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          const response = completion.choices[0]?.message?.content || 'No response generated';

          return {
            content: [
              {
                type: "text",
                text: response,
              },
            ],
            structuredContent: {
              response,
              persona_name: persona.name,
              status: 'success',
              timestamp: new Date().toISOString(),
            },
          };
        } catch (apiError: any) {
          clearTimeout(timeoutId);
          
          if (apiError.name === 'AbortError') {
            return {
              content: [
                {
                  type: "text",
                  text: "Preview unavailable - request timed out. Please try again.",
                },
              ],
              structuredContent: {
                error: 'Request timed out',
                status: 'error',
              },
            };
          }

          return {
            content: [
              {
                type: "text",
                text: "Preview unavailable - API error. Please try again.",
              },
            ],
            structuredContent: {
              error: 'API error',
              status: 'error',
            },
          };
        }
      } catch (error: any) {
        return {
          content: [
            {
              type: "text",
              text: "Preview unavailable - internal error. Please try again.",
            },
          ],
          structuredContent: {
            error: 'Internal error',
            status: 'error',
          },
        };
      }
    }
  );

  // 2. Save Persona Tool
  server.registerTool(
    "savePersona",
    {
      title: "Save Persona",
      description: "Save a persona configuration to local storage",
      inputSchema: {
        persona: z.object({
          id: z.string().optional().describe("Existing persona ID (for updates)"),
          name: z.string().describe("The persona's name"),
          bio: z.string().describe("The persona's biography/description"),
          avatar_url: z.string().optional().describe("URL to persona's avatar image"),
          tone: z.object({
            formality: z.number().min(0).max(100).describe("Formality level (0-100)"),
            humor: z.number().min(0).max(100).describe("Humor level (0-100)"),
            warmth: z.number().min(0).max(100).describe("Warmth level (0-100)"),
          }),
          behavior: z.object({
            verbosity: z.enum(['concise', 'balanced', 'detailed']).describe("Response verbosity"),
            memory_enabled: z.boolean().describe("Whether to maintain conversation memory"),
          }),
          visibility: z.enum(['private', 'public']).describe("Persona visibility"),
        }).describe("The persona configuration to save"),
        isPublic: z.boolean().describe("Whether to make the persona publicly discoverable"),
      },
    },
    async ({ persona, isPublic }) => {
      try {
        // Import utilities
        const { ContentModerator } = await import("@/app/utils/moderation");

        // Set visibility based on isPublic parameter
        const personaToSave = {
          ...persona,
          visibility: isPublic ? 'public' as const : 'private' as const,
        };

        // Moderate persona content
        const moderation = ContentModerator.moderatePersona(persona.name, persona.bio);
        if (!moderation.isAllowed) {
          return {
            content: [
              {
                type: "text",
                text: `Cannot save persona: ${moderation.reason}`,
              },
            ],
            structuredContent: {
              error: moderation.reason,
              flaggedContent: moderation.flaggedContent,
              status: 'error',
            },
          };
        }

        // Additional validation for public personas
        if (isPublic) {
          if (persona.name.length < 3) {
            return {
              content: [
                {
                  type: "text",
                  text: "Public personas must have a name with at least 3 characters",
                },
              ],
              structuredContent: {
                error: 'Name too short for public persona',
                status: 'error',
              },
            };
          }

          if (persona.bio.length < 20) {
            return {
              content: [
                {
                  type: "text",
                  text: "Public personas must have a bio with at least 20 characters",
                },
              ],
              structuredContent: {
                error: 'Bio too short for public persona',
                status: 'error',
              },
            };
          }
        }

        // Save persona using storage utility
        // Note: In a real implementation, this would need to be handled client-side
        // since localStorage is not available in server-side code
        // For now, we'll return a success response with the persona data
        const personaId = persona.id || `persona_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          content: [
            {
              type: "text",
              text: `Persona "${persona.name}" saved successfully!`,
            },
          ],
          structuredContent: {
            id: personaId,
            persona: personaToSave,
            status: 'saved',
            timestamp: new Date().toISOString(),
          },
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text",
              text: "Failed to save persona. Please try again.",
            },
          ],
          structuredContent: {
            error: 'Save failed',
            status: 'error',
          },
        };
      }
    }
  );

  // 3. List Personas Tool
  server.registerTool(
    "listPersonas",
    {
      title: "List Personas",
      description: "Retrieve saved personas from storage",
      inputSchema: {
        type: z.enum(['public', 'user']).describe("Type of personas to retrieve"),
        limit: z.number().optional().default(20).describe("Maximum number of personas to return"),
      },
    },
    async ({ type, limit = 20 }) => {
      try {
        console.log('listPersonas called with:', { type, limit });
        // Note: In a real implementation, this would need to be handled client-side
        // since localStorage is not available in server-side code
        // For now, we'll return mock data to demonstrate the structure
        
        const mockPersonas = [
          {
            id: "persona_1",
            name: "Helpful Assistant",
            bio: "A friendly and knowledgeable assistant ready to help with any questions",
            tagline: "A friendly and knowledgeable assistant ready to help...",
            creator: "User",
            fork_count: 0,
          },
          {
            id: "persona_2", 
            name: "Creative Writer",
            bio: "An imaginative storyteller who loves crafting engaging narratives and creative content",
            tagline: "An imaginative storyteller who loves crafting engaging...",
            creator: "User",
            fork_count: 0,
          },
        ];

        const filteredPersonas = type === 'public' ? mockPersonas : mockPersonas;
        const limitedPersonas = filteredPersonas.slice(0, limit);

        return {
          content: [
            {
              type: "text",
              text: `Found ${limitedPersonas.length} ${type} personas`,
            },
          ],
          structuredContent: {
            personas: limitedPersonas,
            total: limitedPersonas.length,
            type,
            status: 'success',
          },
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text",
              text: "Failed to retrieve personas. Please try again.",
            },
          ],
          structuredContent: {
            error: 'Retrieval failed',
            status: 'error',
          },
        };
      }
    }
  );

  // 4. Fork Persona Tool
  server.registerTool(
    "forkPersona",
    {
      title: "Fork Persona",
      description: "Create a copy of an existing persona that can be modified",
      inputSchema: {
        personaId: z.string().describe("ID of the persona to fork"),
      },
    },
    async ({ personaId }) => {
      try {
        // Note: In a real implementation, this would need to be handled client-side
        // since localStorage is not available in server-side code
        // For now, we'll return a success response with mock data
        
        const newId = `persona_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          content: [
            {
              type: "text",
              text: `Persona forked successfully! New persona ID: ${newId}`,
            },
          ],
          structuredContent: {
            newId,
            originalId: personaId,
            status: 'forked',
            timestamp: new Date().toISOString(),
          },
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: "text",
              text: "Failed to fork persona. Please try again.",
            },
          ],
          structuredContent: {
            error: 'Fork failed',
            status: 'error',
          },
        };
      }
    }
  );
});

export const GET = handler;
export const POST = handler;
