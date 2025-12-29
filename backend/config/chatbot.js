/**
 * Chatbot AI Configuration
 * 
 * This module provides centralized configuration for DeepSeek AI parameters.
 * All settings can be controlled via environment variables for flexible deployment.
 * 
 * Environment Variables:
 * - DEEPSEEK_MODEL: AI model name (default: deepseek/deepseek-chat)
 * - DEEPSEEK_TEMPERATURE: Response creativity 0-2 (default: 0.0 for consistency)
 * - DEEPSEEK_MAX_TOKENS: Max response length (default: 200)
 * - DEEPSEEK_TIMEOUT: API timeout in ms (default: 10000)
 * - CONTEXT_MAX_LENGTH: Max context size (default: 3000)
 * - ENABLE_CONTEXT_TRUNCATION: Auto-truncate long context (default: true)
 * - FALLBACK_TO_DB: Use database fallback if AI fails (default: true)
 */

module.exports = {
  // DeepSeek API Model Configuration
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL || 'deepseek/deepseek-chat',
  
  // Temperature controls response creativity (0 = deterministic, 2 = very creative)
  // Set to 0.0 for factual, consistent responses about products
  DEEPSEEK_TEMPERATURE: parseFloat(process.env.DEEPSEEK_TEMPERATURE || '0.0'),
  
  // Maximum tokens in response (50-500 recommended)
  DEEPSEEK_MAX_TOKENS: parseInt(process.env.DEEPSEEK_MAX_TOKENS || '200', 10),
  
  // API request timeout in milliseconds
  DEEPSEEK_TIMEOUT: parseInt(process.env.DEEPSEEK_TIMEOUT || '10000', 10),
  
  // Maximum context length before truncation (characters)
  CONTEXT_MAX_LENGTH: parseInt(process.env.CONTEXT_MAX_LENGTH || '3000', 10),
  
  // Whether to truncate context if it exceeds max length
  ENABLE_CONTEXT_TRUNCATION: process.env.ENABLE_CONTEXT_TRUNCATION !== 'false',
  
  // Whether to use database fallback when AI fails
  FALLBACK_TO_DB: process.env.FALLBACK_TO_DB !== 'false',
  
  // Enable detailed logging for debugging
  DEBUG_MODE: process.env.CHATBOT_DEBUG_MODE === 'true',
  
  // Whether to allow DeepSeek to use its own knowledge for questions outside platform scope
  // true = Allow general knowledge answers | false = Restrict to platform data only
  ALLOW_EXTERNAL_KNOWLEDGE: process.env.ALLOW_EXTERNAL_KNOWLEDGE !== 'false',
  
  /**
   * Get validated configuration for a specific instruction set
   * Allows instructions to override global defaults
   */
  getInstructionConfig(instructionAiConfig = null) {
    if (!instructionAiConfig) {
      return {
        temperature: this.DEEPSEEK_TEMPERATURE,
        maxTokens: this.DEEPSEEK_MAX_TOKENS,
        model: this.DEEPSEEK_MODEL,
        timeout: this.DEEPSEEK_TIMEOUT,
      };
    }

    return {
      temperature: Math.max(0, Math.min(2, instructionAiConfig.temperature ?? this.DEEPSEEK_TEMPERATURE)),
      maxTokens: Math.max(50, Math.min(500, instructionAiConfig.maxTokens ?? this.DEEPSEEK_MAX_TOKENS)),
      model: instructionAiConfig.model || this.DEEPSEEK_MODEL,
      timeout: instructionAiConfig.timeout || this.DEEPSEEK_TIMEOUT,
      enabled: instructionAiConfig.enabled !== false,
    };
  },

  /**
   * Truncate context if it exceeds maximum length
   * Preserves most important product information
   */
  truncateContext(context) {
    if (!this.ENABLE_CONTEXT_TRUNCATION || context.length <= this.CONTEXT_MAX_LENGTH) {
      return context;
    }

    const truncated = context.substring(0, this.CONTEXT_MAX_LENGTH);
    return truncated.substring(0, truncated.lastIndexOf('\n')) + '\n[Context truncated...]';
  },

  /**
   * Validate API response before processing
   */
  validateResponse(response) {
    if (!response) return false;
    if (typeof response !== 'string') return false;
    if (response.trim().length === 0) return false;
    return true;
  },

  /**
   * Log configuration on startup (for debugging)
   */
  logConfiguration() {
    if (this.DEBUG_MODE) {
      console.log('[CHATBOT CONFIG] Loaded configuration:');
      console.log(`  Model: ${this.DEEPSEEK_MODEL}`);
      console.log(`  Temperature: ${this.DEEPSEEK_TEMPERATURE}`);
      console.log(`  Max Tokens: ${this.DEEPSEEK_MAX_TOKENS}`);
      console.log(`  Timeout: ${this.DEEPSEEK_TIMEOUT}ms`);
      console.log(`  Context Max: ${this.CONTEXT_MAX_LENGTH} chars`);
      console.log(`  Context Truncation: ${this.ENABLE_CONTEXT_TRUNCATION ? 'Enabled' : 'Disabled'}`);
      console.log(`  DB Fallback: ${this.FALLBACK_TO_DB ? 'Enabled' : 'Disabled'}`);
    }
  },
};
