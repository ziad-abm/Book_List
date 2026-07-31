import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Send,
  Trash2,
  ArrowLeft,
  Sparkles,
  User,
  Loader2,
  BookOpen,
  Search,
  Star,
  DownloadCloud,
} from "lucide-react";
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

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const messagesEndRef = useRef(null);

  const assistantMutation = useAssistant();

  // Auto-scroll to bottom of messages container
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, assistantMutation.isPending]);

  const handleSend = async (textToSend) => {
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
        text: err.response?.data?.detail || "An error occurred while contacting the AI Assistant.",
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
    <div className="ai-assistant-page-wrapper">
      {/* Top Navigation Header */}
      <div className="ai-assistant-header">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-back-home" title="Back to Library">
            <ArrowLeft size={18} />
            <span>Library</span>
          </Link>
          <div className="ai-header-title-group">
            <h2>
              <Bot className="text-accent inline mr-2" size={24} />
              AI Library Assistant
            </h2>
            <p className="ai-header-subtitle">
              Ask questions about books, authors, categories, user roles, or OpenLibrary imports
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-slate-400 hover:text-slate-200"
            onClick={handleClearChat}
            title="Clear Chat"
          >
            <Trash2 size={16} />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Main Chat Content Window */}
      <div className="ai-chat-card">
        <div className="ai-messages-container">
          {/* Welcome Section & Suggestion Cards */}
          {showWelcome ? (
            <div className="ai-welcome-section">
              <div className="ai-welcome-avatar">
                <Sparkles size={36} className="text-amber-400" />
              </div>
              <h2 className="ai-welcome-title">Hello 👋</h2>
              <p className="ai-welcome-subtitle">How can I help you today?</p>

              {/* Suggestion Cards */}
              <div className="ai-suggestions-grid">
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
                        <IconComp size={20} />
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
                      <User size={18} />
                    ) : (
                      <Bot size={18} />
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

              {/* Loading Indicator */}
              {assistantMutation.isPending && (
                <div className="chat-bubble-row chat-assistant">
                  <div className="chat-avatar animate-pulse">
                    <Bot size={18} />
                  </div>
                  <div className="chat-bubble-content">
                    <div className="chat-sender-name">AI Assistant</div>
                    <div className="chat-typing-indicator">
                      <Loader2 size={16} className="animate-spin text-accent" />
                      <span>Thinking and analyzing library data...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="ai-input-bar-wrapper">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="ai-input-form"
          >
            <textarea
              className="ai-chat-textarea"
              placeholder="Ask a question about books, authors, categories, or features... (Enter to send, Shift+Enter for newline)"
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
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
