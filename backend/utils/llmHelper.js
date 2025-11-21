/**
 * LLM Helper Utility for CoinSage Agents
 * 
 * This module provides a standardized interface for LLM calls
 * that can be used by all agents in the system.
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Google Generative AI (Gemini)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Send a prompt to the LLM and get a response
 * @param {string} prompt - The prompt to send to the LLM
 * @param {Object} options - Additional options for the LLM call
   * @param {string} options.model - Model to use (default: "gemini-2.5-flash")
 * @param {number} options.maxTokens - Maximum tokens for response (default: 500)
 * @param {number} options.temperature - Temperature for response generation (default: 0.7)
 * @returns {Promise<string>} The LLM response
 */
async function sendToLLM(prompt, options = {}) {
  try {
    const {
      model = "gemini-2.5-flash",
      maxTokens = 500,
      temperature = 0.7
    } = options;

    const genModel = genAI.getGenerativeModel({ model });

    const result = await genModel.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('LLM call failed:', error);
    throw new Error(`LLM call failed: ${error.message}`);
  }
}

/**
 * Send a conversation to the LLM with chat history
 * @param {Array} messages - Array of message objects with role and content
 * @param {Object} options - Additional options for the LLM call
 * @returns {Promise<string>} The LLM response
 */
async function sendConversationToLLM(messages, options = {}) {
  try {
    const {
      model = "gemini-2.5-flash",
      maxTokens = 500,
      temperature = 0.7
    } = options;

    const genModel = genAI.getGenerativeModel({ model });

    // Convert messages to Gemini format
    const history = messages.slice(0, -1).map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    const lastMessage = messages[messages.length - 1];

    if (history.length === 0) {
      // Single message - use generateContent
      const result = await genModel.generateContent(lastMessage.content);
      return result.response.text();
    } else {
      // Multiple messages - use chat
      const chatSession = genModel.startChat({ history });
      const result = await chatSession.sendMessage(lastMessage.content);
      return result.response.text();
    }
  } catch (error) {
    console.error('LLM conversation failed:', error);
    throw new Error(`LLM conversation failed: ${error.message}`);
  }
}

/**
 * Test LLM connection
 * @returns {Promise<Object>} Test result
 */
async function testLLMConnection() {
  try {
    const response = await sendToLLM("Hello, this is a test message.");
    return {
      success: true,
      message: 'LLM connection successful',
      response: response.substring(0, 100) + '...'
    };
  } catch (error) {
    return {
      success: false,
      message: 'LLM connection failed',
      error: error.message
    };
  }
}

module.exports = {
  sendToLLM,
  sendConversationToLLM,
  testLLMConnection
};
