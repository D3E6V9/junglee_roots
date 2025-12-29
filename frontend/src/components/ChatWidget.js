import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './ChatWidget.css';

function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-focus input when chat opens or after message is sent
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isOpen]);

  // Auto-focus input after loading completes (bot responds)
  useEffect(() => {
    if (!isLoading && isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isLoading, isOpen]);

  const handleSendMessage = async (e) => {
    e?.preventDefault?.();
    
    if (!input.trim()) return;

    const userMessage = { from: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    const userInput = input;
    setInput('');
    setIsLoading(true);

    try {
      console.log('[ChatWidget] Sending message:', userInput);
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/chat/query`,
        {
          message: userInput.trim()
        },
        {
          timeout: 15000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('[ChatWidget] Response received:', response.data);
      const botMessage = {
        from: 'bot',
        text: response.data?.answer || 'Sorry, I couldn\'t process that request.'
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('[ChatWidget] API error:', error.response?.status, error.message, error.response?.data);
      setMessages(prev => [...prev, {
        from: 'bot',
        text: `Sorry, I encountered an error: ${error.response?.data?.message || error.message || 'Service unavailable'}. Please try again.`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Don't render if chat is disabled
  if (process.env.REACT_APP_CHAT_ENABLED !== 'true') {
    return null;
  }

  return (
    <div className="chat-widget-container">
      {/* Chat Button */}
      <button
        className="chat-widget-button"
        onClick={() => setIsOpen(!isOpen)}
        title="Open chat support"
        aria-label="Chat support"
      >
        💬
      </button>

      {/* Chat Popup */}
      {isOpen && (
        <div className="chat-widget-popup">
          {/* Header */}
          <div className="chat-widget-header">
            <h3>Junglee AI</h3>
            <button
              className="chat-widget-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div className="chat-widget-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-widget-message ${msg.from}`}>
                <div className="chat-widget-message-content">
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="chat-widget-message bot">
                <div className="chat-widget-message-content typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form className="chat-widget-input-area" onSubmit={handleSendMessage}>
            <input
              ref={inputRef}
              type="text"
              className="chat-widget-input"
              placeholder="Ask about products, prices, delivery..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />
            <button
              type="submit"
              className="chat-widget-send"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
            >
              →
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default ChatWidget;
