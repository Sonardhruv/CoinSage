/**
 * Test Script for CoinSage Domain-Specific Agentic Architecture
 * 
 * This script demonstrates the new domain classification and agent transparency features.
 * Run with: node test-domain-specific.js
 */

const { processMessage, generateTransparencyMessage, getCapabilities } = require('./agents');
const { classifyDomain, shouldProcessMessage } = require('./agents/domainClassifier');

// Test queries covering different scenarios
const testQueries = [
  // Financial queries that should be processed
  "Help me create a budget for my monthly expenses",
  "What should I invest my savings in?",
  "What if I lose my job? How will it affect my finances?",
  "How much should I trust this investment advice?",
  "I need help planning for retirement",
  "What's the best way to save for a down payment?",
  
  // Non-financial queries that should be rejected
  "What's the weather like today?",
  "Tell me a joke",
  "How do I cook pasta?",
  "What's the best movie to watch?",
  "How do I fix my computer?",
  "What's the capital of France?",
  
  // Ambiguous queries
  "What should I do?",
  "Can you help me?",
  "I need advice",
  "What's your opinion?"
];

console.log('🤖 CoinSage Domain-Specific Agentic Architecture Test\n');
console.log('=' .repeat(60));

// Test domain classification
console.log('\n📊 DOMAIN CLASSIFICATION TEST');
console.log('-'.repeat(40));

testQueries.forEach((query, index) => {
  console.log(`\n${index + 1}. Query: "${query}"`);
  
  const classification = classifyDomain(query);
  const processing = shouldProcessMessage(query);
  
  console.log(`   Domain: ${classification.domain}`);
  console.log(`   Confidence: ${Math.round(classification.confidence * 100)}%`);
  console.log(`   Should Process: ${processing.shouldProcess ? '✅ YES' : '❌ NO'}`);
  
  if (processing.shouldProcess) {
    const intentResult = processMessage(query);
    console.log(`   Agents: ${intentResult.agents.join(', ') || 'None'}`);
    console.log(`   Intent Scores: ${JSON.stringify(intentResult.intentScores)}`);
  } else {
    console.log(`   Response: ${processing.response}`);
  }
});

// Test agent transparency
console.log('\n\n🔍 AGENT TRANSPARENCY TEST');
console.log('-'.repeat(40));

const financialQueries = testQueries.filter(query => {
  const processing = shouldProcessMessage(query);
  return processing.shouldProcess;
});

financialQueries.slice(0, 3).forEach((query, index) => {
  console.log(`\n${index + 1}. Query: "${query}"`);
  
  const result = processMessage(query);
  const transparency = generateTransparencyMessage(result.agents);
  
  console.log(`   Agents Used: ${result.agents.join(', ') || 'None'}`);
  console.log(`   Transparency Message: ${transparency}`);
  console.log(`   Confidence: ${Math.round(result.confidence * 100)}%`);
});

// Test capabilities
console.log('\n\n📋 COIN SAGE CAPABILITIES');
console.log('-'.repeat(40));

const capabilities = getCapabilities();
console.log(`Name: ${capabilities.name}`);
console.log(`Description: ${capabilities.description}`);
console.log(`\nFinancial Domains:`);
capabilities.domains.forEach(domain => {
  console.log(`  • ${domain}`);
});

console.log(`\nCapabilities:`);
capabilities.capabilities.forEach(capability => {
  console.log(`  • ${capability}`);
});

console.log(`\nLimitations:`);
capabilities.limitations.forEach(limitation => {
  console.log(`  • ${limitation}`);
});

// Test specific agent scenarios
console.log('\n\n🎯 SPECIFIC AGENT SCENARIOS');
console.log('-'.repeat(40));

const agentScenarios = [
  {
    query: "Create a budget for my $60,000 annual income",
    expectedAgents: ['planner'],
    description: "Budget planning scenario"
  },
  {
    query: "How should I invest my $10,000 savings?",
    expectedAgents: ['recommender'],
    description: "Investment recommendation scenario"
  },
  {
    query: "What if I lose my job and can't find work for 6 months?",
    expectedAgents: ['simulator'],
    description: "Life event simulation scenario"
  },
  {
    query: "How much should I trust this financial advice?",
    expectedAgents: ['trustEvaluator'],
    description: "Trust evaluation scenario"
  },
  {
    query: "Help me plan my budget and also suggest investments",
    expectedAgents: ['planner', 'recommender'],
    description: "Multi-agent scenario"
  }
];

agentScenarios.forEach((scenario, index) => {
  console.log(`\n${index + 1}. ${scenario.description}`);
  console.log(`   Query: "${scenario.query}"`);
  
  const result = processMessage(scenario.query);
  const transparency = generateTransparencyMessage(result.agents);
  
  console.log(`   Expected Agents: ${scenario.expectedAgents.join(', ')}`);
  console.log(`   Actual Agents: ${result.agents.join(', ') || 'None'}`);
  console.log(`   Match: ${JSON.stringify(result.agents.sort()) === JSON.stringify(scenario.expectedAgents.sort()) ? '✅' : '❌'}`);
  console.log(`   Transparency: ${transparency}`);
});

console.log('\n\n✅ Test completed!');
console.log('\nKey Features Demonstrated:');
console.log('• Domain classification for financial vs non-financial queries');
console.log('• Intent detection for specific financial agents');
console.log('• Agent transparency and confidence scoring');
console.log('• Rejection of non-financial queries with helpful responses');
console.log('• Multi-agent processing for complex queries');
