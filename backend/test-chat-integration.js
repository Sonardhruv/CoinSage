const { processMessageWithAgents } = require('./routes/chat');

// Mock LLM function
const mockCallLLM = async (prompt) => {
  console.log('🤖 LLM Prompt:', prompt.substring(0, 200) + '...');
  return "Based on this windfall scenario analysis, I recommend prioritizing debt repayment, building emergency savings, and investing the remainder in a diversified portfolio.";
};

// Sample user profile
const sampleUserProfile = {
  _id: 'test-user-id',
  annual_income: 75000,
  risk_tolerance: 'moderate',
  goals: [
    {
      name: 'Emergency Fund',
      targetAmount: 15000,
      currentAmount: 5000
    }
  ]
};

async function testChatIntegration() {
  console.log('🔍 Testing Chat Integration with Agentic Processing\n');
  console.log('=' .repeat(60));
  
  const testMessage = "Simulate Winning 10k";
  
  console.log(`📝 Testing Message: "${testMessage}"`);
  
  try {
    const result = await processMessageWithAgents(testMessage, sampleUserProfile, mockCallLLM);
    
    console.log('\n📊 Agentic Processing Result:');
    console.log('Result:', result ? 'SUCCESS' : 'FAILED (returned null)');
    
    if (result) {
      console.log('\n✅ Agentic Processing Details:');
      console.log('- Suggested Agents:', result.suggestedAgents);
      console.log('- Enhanced Response Length:', result.enhancedResponse ? result.enhancedResponse.length : 'N/A');
      console.log('- Agent Results Count:', result.agentResults ? result.agentResults.length : 'N/A');
      
      if (result.agentResults && result.agentResults.length > 0) {
        console.log('\n🎯 Agent Results:');
        result.agentResults.forEach((agentResult, index) => {
          console.log(`  ${index + 1}. ${agentResult.agent}:`);
          console.log(`     Confidence: ${Math.round(agentResult.meta.confidence * 100)}%`);
          console.log(`     Has Error: ${agentResult.result.error ? 'YES' : 'NO'}`);
        });
      }
      
      console.log('\n📝 Enhanced Response Preview:');
      console.log(result.enhancedResponse ? result.enhancedResponse.substring(0, 300) + '...' : 'No enhanced response');
    } else {
      console.log('\n❌ Agentic Processing Failed - Will fall back to standard LLM');
    }
    
  } catch (error) {
    console.log('\n❌ Error in agentic processing:', error.message);
    console.log('Stack trace:', error.stack);
  }
}

testChatIntegration().catch(console.error);
