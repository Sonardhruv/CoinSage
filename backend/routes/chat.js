const express = require('express');
const { body, validationResult } = require('express-validator');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chat = require('../models/Chat');
const auth = require('../middleware/auth');
const { processMessage, getAgent, executeAgents, generateTransparencyMessage } = require('../agents');
const { parseScenario } = require('../agents/scenarioParser');
const { sendToLLM } = require('../utils/llmHelper');
const User = require('../models/User');
const FinancialGoal = require('../models/FinancialGoal');
const SimulationHistory = require('../models/SimulationHistory');
const Feedback = require('../models/Feedback');

const router = express.Router();

// Initialize Google Generative AI (Gemini)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Apply auth middleware to all routes
router.use(auth);

/**
 * Get user profile and goals for agent processing
 * @param {string} userId - User ID
 * @returns {Object} User profile with goals
 */
async function getUserProfileForAgents(userId) {
  try {
    const user = await User.findById(userId).select('-password');
    const goals = await FinancialGoal.find({ user: userId, isActive: true });
    
    return {
      ...user.toObject(),
      goals: goals.map(goal => ({
        name: goal.name,
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        targetDate: goal.targetDate,
        category: goal.category,
        priority: goal.priority
      }))
    };
  } catch (error) {
    console.error('Error fetching user profile for agents:', error);
    return null;
  }
}

/**
 * Process user message with agentic architecture
 * @param {string} message - User message
 * @param {Object} userProfile - User profile
 * @param {Function} callLLM - LLM function
 * @returns {Object} Agent results and enhanced response
 */
async function processMessageWithAgents(message, userProfile, callLLM) {
  try {
    // Process message with domain classification and intent detection
    const processingResult = processMessage(message);
    
    // If message is not in financial domain, return rejection response
    if (!processingResult.shouldProcess) {
      return {
        agentResults: [],
        enhancedResponse: processingResult.response,
        suggestedAgents: [],
        transparency: "Domain classification: Non-financial query rejected",
        confidence: 0
      };
    }
    
    const suggestedAgents = processingResult.agents;
    
    if (suggestedAgents.length === 0) {
      // Financial domain but no specific intent detected, use general financial LLM
      return {
        agentResults: [],
        enhancedResponse: null, // Will use standard LLM processing
        suggestedAgents: [],
        transparency: "Financial domain detected but no specific agents triggered - using general financial knowledge",
        confidence: processingResult.confidence
      };
    }
    
    // Parse scenario if simulator agent is suggested
    let parsedScenario = null;
    let lastSimulation = null;
    
    if (suggestedAgents.includes('simulator')) {
      parsedScenario = parseScenario(message);
      
      // If rerun request, get last simulation
      if (parsedScenario && parsedScenario.type === 'rerun') {
        lastSimulation = await SimulationHistory.findOne(
          { user: userProfile._id },
          {},
          { sort: { timestamp: -1 } }
        );
        
        if (!lastSimulation) {
          return {
            agentResults: [],
            enhancedResponse: "I don't have any previous simulations to rerun. Please run a new simulation first.",
            suggestedAgents: ['simulator'],
            transparency: generateTransparencyMessage(['simulator']),
            confidence: processingResult.confidence
          };
        }
      }
    }
    
    // Execute suggested agents with scenario parameters
    const agentConfigs = suggestedAgents.map(agentName => ({
      agentName,
      params: agentName === 'simulator' ? { 
        scenario: parsedScenario,
        lastSimulation: lastSimulation
      } : {}
    }));
    
    const agentResults = await executeAgents(agentConfigs, {
      userId: userProfile._id,
      userProfile,
      memory: {}, // Future: implement persistent memory
      callLLM
    });
    
    // Save simulation to history if SimulatorAgent was used
    if (suggestedAgents.includes('simulator') && parsedScenario && parsedScenario.type !== 'rerun') {
      const simulatorResult = agentResults.find(result => result.agent === 'SimulatorAgent');
      if (simulatorResult && !simulatorResult.result.error) {
        try {
          const simulationHistory = new SimulationHistory({
            user: userProfile._id,
            scenarioName: parsedScenario.name,
            scenarioDetails: parsedScenario,
            result: simulatorResult.result
          });
          await simulationHistory.save();
        } catch (error) {
          console.warn('Failed to save simulation history:', error.message);
        }
      }
    }
    
    // Prepare agent insights for LLM
    const agentInsights = agentResults.map(result => ({
      agent: result.agent,
      confidence: result.meta.confidence,
      keyInsights: extractKeyInsights(result.result)
    }));
    
    // Generate enhanced response using LLM with agent insights
    let enhancedPrompt = `As a financial advisor, respond to this user message: "${message}"

I have analyzed this request using specialized financial agents. Here are their insights:

${agentInsights.map(insight => `
${insight.agent} (Confidence: ${Math.round(insight.confidence * 100)}%):
${insight.keyInsights}
`).join('\n')}`;

    // Add scenario-specific context for simulations
    if (suggestedAgents.includes('simulator') && parsedScenario) {
      const simulatorResult = agentResults.find(result => result.agent === 'SimulatorAgent');
      if (simulatorResult && simulatorResult.result.scenarios) {
        const scenario = simulatorResult.result.scenarios[0];
        enhancedPrompt += `

Scenario Details:
- Scenario: ${scenario.scenario}
- Description: ${scenario.description}
- Financial Impact: ${JSON.stringify(scenario.financialImpact, null, 2)}
- Recommendations: ${scenario.recommendations.join(', ')}
${scenario.llmAdvice ? `- AI Analysis: ${scenario.llmAdvice}` : ''}

Please provide a comprehensive, conversational response that explains this scenario's financial impact and provides actionable advice. Make it easy to understand and practical.`;
      }
    } else {
      enhancedPrompt += `

Please provide a comprehensive, helpful response that incorporates these insights. Be specific and actionable.`;
    }

    const enhancedResponse = await callLLM(enhancedPrompt);
    
    return {
      agentResults,
      enhancedResponse,
      suggestedAgents,
      transparency: generateTransparencyMessage(suggestedAgents),
      confidence: processingResult.confidence,
      intentScores: processingResult.intentScores
    };
  } catch (error) {
    console.error('Agent processing failed:', error);
    return null;
  }
}

/**
 * Extract key insights from agent results
 * @param {Object} result - Agent result object
 * @returns {string} Key insights as text
 */
function extractKeyInsights(result) {
  if (result.error) {
    return `Error: ${result.error}`;
  }
  
  // Extract insights based on agent type
  if (result.budgetAllocation) {
    return `Budget allocation: ₹${result.budgetAllocation.essentials} essentials, ₹${result.budgetAllocation.discretionary} discretionary, ₹${result.budgetAllocation.savings} savings`;
  }
  
  if (result.emergencyFund) {
    return `Emergency fund target: ₹${result.emergencyFund.target}, Investment allocation: ${JSON.stringify(result.investmentAllocation)}`;
  }
  
  if (result.scenarios) {
    const scenario = result.scenarios[0];
    if (scenario.financialImpact) {
      if (scenario.financialImpact.emergencyFundNeeded) {
        return `Job Loss Scenario: Need ₹${scenario.financialImpact.emergencyFundNeeded.toLocaleString()} emergency fund for ${scenario.financialImpact.duration} months`;
      } else if (scenario.financialImpact.outOfPocket) {
        return `Medical Emergency: ₹${scenario.financialImpact.outOfPocket.toLocaleString()} out-of-pocket cost`;
      } else if (scenario.financialImpact.netAmount) {
        return `Windfall: ₹${scenario.financialImpact.netAmount.toLocaleString()} after taxes`;
      }
    }
    return `Analyzed ${result.scenarios.length} scenarios with specific recommendations`;
  }
  
  if (result.trustScore !== undefined) {
    return `Trust score: ${Math.round(result.trustScore * 100)}%, Confidence level: ${result.confidenceLevel}`;
  }
  
  return 'Analysis completed with recommendations';
}

// @route   GET /api/chat/test
// @desc    Test Gemini API connection
// @access  Private
router.get('/test', async (req, res) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent("Hello, this is a test message.");
    const response = result.response.text();
    res.json({ 
      success: true, 
      message: 'Gemini API is working!',
      response: response 
    });
  } catch (error) {
    console.error('Gemini test error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Gemini API test failed: ' + error.message 
    });
  }
});

// @route   GET /api/chat/models
// @desc    List available Gemini models
// @access  Private
router.get('/models', async (req, res) => {
  try {
    // Note: The Google AI SDK doesn't have a direct listModels method
    // So we'll try different model names to see what works
    const modelsToTest = [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-pro",
      "gemini-1.0-pro"
    ];
    
    const results = [];
    
    for (const modelName of modelsToTest) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Test");
        results.push({
          model: modelName,
          status: "working",
          response: result.response.text().substring(0, 50) + "..."
        });
      } catch (error) {
        results.push({
          model: modelName,
          status: "failed",
          error: error.message
        });
      }
    }
    
    res.json({ 
      success: true, 
      message: 'Model availability test',
      results: results
    });
  } catch (error) {
    console.error('Models test error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Models test failed: ' + error.message 
    });
  }
});

// @route   GET /api/chat
// @desc    Get user chats
// @access  Private
router.get('/', async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.user._id, isActive: true })
      .sort({ lastActivity: -1 })
      .select('title lastActivity createdAt');

    res.json({ chats });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/chat
// @desc    Create a new chat
// @access  Private
router.post('/', [
  body('title').optional().isString().withMessage('Title must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const chat = new Chat({
      user: req.user._id,
      title: req.body.title || 'New Chat'
    });

    await chat.save();

    res.status(201).json({ chat });
  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/chat/:id
// @desc    Get chat messages
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user._id,
      isActive: true
    });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.json({ chat });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/chat/:id/messages
// @desc    Send a message and get AI response
// @access  Private
router.post('/:id/messages', [
  body('content').notEmpty().withMessage('Message content is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user._id,
      isActive: true
    });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    const { content } = req.body;

    // Add user message to chat
    chat.messages.push({
      role: 'user',
      content
    });

    // Get user profile for agent processing
    const userProfile = await getUserProfileForAgents(req.user._id);
    
    // Initialize LLM function for agents
    const callLLM = async (prompt) => {
      try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (e) {
        console.warn('LLM prompt generation failed, returning safe fallback:', e?.message || e);
        return "I'm having trouble generating a detailed AI response right now. Based on your request, here are actionable next steps: 1) Review your current budget categories, 2) Prioritize essentials and savings, 3) Set a monthly savings target aligned with your goals. Feel free to ask more specific financial questions (budgeting, investments, goals).";
      }
    };

    // Prepare conversation history for Gemini
    const systemPrompt = `You are a financial advisor AI assistant. You help users with:
    - Budget planning and management
    - Investment advice and strategies
    - Debt management and reduction
    - Financial goal setting
    - Expense tracking and analysis
    - Tax planning tips
    - Retirement planning
    - Emergency fund recommendations
    
    Always provide practical, actionable advice. Be encouraging but realistic. 
    If you need more information to give better advice, ask for it.`;

    try {
      // Try agentic processing first
      let agentProcessing = null;
      if (userProfile) {
        agentProcessing = await processMessageWithAgents(content, userProfile, callLLM);
      }
      
      let aiResponse;
      let agentMetadata = {
        agents_used: [],
        transparency: null,
        confidence: null,
        intent_scores: null,
        agent_results: []
      };
      
      if (agentProcessing && agentProcessing.enhancedResponse) {
        // Use agent-enhanced response
        aiResponse = agentProcessing.enhancedResponse;
        agentMetadata = {
          agents_used: agentProcessing.suggestedAgents || [],
          transparency: agentProcessing.transparency || null,
          confidence: agentProcessing.confidence !== undefined ? agentProcessing.confidence : null,
          intent_scores: agentProcessing.intentScores || null,
          agent_results: agentProcessing.agentResults || []
        };
      } else {
        // Fall back to standard LLM processing
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        if (chat.messages.length === 1) {
          // First message - include system prompt
          const prompt = `${systemPrompt}\n\nUser: ${content}`;
          try {
            const result = await model.generateContent(prompt);
            aiResponse = result.response.text();
          } catch (e) {
            console.warn('LLM single-turn failed, returning safe fallback:', e?.message || e);
            aiResponse = "I'm a financial advisor AI. I can help with budgeting, investments, goals, and simulations. Could you share your monthly income, key expenses, and top financial goal so I can tailor guidance?";
          }
        } else {
          // Subsequent messages - use chat history
          try {
            const chatSession = model.startChat({
              history: chat.messages.slice(0, -1).map(msg => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }]
              })),
              generationConfig: {
                maxOutputTokens: 500,
                temperature: 0.7,
              },
            });

            const result = await chatSession.sendMessage(content);
            aiResponse = result.response.text();
          } catch (e) {
            console.warn('LLM chat-turn failed, returning safe fallback:', e?.message || e);
            aiResponse = "I'm temporarily unable to generate a detailed AI reply. However, I can still help: share your income, fixed expenses, and savings target, and I'll outline a 50/30/20 budget and next steps.";
          }
        }
        
        // Set default metadata for non-agent responses
        if (!agentProcessing || !agentProcessing.enhancedResponse) {
          agentMetadata = {
            agents_used: [],
            transparency: "Using general financial knowledge",
            confidence: 0.7,
            intent_scores: null,
            agent_results: []
          };
        }
      }

      // Add AI response to chat
      chat.messages.push({
        role: 'assistant',
        content: aiResponse
      });

      // Save chat immediately (don't wait for title generation)
      await chat.save();

      // Generate title asynchronously (don't block response)
      if (chat.messages.length === 2) {
        // Run title generation in background without blocking
        setImmediate(async () => {
          try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
            const titlePrompt = `Generate a short, descriptive title (max 50 characters) for this financial conversation: ${content}`;
            const titleResult = await model.generateContent(titlePrompt);
            await Chat.findByIdAndUpdate(chat._id, {
              title: titleResult.response.text().trim().substring(0, 50)
            });
          } catch (error) {
            console.warn('Title generation failed:', error.message);
            // Fallback to simple title
            await Chat.findByIdAndUpdate(chat._id, {
              title: content.substring(0, 50) || 'New Chat'
            });
          }
        });
      }

      res.json({
        user_message: {
          role: 'user',
          content: content,
          timestamp: new Date()
        },
        ai_response: {
          role: 'assistant',
          content: chat.messages[chat.messages.length - 1].content,
          timestamp: new Date()
        },
        agent_metadata: agentMetadata,
        chat
      });
    } catch (aiError) {
      console.error('AI API error:', aiError);
      throw aiError;
    }
  } catch (error) {
    console.error('Send message error:', error);
    if (error.message && error.message.includes('API key')) {
      res.status(401).json({ error: 'Invalid API key provided' });
    } else if (error.message && error.message.includes('quota')) {
      res.status(503).json({ error: 'AI service temporarily unavailable' });
    } else {
      res.status(500).json({ error: 'Server error: ' + error.message });
    }
  }
});

// @route   POST /api/chat/test-agents
// @desc    Test agentic architecture directly
// @access  Private
router.post('/test-agents', [
  body('message').notEmpty().withMessage('Message is required'),
  body('agentType').optional().isString().withMessage('Agent type must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, agentType } = req.body;

    // Get user profile
    const userProfile = await getUserProfileForAgents(req.user._id);
    if (!userProfile) {
      return res.status(400).json({ error: 'User profile not found' });
    }

    // Initialize LLM function
    const callLLM = async (prompt) => {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent(prompt);
      return result.response.text();
    };

    let results;

    if (agentType) {
      // Test specific agent
      const agent = getAgent(agentType);
      if (!agent) {
        return res.status(400).json({ error: `Agent '${agentType}' not found` });
      }

      const result = await agent({
        userId: req.user._id,
        userProfile,
        memory: {},
        callLLM
      });

      results = [result];
    } else {
      // Test complete message processing with domain classification
      const processingResult = processMessage(message);
      
      if (!processingResult.shouldProcess) {
        return res.json({
          message,
          shouldProcess: false,
          response: processingResult.response,
          classification: processingResult.reasoning,
          suggestedAgents: [],
          results: []
        });
      }

      if (processingResult.agents.length === 0) {
        return res.json({
          message,
          shouldProcess: true,
          response: "Financial domain detected but no specific agents triggered",
          classification: processingResult.reasoning,
          suggestedAgents: [],
          results: [],
          confidence: processingResult.confidence
        });
      }

      const agentConfigs = processingResult.agents.map(agentName => ({ agentName }));
      results = await executeAgents(agentConfigs, {
        userId: req.user._id,
        userProfile,
        memory: {},
        callLLM
      });
    }

    res.json({
      message: 'Agent test completed',
      userMessage: message,
      shouldProcess: true,
      suggestedAgents: agentType ? [agentType] : processingResult?.agents || [],
      transparency: agentType ? null : generateTransparencyMessage(processingResult?.agents || []),
      confidence: processingResult?.confidence || null,
      intentScores: processingResult?.intentScores || null,
      results
    });
  } catch (error) {
    console.error('Agent test error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// @route   GET /api/simulations/history
// @desc    Get user's simulation history
// @access  Private
router.get('/simulations/history', async (req, res) => {
  try {
    const simulations = await SimulationHistory.find({ user: req.user._id })
      .sort({ timestamp: -1 })
      .select('scenarioName scenarioDetails result timestamp')
      .limit(20); // Limit to last 20 simulations

    res.json({ 
      success: true,
      simulations: simulations.map(sim => ({
        id: sim._id,
        scenarioName: sim.scenarioName,
        scenarioDetails: sim.scenarioDetails,
        result: sim.result,
        timestamp: sim.timestamp
      }))
    });
  } catch (error) {
    console.error('Get simulation history error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/chat/:chatId/feedback
// @desc    Submit feedback for a message
// @access  Private
router.post('/:chatId/feedback', [
  body('messageId').notEmpty().withMessage('Message ID is required'),
  body('feedbackType').isIn(['up', 'down']).withMessage('Feedback type must be "up" or "down"'),
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('categories').optional().isArray().withMessage('Categories must be an array'),
  body('comment').optional().isString().isLength({ max: 500 }).withMessage('Comment must be less than 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { messageId, feedbackType, rating, categories, comment } = req.body;
    const chatId = req.params.chatId;

    // Verify chat exists and belongs to user
    const chat = await Chat.findOne({
      _id: chatId,
      user: req.user._id,
      isActive: true
    });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Verify message exists in chat
    const messageExists = chat.messages.some(msg => msg._id.toString() === messageId);
    if (!messageExists) {
      return res.status(404).json({ error: 'Message not found in chat' });
    }

    // Check if feedback already exists for this message (prevent duplicate)
    const existingFeedback = await Feedback.findOne({
      user: req.user._id,
      chat: chatId,
      messageId: messageId
    });

    if (existingFeedback) {
      // Update existing feedback
      existingFeedback.feedbackType = feedbackType;
      if (rating !== undefined) existingFeedback.rating = rating;
      if (categories !== undefined) existingFeedback.categories = categories;
      if (comment !== undefined) existingFeedback.comment = comment;
      await existingFeedback.save();
    } else {
      // Create new feedback
      const feedback = new Feedback({
        user: req.user._id,
        chat: chatId,
        messageId: messageId,
        feedbackType: feedbackType,
        rating: rating || null,
        categories: categories || [],
        comment: comment || null
      });
      await feedback.save();
    }

    // Log feedback (optional, for future TrustEvaluatorAgent integration)
    console.log(`Feedback recorded: ${feedbackType} for message ${messageId} in chat ${chatId}`);

    res.json({
      success: true,
      message: 'Feedback recorded successfully.'
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   DELETE /api/chat/:id
// @desc    Delete a chat
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isActive: false },
      { new: true }
    );

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.json({ message: 'Chat deleted successfully' });
  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router; 