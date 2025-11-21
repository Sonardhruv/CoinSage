import api from './api';
import { ChatMessage, ChatRequest, SimulationRequest, FeedbackRequest } from '../types/index';

export const chatService = {
  // Create a new chat session
  async createChat(title?: string): Promise<{ chat: any }> {
    const response = await api.post('/api/chat/', {
      title: title || 'New Chat'
    });
    return response.data;
  },

  // Get user's chat sessions
  async getChats(): Promise<{ chats: any[] }> {
    const response = await api.get('/api/chat/');
    return response.data;
  },

  // Get chat messages for a specific chat
  async getChatMessages(chatId: string): Promise<{ chat: any }> {
    const response = await api.get(`/api/chat/${chatId}`);
    return response.data;
  },

  // Send a message and get AI response
  async sendMessage(message: string, sessionId?: string): Promise<{
    session_id: string;
    user_message: ChatMessage;
    ai_response: ChatMessage;
    agent_metadata?: any;
  }> {
    // If no sessionId, create a new chat first
    let chatId = sessionId;
    if (!chatId) {
      const newChat = await this.createChat();
      chatId = newChat.chat._id;
    }

    const response = await api.post(`/api/chat/${chatId}/messages`, {
      content: message
    });
    
    // Handle the actual backend response structure
    const chat = response.data.chat;
    const messages = chat.messages;
    const userMessage = messages[messages.length - 2]; // Second to last message
    const aiMessage = messages[messages.length - 1]; // Last message
    
    // Helper to extract MongoDB _id
    const extractId = (msg: any): string | undefined => {
      if (!msg) return undefined;
      if (msg._id) {
        return typeof msg._id === 'string' ? msg._id : msg._id.toString();
      }
      return undefined;
    };
    
    return {
      session_id: chatId,
      user_message: {
        id: Date.now() - 1,
        _id: extractId(userMessage),
        session: 0,
        message_type: 'user',
        content: userMessage.content,
        timestamp: userMessage.timestamp || new Date().toISOString()
      },
      ai_response: {
        id: Date.now(),
        _id: extractId(aiMessage),
        session: 0,
        message_type: 'assistant',
        content: aiMessage.content,
        timestamp: aiMessage.timestamp || new Date().toISOString(),
        agent_metadata: response.data.agent_metadata || null
      },
      agent_metadata: response.data.agent_metadata || null
    };
  },

  // Get chat history
  async getChatHistory(sessionId: string): Promise<{
    session_id: string;
    messages: ChatMessage[];
  }> {
    const response = await api.get(`/api/chat/${sessionId}`);
    const rawMessages = response.data.chat.messages || [];
    
    // Transform backend messages to frontend ChatMessage format
    const messages: ChatMessage[] = rawMessages.map((msg: any, index: number) => {
      const extractId = (m: any): string | undefined => {
        if (!m) return undefined;
        if (m._id) {
          return typeof m._id === 'string' ? m._id : m._id.toString();
        }
        return undefined;
      };
      
      return {
        id: Date.now() + index,
        _id: extractId(msg),
        session: 0,
        message_type: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
        timestamp: msg.timestamp || new Date().toISOString()
      };
    });
    
    return {
      session_id: sessionId,
      messages
    };
  },

  // Submit feedback for a message
  async submitFeedback(
    chatId: string, 
    messageId: string, 
    feedbackType: 'up' | 'down',
    rating?: number,
    categories?: string[],
    comment?: string
  ): Promise<void> {
    await api.post(`/api/chat/${chatId}/feedback`, {
      messageId,
      feedbackType,
      rating,
      categories,
      comment,
    });
  },

  // Life event simulation
  async runSimulation(simulationData: SimulationRequest): Promise<{
    life_event: any;
    simulation_result: any;
  }> {
    const response = await api.post('/api/simulation/', simulationData);
    return response.data;
  },

  // Get life events
  async getLifeEvents(): Promise<any[]> {
    const response = await api.get('/api/life-events/');
    return response.data.results || response.data;
  },

  async createLifeEvent(eventData: Partial<any>): Promise<any> {
    const response = await api.post('/api/life-events/', eventData);
    return response.data;
  },
}; 