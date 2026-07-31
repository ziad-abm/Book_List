import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  Trash2,
  X,
  Sparkles,
  User,
  Loader2,
  BookOpen,
  Search,
  Star,
  DownloadCloud,
  Lock,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAssistant } from "../hooks/ai/useAssistant";

const SUGGESTIONS = [
  {
    icon: BookOpen,
    label: "Available Books",
    text: "What books are available?",
  },
  {
    icon: Search,
    label: "Search by Title",
    text: "Search a book by title.",
  },
  {
    icon: Star,
    label: "Recommendation",
    text: "Recommend me a programming book.",
  },
  {
    icon: DownloadCloud,
    label: "Import Feature",
    text: "How does OpenLibrary import work?",
  },
];

export default function AIAssistantWidget() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef(null);

  const assistantMutation = useAssistant();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && user) {
      scrollToBottom();
    }
  }, [isOpen, messages, assistantMutation.isPending, user]);

  const handleSend = async (textToSend) => {
    if (!user) {
      navigate("/login");
      return;
    }

    const queryText = (textToSend || inputMessage).trim();
    if (!queryText || assistantMutation.isPending) return;

    const userMsg = { id: Date.now(), sender: "user", text: queryText };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");

    try {
      const data = await assistantMutation.mutateAsync(queryText);
      const assistantMsg = {
        id: Date.now() + 1,
        sender: "assistant",
        text: data.answer || "I can only answer questions related to this Book List application.",
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error("AI Assistant error:", err);
      const errorMsg = {
        id: Date.now() + 1,
        sender: "assistant",
        text: err.response?.data?.detail || "Please sign in to chat with the AI Assistant.",
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setInputMessage("");
  };

  const showWelcome = messages.length === 0;

  return (
    <div className="ai-widget-container">
      {/* Floating Bottom-Right Trigger Button */}
      <button
        type="button"
        className={`ai-widget-trigger-btn ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        title="AI Library Assistant"
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <div className="trigger-icon-group">
            <Sparkles size={22} className="text-amber-300" />
            <span className="trigger-pulse-dot" />
          </div>
        )}
      </button>

      {/* Floating Chat Drawer / Window */}
      {isOpen && (
        <div className="ai-widget-window">
          {/* Header */}
          <div className="ai-widget-header">
            <div className="ai-widget-header-title">
              <div className="ai-bot-avatar">
                <Bot size={20} />
              </div>
              <div>
                <h3>AI Assistant</h3>
                <span className="ai-status-online">Online</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {user && messages.length > 0 && (
                <button
                  type="button"
                  className="btn-widget-icon"
                  onClick={handleClearChat}
                  title="Clear Chat"
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button
                type="button"
                className="btn-widget-icon"
                onClick={() => setIsOpen(false)}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="ai-widget-body">
            {!user ? (
              /* Unauthenticated Lock View */
              <div className="ai-widget-auth-lock">
                <div className="lock-icon-circle">
                  <Lock size={28} className="text-amber-400" />
                </div>
                <h3>Sign In Required</h3>
                <p>
                  Please sign in or create an account to access the AI Library Assistant.
                </p>
                <div className="lock-actions">
                  <Link
                    to="/login"
                    className="btn btn-primary btn-sm"
                    onClick={() => setIsOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              </div>
            ) : showWelcome ? (
              /* Welcome Section & Suggestion Cards */
              <div className="ai-welcome-section widget-welcome">
                <div className="ai-welcome-avatar">
                  <Sparkles size={30} className="text-amber-400" />
                </div>
                <h2 className="ai-welcome-title">Hello 👋</h2>
                <p className="ai-welcome-subtitle">How can I help you today?</p>

                <div className="ai-suggestions-grid widget-suggestions">
                  {SUGGESTIONS.map((s, idx) => {
                    const IconComp = s.icon;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className="ai-suggestion-card"
                        onClick={() => handleSend(s.text)}
                      >
                        <div className="ai-suggestion-icon-wrapper">
                          <IconComp size={18} />
                        </div>
                        <div className="ai-suggestion-text-box">
                          <span className="ai-suggestion-label">{s.label}</span>
                          <span className="ai-suggestion-query">{s.text}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Messages List */
              <div className="ai-messages-list">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble-row chat-${msg.sender} ${msg.isError ? "chat-error" : ""}`}
                  >
                    <div className="chat-avatar">
                      {msg.sender === "user" ? (
                        <User size={16} />
                      ) : (
                        <Bot size={16} />
                      )}
                    </div>
                    <div className="chat-bubble-content">
                      <div className="chat-sender-name">
                        {msg.sender === "user" ? "You" : "AI Assistant"}
                      </div>
                      <div className="chat-message-text">{msg.text}</div>
                    </div>
                  </div>
                ))}

                {/* Loading State */}
                {assistantMutation.isPending && (
                  <div className="chat-bubble-row chat-assistant">
                    <div className="chat-avatar animate-pulse">
                      <Bot size={16} />
                    </div>
                    <div className="chat-bubble-content">
                      <div className="chat-sender-name">AI Assistant</div>
                      <div className="chat-typing-indicator">
                        <Loader2 size={15} className="animate-spin text-accent" />
                        <span>Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Footer Input Bar */}
          {user && (
            <div className="ai-widget-footer">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="ai-input-form"
              >
                <textarea
                  className="ai-chat-textarea"
                  placeholder="Ask a question..."
                  rows={1}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={assistantMutation.isPending}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-send-ai"
                  disabled={!inputMessage.trim() || assistantMutation.isPending}
                  title="Send Message"
                >
                  {assistantMutation.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
