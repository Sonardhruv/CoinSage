import React, { useState, useEffect, useRef } from 'react';
import { chatService } from '../services/chatService';
import { ChatMessage } from '../types/index';
import {
  Send,
  MessageCircle,
  ThumbsUp,
  ThumbsDown,
  Bot,
  User,
  Loader,
  Star,
  X,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

interface FeedbackModalState {
  show: boolean;
  message: ChatMessage | null;
  feedbackType: 'up' | 'down' | null;
  rating: number;
  categories: string[];
  comment: string;
}

const Chat: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(0);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackModalState>({
    show: false,
    message: null,
    feedbackType: null,
    rating: 0,
    categories: [],
    comment: ''
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const statusIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Creative loading status messages
  const loadingStatuses = [
    { text: 'Thinking...', icon: '🤔' },
    { text: 'Analyzing your request...', icon: '🔍' },
    { text: 'Processing information...', icon: '⚙️' },
    { text: 'Consulting financial experts...', icon: '💼' },
    { text: 'Generating response...', icon: '✨' },
    { text: 'Almost there...', icon: '🎯' },
    { text: 'Finalizing answer...', icon: '📝' },
    { text: 'Typing...', icon: '⌨️' }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (statusIntervalRef.current) {
        clearInterval(statusIntervalRef.current);
      }
    };
  }, []);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      session: 0,
      message_type: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);
    setLoadingStatus(0);

    // Cycle through loading statuses
    statusIntervalRef.current = setInterval(() => {
      setLoadingStatus(prev => (prev + 1) % loadingStatuses.length);
    }, 1500); // Change status every 1.5 seconds

    try {
      const response = await chatService.sendMessage(inputMessage, sessionId || undefined);
      
      if (!sessionId) {
        setSessionId(response.session_id);
      }

      // Update user message with backend _id
      const updatedUserMessage = {
        ...userMessage,
        _id: response.user_message._id
      };
      
      // Replace the user message we added optimistically with the one from backend
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = updatedUserMessage;
        return updated;
      });

      const aiMessage: ChatMessage = {
        id: response.ai_response.id,
        _id: response.ai_response._id,
        session: response.ai_response.session,
        message_type: 'assistant',
        content: response.ai_response.content,
        timestamp: response.ai_response.timestamp,
        agent_metadata: response.agent_metadata || null,
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error: any) {
      toast.error(error.message || 'Failed to send message');
      // Remove the user message if AI response failed
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
      setLoadingStatus(0);
      if (statusIntervalRef.current) {
        clearInterval(statusIntervalRef.current);
        statusIntervalRef.current = null;
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const openFeedbackModal = (message: ChatMessage, feedbackType: 'up' | 'down') => {
    if (!message._id) {
      toast.error('Unable to submit feedback: missing message ID');
      return;
    }

    if (message.feedbackSubmitted) {
      toast.error('Feedback already submitted for this message');
      return;
    }

    setFeedbackModal({
      show: true,
      message,
      feedbackType,
      rating: 0,
      categories: [],
      comment: ''
    });
  };

  const handleFeedbackSubmit = async () => {
    if (!sessionId || !feedbackModal.message?._id || !feedbackModal.feedbackType) {
      return;
    }

    try {
      await chatService.submitFeedback(
        sessionId,
        feedbackModal.message._id,
        feedbackModal.feedbackType,
        feedbackModal.rating > 0 ? feedbackModal.rating : undefined,
        feedbackModal.categories.length > 0 ? feedbackModal.categories : undefined,
        feedbackModal.comment.trim() || undefined
      );
      
      // Update message to show feedback was submitted
      setMessages(prev => prev.map(msg => 
        msg._id === feedbackModal.message?._id 
          ? { ...msg, feedbackSubmitted: true, feedbackType: feedbackModal.feedbackType }
          : msg
      ));
      
      setFeedbackModal({ show: false, message: null, feedbackType: null, rating: 0, categories: [], comment: '' });
      toast.success('Thanks for your detailed feedback!');
    } catch (error: any) {
      toast.error('Failed to submit feedback');
    }
  };

  const toggleCategory = (category: string) => {
    setFeedbackModal(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  const AgentTransparency: React.FC<{ metadata: any }> = ({ metadata }) => {
    if (!metadata) return null;

    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
        <div className="flex items-center space-x-2 mb-2">
          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
          <span className="text-sm font-medium text-blue-800">AI Agents Used</span>
        </div>
        
        {metadata.transparency && (
          <p className="text-sm text-blue-700 mb-2">{metadata.transparency}</p>
        )}
        
        {metadata.agents_used && metadata.agents_used.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {metadata.agents_used.map((agent: string, index: number) => (
              <span
                key={index}
                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
              >
                {agent}
              </span>
            ))}
          </div>
        )}
        
        {metadata.confidence !== null && (
          <div className="text-xs text-blue-600">
            Confidence: {Math.round(metadata.confidence * 100)}%
          </div>
        )}
      </div>
    );
  };

  const MessageBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
    const isUser = message.message_type === 'user';
    const isAI = message.message_type === 'assistant';

    return (
      <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
        <div
          className={`flex items-start space-x-2 max-w-xs lg:max-w-md ${
            isUser ? 'flex-row-reverse space-x-reverse' : ''
          }`}
        >
          <div
            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              isUser ? 'bg-primary-600' : 'bg-gray-600'
            }`}
          >
            {isUser ? (
              <User className="h-4 w-4 text-white" />
            ) : (
              <Bot className="h-4 w-4 text-white" />
            )}
          </div>
          <div
            className={`rounded-lg px-4 py-2 ${
              isUser
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-900'
            }`}
          >
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
            {isAI && message.agent_metadata && (
              <AgentTransparency metadata={message.agent_metadata} />
            )}
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs opacity-70">
                {new Date(message.timestamp).toLocaleTimeString()}
              </span>
              {isAI && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => openFeedbackModal(message, 'up')}
                    disabled={message.feedbackSubmitted || !message._id}
                    className={`p-1 rounded transition-all ${
                      !message._id
                        ? 'text-gray-300 cursor-not-allowed opacity-50'
                        : message.feedbackSubmitted
                          ? message.feedbackType === 'up'
                            ? 'text-success-600 bg-success-50 cursor-not-allowed'
                            : 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-600 hover:text-success-600 hover:bg-success-50 cursor-pointer'
                    }`}
                    title={!message._id ? "Message ID not available" : "Rate this response"}
                  >
                    <ThumbsUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => openFeedbackModal(message, 'down')}
                    disabled={message.feedbackSubmitted || !message._id}
                    className={`p-1 rounded transition-all ${
                      !message._id
                        ? 'text-gray-300 cursor-not-allowed opacity-50'
                        : message.feedbackSubmitted
                          ? message.feedbackType === 'down'
                            ? 'text-danger-600 bg-danger-50 cursor-not-allowed'
                            : 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-600 hover:text-danger-600 hover:bg-danger-50 cursor-pointer'
                    }`}
                    title={!message._id ? "Message ID not available" : "Rate this response"}
                  >
                    <ThumbsDown className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="card">
        <div className="flex items-center space-x-2 mb-6">
          <MessageCircle className="h-6 w-6 text-primary-600" />
          <h1 className="text-2xl font-bold text-gray-900">AI Financial Advisor</h1>
        </div>

        {/* Chat Messages */}
        <div className="h-96 overflow-y-auto mb-6 border border-gray-200 rounded-lg p-4 bg-gray-50">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <Bot className="h-12 w-12 mb-4 text-gray-400" />
              <p className="text-lg font-medium">Welcome to CoinSage AI!</p>
              <p className="text-sm text-center mt-2">
                Ask me anything about your finances, budgeting, investments, or financial goals.
                I'm here to help you make informed financial decisions.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {loading && (
                <div className="flex justify-start mb-4 animate-fade-in">
                  <div className="flex items-start space-x-3 max-w-xs lg:max-w-md">
                    {/* Animated Bot Avatar */}
                    <div className="flex-shrink-0 relative">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 flex items-center justify-center shadow-lg ring-2 ring-primary-200 animate-pulse-slow">
                        <Bot className="h-5 w-5 text-white animate-pulse" />
                      </div>
                      {/* Pulsing ring effect */}
                      <div className="absolute inset-0 rounded-full bg-primary-400 opacity-20 animate-ping"></div>
                    </div>
                    
                    {/* Enhanced Typing Indicator */}
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl px-5 py-4 shadow-md border border-gray-200/50 backdrop-blur-sm">
                      <div className="flex items-center space-x-3">
                        {/* Enhanced Typing Dots */}
                        <div className="flex items-center space-x-1.5">
                          <div className="w-2.5 h-2.5 bg-primary-500 rounded-full animate-bounce-soft" style={{ animationDelay: '0ms', animationDuration: '1.4s' }}></div>
                          <div className="w-2.5 h-2.5 bg-primary-500 rounded-full animate-bounce-soft" style={{ animationDelay: '200ms', animationDuration: '1.4s' }}></div>
                          <div className="w-2.5 h-2.5 bg-primary-500 rounded-full animate-bounce-soft" style={{ animationDelay: '400ms', animationDuration: '1.4s' }}></div>
                        </div>
                        
                        {/* Dynamic Status Text */}
                        <div className="flex items-center space-x-2 min-w-[140px]">
                          <span className="text-lg animate-bounce-emoji" style={{ animationDelay: '0ms' }}>
                            {loadingStatuses[loadingStatus].icon}
                          </span>
                          <span className="text-sm font-medium bg-gradient-to-r from-gray-700 via-primary-600 to-gray-900 bg-clip-text text-transparent animate-fade-text">
                            {loadingStatuses[loadingStatus].text}
                          </span>
                        </div>
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="mt-3 h-1 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary-400 via-primary-500 to-primary-600 rounded-full animate-progress"></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="flex space-x-2">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me about your finances..."
            className="flex-1 input-field resize-none"
            rows={3}
            disabled={loading}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || loading}
            className="btn-primary self-end"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        {/* Suggested Questions */}
        {messages.length === 0 && (
          <div className="mt-6">
            <p className="text-sm font-medium text-gray-700 mb-3">Try asking:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {[
                "How can I create a budget?",
                "What's the best way to save for retirement?",
                "How much should I save for emergencies?",
                "What are good investment strategies?",
                "How can I reduce my expenses?",
                "What's the 50/30/20 rule?",
              ].map((question) => (
                <button
                  key={question}
                  onClick={() => setInputMessage(question)}
                  className="text-left p-3 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Enhanced Feedback Modal */}
      {feedbackModal.show && feedbackModal.message && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {feedbackModal.feedbackType === 'up' ? '👍 What did you like?' : '👎 What could be improved?'}
              </h3>
              <button
                onClick={() => setFeedbackModal({ show: false, message: null, feedbackType: null, rating: 0, categories: [], comment: '' })}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Star Rating */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Rate this response (optional)
                </label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setFeedbackModal(prev => ({ ...prev, rating: star }))}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          star <= feedbackModal.rating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback Categories */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Select categories (optional)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {feedbackModal.feedbackType === 'up' 
                    ? [
                        { id: 'helpful', label: 'Helpful' },
                        { id: 'accurate', label: 'Accurate' },
                        { id: 'detailed', label: 'Detailed' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => toggleCategory(cat.id)}
                          className={`px-3 py-2 text-sm rounded-lg border transition-all ${
                            feedbackModal.categories.includes(cat.id)
                              ? 'bg-primary-50 border-primary-500 text-primary-700'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))
                    : [
                        { id: 'confusing', label: 'Confusing' },
                        { id: 'incorrect', label: 'Incorrect' },
                        { id: 'too_brief', label: 'Too Brief' },
                        { id: 'irrelevant', label: 'Irrelevant' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => toggleCategory(cat.id)}
                          className={`px-3 py-2 text-sm rounded-lg border transition-all ${
                            feedbackModal.categories.includes(cat.id)
                              ? 'bg-red-50 border-red-500 text-red-700'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))
                  }
                </div>
              </div>

              {/* Comment */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional comments (optional)
                </label>
                <textarea
                  value={feedbackModal.comment}
                  onChange={(e) => setFeedbackModal(prev => ({ ...prev, comment: e.target.value }))}
                  placeholder="Share your thoughts..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  rows={3}
                  maxLength={500}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {feedbackModal.comment.length}/500 characters
                </p>
              </div>

              {/* Submit Button */}
              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setFeedbackModal({ show: false, message: null, feedbackType: null, rating: 0, categories: [], comment: '' })}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFeedbackSubmit}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  Submit Feedback
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat; 