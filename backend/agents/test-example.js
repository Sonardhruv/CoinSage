/**
 * CoinSage Agents - Test Example
 * 
 * This file demonstrates how to use the agents independently
 * for testing and development purposes.
 */

const {
  PlannerAgent,
  RecommenderAgent,
  SimulatorAgent,
  TrustEvaluatorAgent,
  detectIntent,
  executeAgents
} = require('./index');

// Mock LLM function for testing
const mockCallLLM = async (prompt) => {
  console.log('LLM Prompt:', prompt.substring(0, 100) + '...');
  return 'This is a mock LLM response for testing purposes.';
};

// Sample user profile
const sampleUserProfile = {
  _id: 'user123',
  annual_income: 75000,
  risk_tolerance: 'moderate',
  age: 28,
  goals: [
    {
      name: 'Emergency Fund',
      targetAmount: 15000,
      currentAmount: 5000,
      targetDate: new Date('2024-12-31'),
      category: 'savings',
      priority: 'high'
    },
    {
      name: 'House Down Payment',
      targetAmount: 50000,
      currentAmount: 10000,
      targetDate: new Date('2026-06-30'),
      category: 'investment',
      priority: 'medium'
    }
  ]
};

/**
 * Test individual agents
 */
async function testIndividualAgents() {
  console.log('=== Testing Individual Agents ===\n');

  // Test PlannerAgent
  console.log('1. Testing PlannerAgent...');
  try {
    const plannerResult = await PlannerAgent({
      userId: 'user123',
      userProfile: sampleUserProfile,
      memory: {},
      callLLM: mockCallLLM
    });
    console.log('PlannerAgent Result:', JSON.stringify(plannerResult, null, 2));
  } catch (error) {
    console.error('PlannerAgent Error:', error.message);
  }

  console.log('\n2. Testing RecommenderAgent...');
  try {
    const recommenderResult = await RecommenderAgent({
      userId: 'user123',
      userProfile: sampleUserProfile,
      memory: {},
      callLLM: mockCallLLM
    });
    console.log('RecommenderAgent Result:', JSON.stringify(recommenderResult, null, 2));
  } catch (error) {
    console.error('RecommenderAgent Error:', error.message);
  }

  console.log('\n3. Testing SimulatorAgent...');
  try {
    const simulatorResult = await SimulatorAgent({
      userId: 'user123',
      userProfile: sampleUserProfile,
      memory: {},
      callLLM: mockCallLLM,
      scenario: {
        name: 'Job Loss',
        description: 'Simulate 6 months of unemployment'
      }
    });
    console.log('SimulatorAgent Result:', JSON.stringify(simulatorResult, null, 2));
  } catch (error) {
    console.error('SimulatorAgent Error:', error.message);
  }

  console.log('\n4. Testing TrustEvaluatorAgent...');
  try {
    const trustResult = await TrustEvaluatorAgent({
      userId: 'user123',
      userProfile: sampleUserProfile,
      memory: {},
      callLLM: mockCallLLM,
      advice: {
        riskTolerance: 'moderate',
        incomeConsideration: true,
        recommendations: ['Save 20% of income', 'Invest in index funds']
      },
      userFeedback: { rating: 4, comment: 'Good advice' }
    });
    console.log('TrustEvaluatorAgent Result:', JSON.stringify(trustResult, null, 2));
  } catch (error) {
    console.error('TrustEvaluatorAgent Error:', error.message);
  }
}

/**
 * Test intent detection
 */
function testIntentDetection() {
  console.log('\n=== Testing Intent Detection ===\n');

  const testMessages = [
    'Help me create a budget for my monthly expenses',
    'What should I invest in for retirement?',
    'What if I lose my job? How will it affect my finances?',
    'How much should I trust this investment advice?',
    'Hello, how are you today?',
    'I need help with both budgeting and investing'
  ];

  testMessages.forEach((message, index) => {
    const intents = detectIntent(message);
    console.log(`${index + 1}. Message: "${message}"`);
    console.log(`   Detected Intents: ${intents.length > 0 ? intents.join(', ') : 'None'}`);
    console.log('');
  });
}

/**
 * Test multiple agent execution
 */
async function testMultipleAgents() {
  console.log('=== Testing Multiple Agent Execution ===\n');

  const message = 'I need help with budgeting and investment planning for my future';
  const intents = detectIntent(message);
  
  console.log(`Message: "${message}"`);
  console.log(`Detected Intents: ${intents.join(', ')}\n`);

  if (intents.length > 0) {
    const agentConfigs = intents.map(agentName => ({
      agentName,
      params: {}
    }));

    try {
      const results = await executeAgents(agentConfigs, {
        userId: 'user123',
        userProfile: sampleUserProfile,
        memory: {},
        callLLM: mockCallLLM
      });

      console.log('Multi-Agent Results:');
      results.forEach((result, index) => {
        console.log(`\n${index + 1}. ${result.agent}:`);
        console.log(`   Confidence: ${Math.round(result.meta.confidence * 100)}%`);
        console.log(`   Reasoning: ${result.meta.reasoning}`);
        if (result.result.error) {
          console.log(`   Error: ${result.result.error}`);
        } else {
          console.log(`   Key Result: ${JSON.stringify(result.result).substring(0, 100)}...`);
        }
      });
    } catch (error) {
      console.error('Multi-agent execution error:', error.message);
    }
  }
}

/**
 * Run all tests
 */
async function runAllTests() {
  console.log('🚀 Starting CoinSage Agents Test Suite\n');
  
  await testIndividualAgents();
  testIntentDetection();
  await testMultipleAgents();
  
  console.log('\n✅ Test suite completed!');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = {
  testIndividualAgents,
  testIntentDetection,
  testMultipleAgents,
  runAllTests
};
