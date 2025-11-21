# CoinSage Domain-Specific Agentic Architecture

This directory contains the agentic architecture implementation for CoinSage, providing **domain-specific financial advisory capabilities** through modular, independent agents with **complete transparency**.

## Overview

CoinSage now features a **true domain-specific agentic architecture** that:

✅ **Only processes financial queries** - rejects non-financial questions  
✅ **Shows which agents are used** - complete transparency in decision-making  
✅ **Provides confidence scoring** - users know how much to trust the advice  
✅ **Routes to specialized agents** - based on precise intent detection  

## Core Components

### 1. Domain Classifier (`domainClassifier.js`)
- **Gatekeeper** that determines if queries are financial-related
- **Rejects non-financial queries** with helpful responses
- **Provides domain confidence scoring**

### 2. Enhanced Intent Detection
- **Precise keyword matching** for financial domains
- **Confidence scoring** for each detected intent
- **Multi-agent routing** for complex queries

### 3. Agent Transparency
- **Shows which agents are processing** each query
- **Displays agent descriptions** and capabilities
- **Provides confidence levels** for recommendations

## Specialized Agents

The agentic architecture consists of four specialized agents that work together to provide comprehensive financial advice:

1. **PlannerAgent** - Budget allocation and financial planning
2. **RecommenderAgent** - Investment and savings recommendations  
3. **SimulatorAgent** - Life event scenario simulation
4. **TrustEvaluatorAgent** - Confidence and trust evaluation

## Architecture

### Agent Interface

All agents follow a consistent interface:

```javascript
async function AgentName({ userId, userProfile, memory, callLLM, ...additionalParams }) {
  // Agent logic here
  return {
    agent: "AgentName",
    result: { /* agent-specific results */ },
    meta: { 
      confidence: 0.85,
      reasoning: "Explanation of approach",
      timestamp: new Date().toISOString()
    }
  };
}
```

### Parameters

- `userId` (string): User identifier
- `userProfile` (object): User profile with income, goals, risk tolerance, etc.
- `memory` (object): Agent memory/context (for future persistent memory implementation)
- `callLLM` (function): LLM function for AI enhancement
- Additional parameters specific to each agent

### Response Format

All agents return a standardized response object:

```javascript
{
  agent: "AgentName",
  result: {
    // Agent-specific data
  },
  meta: {
    confidence: 0.85,        // Confidence score (0-1)
    reasoning: "string",     // Explanation of approach
    timestamp: "ISO string"  // Timestamp
  }
}
```

## Agents

### PlannerAgent

Creates budget allocations based on user income, goals, and risk profile.

**Features:**
- Rule-based budget allocation (50/30/20 rule with modifications)
- Risk tolerance adjustments
- LLM refinement for goal-specific adjustments
- Monthly income calculations

**Example Usage:**
```javascript
const result = await PlannerAgent({
  userId: "user123",
  userProfile: { annual_income: 60000, risk_tolerance: "moderate", goals: [...] },
  memory: {},
  callLLM: sendToLLM
});
```

### RecommenderAgent

Suggests investments and savings strategies based on user profile.

**Features:**
- Emergency fund recommendations
- Retirement savings targets
- Risk-based investment allocations
- Personalized LLM advice

**Example Usage:**
```javascript
const result = await RecommenderAgent({
  userId: "user123",
  userProfile: { annual_income: 60000, risk_tolerance: "aggressive", age: 30 },
  memory: {},
  callLLM: sendToLLM
});
```

### SimulatorAgent

Runs life event scenarios and calculates financial impact.

**Features:**
- Predefined scenarios (job loss, medical emergency, bonus windfall)
- Custom scenario support
- Financial impact calculations
- Scenario-specific recommendations

**Example Usage:**
```javascript
const result = await SimulatorAgent({
  userId: "user123",
  userProfile: { annual_income: 60000, risk_tolerance: "moderate" },
  memory: {},
  callLLM: sendToLLM,
  scenario: { name: "Job Loss", description: "3 months unemployment" }
});
```

### TrustEvaluatorAgent

Evaluates advice confidence and trustworthiness.

**Features:**
- Rule-based trust scoring
- User feedback integration
- LLM trust analysis
- Confidence level assessment

**Example Usage:**
```javascript
const result = await TrustEvaluatorAgent({
  userId: "user123",
  userProfile: { annual_income: 60000, risk_tolerance: "moderate" },
  memory: {},
  callLLM: sendToLLM,
  advice: { /* advice object */ },
  userFeedback: { rating: 4, comment: "Helpful advice" }
});
```

## Integration

### Chat Route Integration

The agents are integrated into the chat system through:

1. **Intent Detection**: `detectIntent(message)` analyzes user messages to suggest appropriate agents
2. **Agent Execution**: `executeAgents(agentConfigs, sharedParams)` runs suggested agents
3. **Response Enhancement**: Agent results are combined with LLM responses for comprehensive advice

### API Endpoints

- `POST /api/chat/:id/messages` - Standard chat with agent integration
- `POST /api/chat/test-agents` - Direct agent testing endpoint

## Usage Examples

### Testing Individual Agents

```bash
curl -X POST http://localhost:5000/api/chat/test-agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "message": "Help me plan my budget",
    "agentType": "planner"
  }'
```

### Testing Intent Detection

```bash
curl -X POST http://localhost:5000/api/chat/test-agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "message": "What if I lose my job? How should I invest my savings?"
  }'
```

## Future Enhancements

### Planned Features

1. **Persistent Memory**: Store agent interactions and user preferences
2. **Feedback Loop**: Learn from user feedback to improve recommendations
3. **Agent Chaining**: Allow agents to call other agents for complex scenarios
4. **Custom Agents**: User-defined agents for specific financial needs
5. **Performance Metrics**: Track agent accuracy and user satisfaction

### Memory Implementation

```javascript
// Future memory structure
const memory = {
  userPreferences: { /* user preferences */ },
  interactionHistory: [ /* past interactions */ ],
  feedbackScores: { /* agent performance scores */ },
  learningData: { /* machine learning data */ }
};
```

## Error Handling

All agents include comprehensive error handling:

- Graceful degradation when LLM calls fail
- Fallback to rule-based logic
- Detailed error reporting
- Confidence score adjustments based on errors

## Testing

Agents can be tested individually or as part of the chat system:

1. **Unit Tests**: Test each agent independently
2. **Integration Tests**: Test agent interactions
3. **End-to-End Tests**: Test complete chat flow with agents

## Dependencies

- `@google/generative-ai`: LLM integration
- `mongoose`: Database models for user profiles and goals
- `express-validator`: Input validation

## Configuration

Agents use environment variables for configuration:

- `GEMINI_API_KEY`: Google Gemini API key
- `OPENAI_API_KEY`: OpenAI API key (fallback)

## Contributing

When adding new agents:

1. Follow the established interface pattern
2. Include comprehensive error handling
3. Add appropriate documentation
4. Update the agent registry in `index.js`
5. Add intent detection patterns
6. Include unit tests
