# CoinSage - Domain-Specific AI-Powered Personal Finance Advisor

## 🎯 Project Overview

CoinSage is a **domain-specific AI-powered personal finance advisor** built on a novel **agentic AI architecture** with **complete transparency**. Unlike general-purpose chatbots, CoinSage is finely tuned to **only handle financial queries** and provides **specialized expertise** through multiple problem-specific agents.

## ✨ Key Features

### 🔒 **Domain-Specific Architecture**
- **Only processes financial queries** - rejects non-financial questions with helpful responses
- **Clear domain boundaries** - maintains professional financial advisor identity
- **Intelligent filtering** - automatically classifies and routes queries appropriately

### 🤖 **Agentic AI with Transparency**
- **Multi-agent system** with specialized financial agents
- **Complete transparency** - shows which agents are processing each query
- **Confidence scoring** - users know how much to trust the advice
- **Agent descriptions** - clear explanation of each agent's capabilities

### 💰 **Comprehensive Financial Management**
- **Budget Planning & Allocation** - 50/30/20 rule with risk tolerance adjustments
- **Investment Recommendations** - personalized portfolio and savings strategies
- **Life Event Simulation** - stress-test scenarios (job loss, medical emergencies, windfalls)
- **Trust Evaluation** - confidence assessment and recommendation validation
- **Financial Goal Tracking** - set, monitor, and achieve financial objectives

### 🧠 **Advanced AI Capabilities**
- **Persistent User Memory** - learns from user preferences and feedback
- **Human-in-the-Loop Feedback** - continuous improvement through user input
- **Scenario Analysis** - comprehensive risk assessment and planning
- **Personalized Advice** - tailored recommendations based on user profile

## 🏗️ Architecture

### **Domain-Specific Agentic System**

```
User Query → Domain Classifier → Intent Detection → Specialized Agents → Transparent Response
```

#### **Core Components:**

1. **Domain Classifier** - Gatekeeper that determines if queries are financial-related
2. **Intent Detection** - Routes queries to appropriate specialized agents
3. **Agent Transparency** - Shows which agents are used and their confidence levels
4. **Specialized Agents** - Four domain-specific financial advisors

#### **Specialized Agents:**

| Agent | Purpose | Capabilities |
|-------|---------|-------------|
| **PlannerAgent** | Budget & Financial Planning | 50/30/20 rule, risk adjustments, goal-specific refinements |
| **RecommenderAgent** | Investment & Savings | Emergency funds, retirement planning, portfolio diversification |
| **SimulatorAgent** | Life Event Scenarios | Job loss, medical emergencies, windfalls, risk stress testing |
| **TrustEvaluatorAgent** | Confidence & Trust | Trust scoring, recommendation validation, risk assessment |

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **Google Gemini AI** (primary) with OpenAI fallback
- **JWT Authentication**
- **Domain-specific agentic architecture**

### Frontend
- **React 18+** with TypeScript
- **Tailwind CSS** for modern UI
- **React Router** for navigation
- **Axios** for API communication
- **Agent transparency components**

## 📁 Project Structure

```
CoinSage/
├── backend/
│   ├── agents/                    # Domain-specific agentic architecture
│   │   ├── agents.js             # Core agent implementations
│   │   ├── index.js              # Agent management and utilities
│   │   ├── domainClassifier.js   # Domain classification system
│   │   └── scenarioParser.js     # Life event scenario parsing
│   ├── models/                   # Database models
│   │   ├── User.js              # User profiles with financial data
│   │   ├── Transaction.js       # Income/expense tracking
│   │   ├── FinancialGoal.js     # Goal setting and tracking
│   │   └── SimulationHistory.js # Life event simulation records
│   ├── routes/                   # API endpoints
│   │   ├── chat.js              # Enhanced chat with agent integration
│   │   ├── financial.js         # Financial data management
│   │   └── auth.js              # User authentication
│   ├── utils/                    # Utility functions
│   │   └── llmHelper.js         # LLM integration utilities
│   └── server.js                 # Main server file
├── frontend/
│   ├── src/
│   │   ├── components/           # React components
│   │   │   ├── Layout.tsx       # Main layout component
│   │   │   └── LoadingSpinner.tsx
│   │   ├── pages/               # Page components
│   │   │   ├── Chat.tsx         # Chat interface with agent transparency
│   │   │   ├── Dashboard.tsx    # Financial overview
│   │   │   ├── Budgets.tsx      # Budget management
│   │   │   └── Goals.tsx        # Goal tracking
│   │   ├── services/            # API services
│   │   │   ├── chatService.ts   # Chat with agent metadata
│   │   │   └── financialService.ts
│   │   └── types/               # TypeScript definitions
│   │       └── index.ts         # Including AgentMetadata interface
│   └── package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- MongoDB (local or cloud)
- Google Gemini API key (or OpenAI API key as fallback)

### Backend Setup

1. **Navigate to backend directory:**
```bash
cd CoinSage/backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
Create a `.env` file in the backend directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/coinsage
GEMINI_API_KEY=your-gemini-api-key-here
OPENAI_API_KEY=your-openai-api-key-here (fallback)
JWT_SECRET=your-jwt-secret-here
```

4. **Start the server:**
```bash
npm start
```

### Frontend Setup

1. **Navigate to frontend directory:**
```bash
cd CoinSage/frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Start the development server:**
```bash
npm start
```

4. **Access the application:**
Open your browser to `http://localhost:3000`

## 🧪 Testing the Domain-Specific Architecture

### **Test Financial Queries (Should Work with Agent Transparency):**

```bash
# Budget Planning
"Help me create a budget for my $60,000 annual income"
# Expected: PlannerAgent with transparency

# Investment Advice  
"How should I invest my $10,000 savings?"
# Expected: RecommenderAgent with transparency

# Scenario Simulation
"What if I lose my job? How will it affect my finances?"
# Expected: SimulatorAgent with transparency

# Trust Evaluation
"How much should I trust this financial advice?"
# Expected: TrustEvaluatorAgent with transparency
```

### **Test Non-Financial Queries (Should Be Rejected):**

```bash
# Weather Query
"What's the weather like today?"
# Expected: Rejected with financial advisor message

# Entertainment Query
"Tell me a joke"
# Expected: Rejected with domain clarification

# Technology Query
"How do I fix my computer?"
# Expected: Rejected with helpful redirection
```

### **API Testing:**

```bash
# Test domain classification
curl -X POST http://localhost:5000/api/chat/test-agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"message": "Help me create a budget"}'

# Test non-financial rejection
curl -X POST http://localhost:5000/api/chat/test-agents \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"message": "What is the weather like?"}'
```

## 📊 API Endpoints

### **Chat & AI**
- `POST /api/chat/:id/messages` - Send message with agent processing
- `POST /api/chat/test-agents` - Test agent functionality directly
- `GET /api/chat/` - Get user chat sessions

### **Financial Management**
- `GET /api/financial/dashboard` - Get financial overview
- `GET /api/financial/transactions` - Get user transactions
- `POST /api/financial/transactions` - Create new transaction
- `GET /api/financial/goals` - Get financial goals
- `POST /api/financial/goals` - Create new goal

### **User Management**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/users/profile` - Get user profile

## 🎯 Key Features Implemented

### ✅ **Domain-Specific Architecture**
- Domain classification for financial vs non-financial queries
- Intent detection for specific financial agents
- Agent transparency and confidence scoring
- Rejection of non-financial queries with helpful responses

### ✅ **Financial Management**
- Comprehensive transaction tracking
- Budget planning with 50/30/20 rule
- Financial goal setting and tracking
- Life event scenario simulation
- Investment recommendations

### ✅ **AI & Agentic System**
- Multi-agent processing with transparency
- Confidence scoring for recommendations
- Persistent user memory (foundation)
- Human-in-the-loop feedback system
- Domain-specific expertise

### ✅ **User Experience**
- Modern, responsive React interface
- Real-time chat with agent transparency
- Financial dashboard with analytics
- Goal tracking and progress visualization
- Mobile-friendly design

## 🔍 Agent Transparency Features

### **Visual Indicators:**
- **Blue transparency box** showing which agents are used
- **Agent badges** displaying agent names and descriptions
- **Confidence scores** indicating trust levels
- **Agent capabilities** explaining what each agent does

### **Response Types:**
- **Financial queries** → Processed with specialized agents + transparency
- **Non-financial queries** → Rejected with helpful redirection
- **Ambiguous queries** → Rejected with guidance to rephrase

## 🚧 Future Enhancements

### **Planned Features:**
- **Streamlit Interface** - Voice-enabled conversational interface
- **Advanced Memory System** - Persistent user context and learning
- **Enhanced Feedback Loop** - Active learning from user feedback
- **Mobile App** - Native mobile application
- **Bank Integration** - Real-time transaction syncing
- **Advanced Analytics** - Comprehensive financial insights

### **Technical Improvements:**
- **Performance Optimization** - Faster agent processing
- **Scalability** - Handle more concurrent users
- **Security** - Enhanced data protection
- **Monitoring** - Comprehensive logging and analytics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Gemini AI** for advanced language model capabilities
- **React & TypeScript** communities for excellent development tools
- **MongoDB** for flexible data storage
- **Tailwind CSS** for beautiful, responsive design

---

**CoinSage** - *Your specialized AI financial advisor with complete transparency and domain-specific expertise.*#   C o i n S a g e  
 #   C o i n S a g e  
 #   C o i n S a g e  
 #   C o i n S a g e  
 #   C o i n S a g e  
 