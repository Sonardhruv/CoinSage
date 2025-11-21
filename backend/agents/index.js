/**
 * CoinSage Agentic Architecture - Agent Index
 * 
 * This module exports all available agents for easy importing.
 * Each agent follows a consistent interface and can be used independently.
 */

const {
  PlannerAgent,
  RecommenderAgent,
  SimulatorAgent,
  TrustEvaluatorAgent
} = require('./agents.js');

const { shouldProcessMessage, getCapabilities } = require('./domainClassifier');

/**
 * Agent registry for easy lookup and execution
 */
const agentRegistry = {
  planner: PlannerAgent,
  recommender: RecommenderAgent,
  simulator: SimulatorAgent,
  trustEvaluator: TrustEvaluatorAgent
};

/**
 * Agent descriptions for transparency
 */
const agentDescriptions = {
  planner: {
    name: 'PlannerAgent',
    description: 'Creates personalized budget allocations and financial plans',
    capabilities: [
      '50/30/20 rule budget allocation',
      'Risk tolerance adjustments',
      'Goal-specific refinements',
      'Monthly income calculations'
    ],
    keywords: ['budget', 'planning', 'allocate', 'spending', 'expenses', 'income']
  },
  recommender: {
    name: 'RecommenderAgent',
    description: 'Suggests investment strategies and savings recommendations',
    capabilities: [
      'Emergency fund recommendations',
      'Retirement savings targets',
      'Risk-based investment allocations',
      'Portfolio diversification advice'
    ],
    keywords: ['invest', 'savings', 'portfolio', 'fund', 'stocks', 'bonds']
  },
  simulator: {
    name: 'SimulatorAgent',
    description: 'Runs life event scenarios and calculates financial impact',
    capabilities: [
      'Job loss scenario simulation',
      'Medical emergency impact analysis',
      'Windfall opportunity evaluation',
      'Risk stress testing'
    ],
    keywords: ['what if', 'scenario', 'simulate', 'emergency', 'job loss', 'medical']
  },
  trustEvaluator: {
    name: 'TrustEvaluatorAgent',
    description: 'Evaluates advice confidence and trustworthiness',
    capabilities: [
      'Confidence level assessment',
      'Trust scoring',
      'Risk factor analysis',
      'Recommendation validation'
    ],
    keywords: ['trust', 'confidence', 'reliable', 'verify', 'validate']
  }
};

/**
 * Get all available agents
 * @returns {Object} Object containing all agent functions
 */
function getAllAgents() {
  return {
    PlannerAgent,
    RecommenderAgent,
    SimulatorAgent,
    TrustEvaluatorAgent
  };
}

/**
 * Get a specific agent by name
 * @param {string} agentName - Name of the agent to retrieve
 * @returns {Function|null} Agent function or null if not found
 */
function getAgent(agentName) {
  const normalizedName = agentName.toLowerCase().replace(/([A-Z])/g, '_$1').toLowerCase();
  return agentRegistry[normalizedName] || null;
}

/**
 * Get agent description and capabilities
 * @param {string} agentName - Name of the agent
 * @returns {Object|null} Agent description or null if not found
 */
function getAgentDescription(agentName) {
  const normalizedName = agentName.toLowerCase().replace(/([A-Z])/g, '_$1').toLowerCase();
  return agentDescriptions[normalizedName] || null;
}

/**
 * Execute multiple agents in sequence
 * @param {Array} agentConfigs - Array of agent configurations
 * @param {Object} sharedParams - Shared parameters for all agents
 * @returns {Array} Array of agent results
 */
async function executeAgents(agentConfigs, sharedParams) {
  const results = [];
  
  for (const config of agentConfigs) {
    const { agentName, params = {} } = config;
    const agent = getAgent(agentName);
    
    if (agent) {
      try {
        const result = await agent({
          ...sharedParams,
          ...params
        });
        results.push(result);
      } catch (error) {
        results.push({
          agent: agentName,
          result: { error: error.message },
          meta: { error: error.message, confidence: 0 }
        });
      }
    } else {
      results.push({
        agent: agentName,
        result: { error: `Agent '${agentName}' not found` },
        meta: { error: `Agent '${agentName}' not found`, confidence: 0 }
      });
    }
  }
  
  return results;
}

/**
 * Enhanced intent detection with confidence scoring
 * @param {string} message - User message to analyze
 * @returns {Object} Intent detection result with agents and confidence
 */
function detectIntent(message) {
  const lowerMessage = message.toLowerCase();
  const detectedIntents = [];
  const intentScores = {};
  
  // Enhanced budget planning intent detection
  const budgetKeywords = ['budget', 'plan', 'allocate', 'spending', 'expenses', 'income', 'cash flow'];
  const budgetScore = budgetKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
  if (budgetScore > 0) {
    detectedIntents.push('planner');
    // Boost confidence: minimum 0.75 for any match, scale up with more matches
    intentScores.planner = Math.min(0.95, 0.75 + (budgetScore * 0.15));
  }
  
  // Enhanced investment recommendations intent detection
  const investmentKeywords = ['invest', 'savings', 'portfolio', 'fund', 'stocks', 'bonds', 'mutual fund', 'etf', 'retirement'];
  const investmentScore = investmentKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
  if (investmentScore > 0) {
    detectedIntents.push('recommender');
    // Boost confidence: minimum 0.75 for any match, scale up with more matches
    intentScores.recommender = Math.min(0.95, 0.75 + (investmentScore * 0.15));
  }
  
  // Enhanced scenario simulation intent detection
  const simulationKeywords = [
    'what if', 'scenario', 'simulate', 'emergency', 'lose my job', 'job loss',
    'medical', 'bonus', 'windfall', 'expense', 'unemployment', 'layoff',
    'hospital', 'surgery', 'inheritance', 'lottery', 'rerun last simulation',
    'last simulation', 'stress test', 'risk scenario'
  ];
  const simulationScore = simulationKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
  if (simulationScore > 0) {
    detectedIntents.push('simulator');
    // Boost confidence: minimum 0.75 for any match, scale up with more matches
    intentScores.simulator = Math.min(0.95, 0.75 + (simulationScore * 0.15));
  }
  
  // Enhanced trust evaluation intent detection
  const trustKeywords = ['trust', 'confidence', 'reliable', 'verify', 'validate', 'accurate', 'certainty'];
  const trustScore = trustKeywords.filter(keyword => lowerMessage.includes(keyword)).length;
  if (trustScore > 0) {
    detectedIntents.push('trustEvaluator');
    // Boost confidence: minimum 0.75 for any match, scale up with more matches
    intentScores.trustEvaluator = Math.min(0.95, 0.75 + (trustScore * 0.15));
  }
  
  // Calculate overall confidence - use max score with boost
  const scores = Object.values(intentScores);
  const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
  // Boost max score but cap at 0.98 (leave room for higher scores)
  const overallConfidence = detectedIntents.length > 0 ? Math.min(0.98, maxScore * 1.15) : 0;
  
  return {
    agents: detectedIntents,
    confidence: Math.round(overallConfidence * 100) / 100,
    intentScores,
    reasoning: detectedIntents.length > 0 
      ? `Detected intents: ${detectedIntents.join(', ')} with confidence scores: ${JSON.stringify(intentScores)}`
      : 'No specific financial intent detected'
  };
}

/**
 * Process message with domain classification and intent detection
 * @param {string} message - User message to process
 * @returns {Object} Complete processing result
 */
function processMessage(message) {
  // First, check if message is within financial domain
  const domainCheck = shouldProcessMessage(message);
  
  if (!domainCheck.shouldProcess) {
    return {
      shouldProcess: false,
      response: domainCheck.response,
      agents: [],
      confidence: 0,
      reasoning: domainCheck.classification.reasoning
    };
  }
  
  // If financial domain, detect specific intents
  const intentResult = detectIntent(message);
  
  return {
    shouldProcess: true,
    agents: intentResult.agents,
    confidence: intentResult.confidence,
    reasoning: intentResult.reasoning,
    intentScores: intentResult.intentScores,
    agentInfo: intentResult.agents.map(agent => getAgentDescription(agent)).filter(Boolean)
  };
}

/**
 * Generate agent transparency message
 * @param {Array} agents - Array of agent names
 * @returns {string} Formatted transparency message
 */
function generateTransparencyMessage(agents) {
  if (!agents || agents.length === 0) {
    return "I'm processing your request using my general financial knowledge.";
  }
  
  const agentInfos = agents.map(agentName => {
    const desc = getAgentDescription(agentName);
    return desc ? `${desc.name}: ${desc.description}` : agentName;
  });
  
  return `I'm processing your request using these specialized agents:\n${agentInfos.map(info => `• ${info}`).join('\n')}`;
}

module.exports = {
  // Individual agents
  PlannerAgent,
  RecommenderAgent,
  SimulatorAgent,
  TrustEvaluatorAgent,
  
  // Utility functions
  getAllAgents,
  getAgent,
  getAgentDescription,
  executeAgents,
  detectIntent,
  processMessage,
  generateTransparencyMessage,
  getCapabilities,
  
  // Agent registry and descriptions
  agentRegistry,
  agentDescriptions
};
