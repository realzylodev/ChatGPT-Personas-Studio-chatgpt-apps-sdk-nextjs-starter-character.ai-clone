/**
 * Basic content moderation utilities
 */

// Simple keyword-based content filtering for MVP
const BLOCKED_KEYWORDS = [
  // Explicit content
  'explicit', 'nsfw', 'adult',
  // Harmful content
  'violence', 'harm', 'dangerous', 'illegal',
  // Hate speech indicators
  'hate', 'discrimination', 'offensive',
  // Spam indicators
  'spam', 'scam', 'phishing',
];

const SUSPICIOUS_PATTERNS = [
  // URLs that might be suspicious
  /https?:\/\/[^\s]+/gi,
  // Email addresses
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi,
  // Phone numbers
  /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/gi,
];

export interface ModerationResult {
  isAllowed: boolean;
  reason?: string;
  flaggedContent?: string[];
}

/**
 * Basic content moderation for persona content
 */
export class ContentModerator {
  /**
   * Check if persona content passes basic moderation
   */
  static moderatePersona(name: string, bio: string): ModerationResult {
    const content = `${name} ${bio}`.toLowerCase();
    
    // Check for blocked keywords
    const flaggedKeywords = BLOCKED_KEYWORDS.filter(keyword => 
      content.includes(keyword.toLowerCase())
    );
    
    if (flaggedKeywords.length > 0) {
      return {
        isAllowed: false,
        reason: 'Content contains inappropriate keywords',
        flaggedContent: flaggedKeywords,
      };
    }
    
    // Check for suspicious patterns
    const flaggedPatterns: string[] = [];
    SUSPICIOUS_PATTERNS.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        flaggedPatterns.push(...matches);
      }
    });
    
    if (flaggedPatterns.length > 0) {
      return {
        isAllowed: false,
        reason: 'Content contains suspicious patterns (URLs, emails, phone numbers)',
        flaggedContent: flaggedPatterns,
      };
    }
    
    // Check content length
    if (name.length > 100) {
      return {
        isAllowed: false,
        reason: 'Persona name is too long (max 100 characters)',
      };
    }
    
    if (bio.length > 1000) {
      return {
        isAllowed: false,
        reason: 'Persona bio is too long (max 1000 characters)',
      };
    }
    
    // Check for empty content
    if (!name.trim() || !bio.trim()) {
      return {
        isAllowed: false,
        reason: 'Persona name and bio cannot be empty',
      };
    }
    
    return {
      isAllowed: true,
    };
  }
  
  /**
   * Check if a message passes basic moderation
   */
  static moderateMessage(message: string): ModerationResult {
    const content = message.toLowerCase();
    
    // Check for blocked keywords
    const flaggedKeywords = BLOCKED_KEYWORDS.filter(keyword => 
      content.includes(keyword.toLowerCase())
    );
    
    if (flaggedKeywords.length > 0) {
      return {
        isAllowed: false,
        reason: 'Message contains inappropriate content',
        flaggedContent: flaggedKeywords,
      };
    }
    
    // Check message length
    if (message.length > 2000) {
      return {
        isAllowed: false,
        reason: 'Message is too long (max 2000 characters)',
      };
    }
    
    if (!message.trim()) {
      return {
        isAllowed: false,
        reason: 'Message cannot be empty',
      };
    }
    
    return {
      isAllowed: true,
    };
  }
}