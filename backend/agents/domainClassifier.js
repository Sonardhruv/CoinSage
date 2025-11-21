/**
 * CoinSage Domain Classifier
 * 
 * This module determines whether a user query is within the financial domain
 * and should be processed by CoinSage agents. It acts as a gatekeeper to ensure
 * only financial-related queries are processed.
 */

/**
 * Financial domain keywords and patterns
 */
const FINANCIAL_KEYWORDS = {
  // Budget and Planning
  budget: ['budget', 'planning', 'allocate', 'spending', 'expenses', 'income', 'cash flow'],
  
  // Investment and Savings
  investment: ['invest', 'savings', 'portfolio', 'fund', 'stocks', 'bonds', 'mutual fund', 'etf'],
  
  // Financial Goals
  goals: ['goal', 'target', 'save for', 'retirement', 'emergency fund', 'down payment'],
  
  // Risk and Insurance
  risk: ['risk', 'insurance', 'protection', 'coverage', 'premium', 'deductible'],
  
  // Debt and Credit
  debt: ['debt', 'credit', 'loan', 'mortgage', 'interest', 'payment', 'balance'],
  
  // Financial Analysis
  analysis: ['analyze', 'review', 'track', 'monitor', 'report', 'statement', 'balance sheet'],
  
  // Life Events
  lifeEvents: ['job loss', 'unemployment', 'medical', 'emergency', 'bonus', 'windfall', 'inheritance'],
  
  // Financial Products
  products: ['account', 'bank', 'credit card', 'checking', 'savings', 'cd', 'annuity'],
  
  // Economic Terms
  economic: ['inflation', 'interest rate', 'market', 'economy', 'recession', 'growth'],
  
  // Personal Finance
  personal: ['money', 'finance', 'financial', 'wealth', 'net worth', 'assets', 'liabilities']
};

/**
 * Non-financial domain patterns to explicitly reject
 */
const NON_FINANCIAL_PATTERNS = [
  // Weather and Environment
  /\b(weather|temperature|rain|snow|climate|forecast)\b/i,
  
  // Entertainment and Media
  /\b(movie|film|music|song|book|game|entertainment|joke|funny)\b/i,
  
  // Cooking and Food
  /\b(cook|recipe|food|meal|kitchen|ingredient|chef)\b/i,
  
  // Travel and Transportation
  /\b(travel|trip|vacation|flight|hotel|car|transport)\b/i,
  
  // Health and Medical (non-financial)
  /\b(health|medical|doctor|hospital|medicine|symptom|diagnosis)\b/i,
  
  // Technology (non-financial)
  /\b(computer|software|programming|code|app|website|internet)\b/i,
  
  // Sports and Recreation
  /\b(sport|game|team|player|score|match|exercise)\b/i,
  
  // Education (non-financial)
  /\b(study|learn|school|university|course|lesson|homework)\b/i,
  
  // General Questions
  /\b(what is|how to|tell me about|explain|define)\b/i
];

/**
 * Classify if a message is within the financial domain
 * @param {string} message - User message to classify
 * @returns {Object} Classification result with domain, confidence, and reasoning
 */
function classifyDomain(message) {
  const lowerMessage = message.toLowerCase();
  let financialScore = 0;
  let nonFinancialScore = 0;
  const matchedKeywords = [];
  const matchedNonFinancial = [];
  
  // Check for financial keywords
  for (const [category, keywords] of Object.entries(FINANCIAL_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerMessage.includes(keyword)) {
        financialScore += 1;
        matchedKeywords.push(`${category}: ${keyword}`);
      }
    }
  }
  
  // Check for non-financial patterns
  for (const pattern of NON_FINANCIAL_PATTERNS) {
    if (pattern.test(message)) {
      nonFinancialScore += 1;
      matchedNonFinancial.push(pattern.source);
    }
  }
  
  // Calculate confidence and determine domain
  const totalScore = financialScore + nonFinancialScore;
  const confidence = totalScore > 0 ? Math.abs(financialScore - nonFinancialScore) / totalScore : 0;
  
  let domain = 'unknown';
  let reasoning = '';
  
  if (financialScore > nonFinancialScore) {
    domain = 'financial';
    reasoning = `Financial domain detected with ${financialScore} financial indicators: ${matchedKeywords.join(', ')}`;
  } else if (nonFinancialScore > financialScore) {
    domain = 'non-financial';
    reasoning = `Non-financial domain detected with ${nonFinancialScore} non-financial indicators: ${matchedNonFinancial.join(', ')}`;
  } else {
    domain = 'ambiguous';
    reasoning = `Ambiguous query with equal financial (${financialScore}) and non-financial (${nonFinancialScore}) indicators`;
  }
  
  return {
    domain,
    confidence: Math.round(confidence * 100) / 100,
    reasoning,
    financialScore,
    nonFinancialScore,
    matchedKeywords,
    matchedNonFinancial
  };
}

/**
 * Check if a message should be processed by CoinSage agents
 * @param {string} message - User message to check
 * @returns {Object} Processing decision with explanation
 */
function shouldProcessMessage(message) {
  const classification = classifyDomain(message);
  
  // Define processing rules
  const shouldProcess = classification.domain === 'financial' && classification.confidence >= 0.3;
  
  let response = '';
  if (!shouldProcess) {
    if (classification.domain === 'non-financial') {
      response = `I'm CoinSage, a specialized financial advisor. I can't help with ${classification.matchedNonFinancial.length > 0 ? 'that type of query' : 'non-financial questions'}. I focus on budgeting, investing, financial planning, and risk analysis. How can I help you with your finances?`;
    } else if (classification.domain === 'ambiguous') {
      response = `I'm CoinSage, your financial advisor. Your query seems unclear. Could you please rephrase it in terms of your financial goals, budget, investments, or financial planning needs?`;
    } else {
      response = `I'm CoinSage, your financial advisor. I specialize in financial planning, budgeting, investing, and risk analysis. How can I help you with your finances?`;
    }
  }
  
  return {
    shouldProcess,
    classification,
    response,
    agentInfo: shouldProcess ? 'Query will be processed by specialized financial agents' : 'Query rejected - outside financial domain'
  };
}

/**
 * Get available financial domains and capabilities
 * @returns {Object} Information about CoinSage's capabilities
 */
function getCapabilities() {
  return {
    name: 'CoinSage',
    description: 'AI-powered financial advisor with specialized agents',
    domains: Object.keys(FINANCIAL_KEYWORDS),
    capabilities: [
      'Budget planning and allocation',
      'Investment recommendations',
      'Financial goal setting and tracking',
      'Risk assessment and scenario simulation',
      'Trust evaluation and confidence scoring',
      'Personalized financial advice'
    ],
    limitations: [
      'Only handles financial queries',
      'Cannot provide non-financial advice',
      'Not a substitute for professional financial advice'
    ]
  };
}

module.exports = {
  classifyDomain,
  shouldProcessMessage,
  getCapabilities,
  FINANCIAL_KEYWORDS,
  NON_FINANCIAL_PATTERNS
};
