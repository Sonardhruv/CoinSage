/**
 * CoinSage Agentic Architecture - Core Agents
 * 
 * This module contains specialized agents for financial planning and advice:
 * - PlannerAgent: Budget allocation and financial planning
 * - RecommenderAgent: Investment and savings recommendations
 * - SimulatorAgent: Life event scenario simulation
 * - TrustEvaluatorAgent: Confidence and trust evaluation
 * 
 * Each agent follows a consistent interface:
 * - Input: { userId, userProfile, memory, callLLM }
 * - Output: { agent: "<name>", result: {...}, meta: {...} }
 */

/**
 * PlannerAgent - Creates budget allocations based on user profile and goals
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {Object} params.userProfile - User profile with income, goals, etc.
 * @param {Object} params.memory - Agent memory/context (for future use)
 * @param {Function} params.callLLM - LLM function for AI refinement
 * @returns {Object} Agent result with budget allocation
 */
async function PlannerAgent({ userId, userProfile, memory = {}, callLLM }) {
  try {
    const { annual_income, risk_tolerance, goals = [] } = userProfile;
    
    // Rule-based budget allocation (50/30/20 rule with modifications)
    const monthlyIncome = annual_income / 12;
    
    // Base allocation percentages
    let allocations = {
      essentials: 0.50,      // Housing, utilities, food, transportation
      discretionary: 0.30,   // Entertainment, shopping, dining
      savings: 0.20          // Emergency fund, investments, debt repayment
    };
    
    // Adjust based on risk tolerance
    if (risk_tolerance === 'conservative') {
      allocations.savings = 0.25;
      allocations.discretionary = 0.25;
    } else if (risk_tolerance === 'aggressive') {
      allocations.savings = 0.30;
      allocations.discretionary = 0.20;
    }
    
    // Calculate amounts
    const budgetAllocation = {
      essentials: Math.round(monthlyIncome * allocations.essentials),
      discretionary: Math.round(monthlyIncome * allocations.discretionary),
      savings: Math.round(monthlyIncome * allocations.savings),
      total: monthlyIncome
    };
    
    // Optional LLM refinement for goal-specific adjustments
    let llmRefinement = null;
    if (callLLM && goals.length > 0) {
      try {
        const prompt = `Given a monthly income of ₹${monthlyIncome} and these financial goals: ${JSON.stringify(goals)}, 
        suggest specific adjustments to this budget allocation: ${JSON.stringify(budgetAllocation)}. 
        Focus on practical, actionable advice.`;
        
        llmRefinement = await callLLM(prompt);
      } catch (error) {
        console.warn('LLM refinement failed, using rule-based allocation:', error.message);
      }
    }
    
    return {
      agent: "PlannerAgent",
      result: {
        budgetAllocation,
        monthlyIncome,
        riskTolerance: risk_tolerance,
        llmRefinement,
        recommendations: [
          "Start with the 50/30/20 rule as a foundation",
          "Adjust based on your specific goals and circumstances",
          "Review and adjust monthly based on actual spending"
        ]
      },
      meta: {
        confidence: 0.92,
        reasoning: "Rule-based allocation with optional LLM refinement",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      agent: "PlannerAgent",
      result: { error: "Failed to create budget allocation" },
      meta: { error: error.message, confidence: 0 }
    };
  }
}

/**
 * RecommenderAgent - Suggests investments and savings strategies
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {Object} params.userProfile - User profile
 * @param {Object} params.memory - Agent memory/context
 * @param {Function} params.callLLM - LLM function for AI recommendations
 * @returns {Object} Agent result with investment recommendations
 */
async function RecommenderAgent({ userId, userProfile, memory = {}, callLLM }) {
  try {
    const { annual_income, risk_tolerance, age, goals = [] } = userProfile;
    
    // Rule-based investment recommendations
    const recommendations = {
      emergencyFund: {
        target: Math.round(annual_income * 0.06), // 6 months of income
        priority: "high",
        description: "Emergency fund for unexpected expenses"
      },
      retirement: {
        target: Math.round(annual_income * 0.15), // 15% of income
        priority: "high",
        description: "Retirement savings (401k, IRA)"
      },
      investments: {
        conservative: {
          bonds: 0.60,
          stocks: 0.30,
          cash: 0.10
        },
        moderate: {
          bonds: 0.40,
          stocks: 0.50,
          cash: 0.10
        },
        aggressive: {
          bonds: 0.20,
          stocks: 0.70,
          cash: 0.10
        }
      }
    };
    
    // Get risk-appropriate allocation
    const investmentAllocation = recommendations.investments[risk_tolerance] || 
                                recommendations.investments.moderate;
    
    // LLM enhancement for personalized advice
    let personalizedAdvice = null;
    if (callLLM) {
      try {
        const prompt = `As a financial advisor, provide personalized investment advice for:
        - Annual income: ₹${annual_income}
        - Risk tolerance: ${risk_tolerance}
        - Age: ${age || 'not specified'}
        - Goals: ${JSON.stringify(goals)}
        
        Focus on specific, actionable investment strategies and account types.`;
        
        personalizedAdvice = await callLLM(prompt);
      } catch (error) {
        console.warn('LLM advice generation failed:', error.message);
      }
    }
    
    return {
      agent: "RecommenderAgent",
      result: {
        emergencyFund: recommendations.emergencyFund,
        retirementSavings: recommendations.retirement,
        investmentAllocation,
        riskTolerance: risk_tolerance,
        personalizedAdvice,
        generalTips: [
          "Start with employer-sponsored retirement plans",
          "Consider index funds for broad market exposure",
          "Diversify across different asset classes",
          "Review and rebalance portfolio annually"
        ]
      },
      meta: {
        confidence: 0.88,
        reasoning: "Risk-based allocation with personalized LLM advice",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      agent: "RecommenderAgent",
      result: { error: "Failed to generate recommendations" },
      meta: { error: error.message, confidence: 0 }
    };
  }
}

/**
 * SimulatorAgent - Runs life event scenarios and calculates financial impact
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {Object} params.userProfile - User profile
 * @param {Object} params.memory - Agent memory/context
 * @param {Function} params.callLLM - LLM function for scenario analysis
 * @param {Object} params.scenario - Scenario to simulate (optional)
 * @returns {Object} Agent result with scenario analysis
 */
async function SimulatorAgent({ userId, userProfile, memory = {}, callLLM, scenario = null, lastSimulation = null }) {
  try {
    const { annual_income, risk_tolerance, goals = [] } = userProfile;
    const monthlyIncome = annual_income / 12;
    
    let scenarios = [];
    
    // Handle rerun request
    if (scenario && scenario.type === 'rerun' && lastSimulation) {
      scenarios = [lastSimulation.scenarioDetails];
    }
    // Handle parsed scenario from user input
    else if (scenario && scenario.type !== 'rerun') {
      // Calculate emergency fund needed for job loss scenarios
      if (scenario.type === 'job_loss' && scenario.impact.emergencyFundNeeded === null) {
        scenario.impact.emergencyFundNeeded = monthlyIncome * scenario.impact.duration;
      }
      scenarios = [scenario];
    }
    // Fallback to predefined scenarios
    else {
      scenarios = [
        {
          name: "Job Loss",
          description: "Simulate 3 months of unemployment",
          impact: {
            incomeReduction: 1.0, // 100% income loss
            duration: 3, // months
            emergencyFundNeeded: monthlyIncome * 3
          }
        },
        {
          name: "Medical Emergency",
          description: "Unexpected medical expense",
          impact: {
            cost: 5000,
            insuranceCoverage: 0.8, // 80% coverage
            outOfPocket: 1000
          }
        },
        {
          name: "Bonus Windfall",
          description: "Unexpected bonus or inheritance",
          impact: {
            amount: annual_income * 0.2, // 20% of annual income
            taxRate: 0.25, // 25% tax
            netAmount: annual_income * 0.15
          }
        }
      ];
    }
    
    const simulationResults = [];
    
    for (const scenario of scenarios) {
      let analysis = {
        scenario: scenario.name,
        description: scenario.description,
        financialImpact: scenario.impact,
        recommendations: []
      };
      
      // Rule-based recommendations
      if (scenario.name === "Job Loss") {
        analysis.recommendations = [
          "Maintain 6-12 months of expenses in emergency fund",
          "Reduce discretionary spending immediately",
          "Consider temporary work or side gigs",
          "Review and pause non-essential subscriptions"
        ];
      } else if (scenario.name === "Medical Emergency") {
        analysis.recommendments = [
          "Ensure adequate health insurance coverage",
          "Build medical emergency fund",
          "Consider health savings account (HSA)",
          "Review medical bill for accuracy"
        ];
      } else if (scenario.name === "Bonus Windfall") {
        analysis.recommendations = [
          "Pay off high-interest debt first",
          "Boost emergency fund",
          "Invest in retirement accounts",
          "Consider charitable giving"
        ];
      }
      
      // LLM enhancement for scenario-specific advice
      if (callLLM) {
        try {
          const prompt = `Analyze this financial scenario: ${scenario.name} - ${scenario.description}
          
          User profile:
          - Annual income: ₹${annual_income}
          - Risk tolerance: ${risk_tolerance}
          - Current goals: ${JSON.stringify(goals)}
          
          Provide specific, actionable advice for managing this scenario.`;
          
          const llmAdvice = await callLLM(prompt);
          analysis.llmAdvice = llmAdvice;
        } catch (error) {
          console.warn('LLM scenario analysis failed:', error.message);
        }
      }
      
      simulationResults.push(analysis);
    }
    
    return {
      agent: "SimulatorAgent",
      result: {
        scenarios: simulationResults,
        currentMonthlyIncome: monthlyIncome,
        emergencyFundRecommendation: monthlyIncome * 6
      },
      meta: {
        confidence: 0.85,
        reasoning: "Scenario-based analysis with rule-based and LLM recommendations",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      agent: "SimulatorAgent",
      result: { error: "Failed to run scenario simulation" },
      meta: { error: error.message, confidence: 0 }
    };
  }
}

/**
 * TrustEvaluatorAgent - Evaluates advice confidence and trustworthiness
 * @param {Object} params
 * @param {string} params.userId - User ID
 * @param {Object} params.userProfile - User profile
 * @param {Object} params.memory - Agent memory/context
 * @param {Function} params.callLLM - LLM function for trust analysis
 * @param {Object} params.advice - Advice to evaluate
 * @param {Object} params.userFeedback - Previous user feedback (optional)
 * @returns {Object} Agent result with trust evaluation
 */
async function TrustEvaluatorAgent({ userId, userProfile, memory = {}, callLLM, advice, userFeedback = null }) {
  try {
    // Rule-based trust scoring
    let trustScore = 0.85; // Base score
    let confidenceFactors = [];
    let riskFactors = [];
    
    // Evaluate advice quality based on user profile match
    if (advice && userProfile) {
      // Check if advice aligns with user's risk tolerance
      if (advice.riskTolerance && advice.riskTolerance === userProfile.risk_tolerance) {
        trustScore += 0.1;
        confidenceFactors.push("Advice aligns with user's risk tolerance");
      }
      
      // Check if advice considers user's income level
      if (advice.incomeConsideration && userProfile.annual_income > 0) {
        trustScore += 0.1;
        confidenceFactors.push("Advice considers user's income level");
      }
      
      // Check for specific, actionable recommendations
      if (advice.recommendations && Array.isArray(advice.recommendations) && advice.recommendations.length > 0) {
        trustScore += 0.1;
        confidenceFactors.push("Advice includes specific recommendations");
      }
    }
    
    // Consider user feedback if available
    if (userFeedback) {
      if (userFeedback.rating > 3) {
        trustScore += 0.1;
        confidenceFactors.push("Positive user feedback received");
      } else if (userFeedback.rating < 3) {
        trustScore -= 0.1;
        riskFactors.push("Negative user feedback received");
      }
    }
    
    // Cap trust score between 0 and 1
    trustScore = Math.max(0, Math.min(1, trustScore));
    
    // LLM evaluation for nuanced trust assessment
    let llmTrustAnalysis = null;
    if (callLLM && advice) {
      try {
        const prompt = `Evaluate the trustworthiness and confidence level of this financial advice:
        
        Advice: ${JSON.stringify(advice)}
        User Profile: ${JSON.stringify(userProfile)}
        User Feedback: ${JSON.stringify(userFeedback)}
        
        Provide a brief analysis of the advice quality, potential risks, and confidence level.`;
        
        llmTrustAnalysis = await callLLM(prompt);
      } catch (error) {
        console.warn('LLM trust analysis failed:', error.message);
      }
    }
    
    return {
      agent: "TrustEvaluatorAgent",
      result: {
        trustScore: Math.round(trustScore * 100) / 100,
        confidenceLevel: trustScore > 0.8 ? "high" : trustScore > 0.6 ? "medium" : "low",
        confidenceFactors,
        riskFactors,
        llmTrustAnalysis,
        recommendations: [
          "Always verify advice with multiple sources",
          "Consider consulting a licensed financial advisor for major decisions",
          "Review advice periodically as circumstances change"
        ]
      },
      meta: {
        confidence: trustScore,
        reasoning: "Rule-based scoring with LLM analysis",
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    return {
      agent: "TrustEvaluatorAgent",
      result: { error: "Failed to evaluate trust" },
      meta: { error: error.message, confidence: 0 }
    };
  }
}

module.exports = {
  PlannerAgent,
  RecommenderAgent,
  SimulatorAgent,
  TrustEvaluatorAgent
};
