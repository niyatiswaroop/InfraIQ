import { useState, useRef, useEffect } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_BASE = "/api";

const INITIAL_SUGGESTIONS = [
  "What is the shutdown procedure?",
  "Monthly maintenance tasks?",
  "List PPE requirements for operations",
  "Summarize the safety guidelines",
];

const FOLLOW_UP_POOL = [
  "Can you elaborate on that?",
  "What are the safety precautions?",
  "Are there any related procedures?",
  "What equipment is needed?",
  "What is the max pressure for Pump 7?",
  "Monthly maintenance tasks?",
];

function ChatArea({ messages, setMessages, showToast, clearChat }) {
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxHeight = 72; // ~3 lines
    el.style.height = Math.min(el.scrollHeight, maxHeight) + "px";
  }, [question]);

  async function sendMessage(text) {
    const q = text || question;
    if (!q.trim()) return;

    const userMessage = { role: "user", text: q.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/chat`, {
        question: q.trim(),
        history: messages.map((m) => ({
          role: m.role,
          content: m.text,
        })),
      });

      const data = response.data;
      const aiMessage = {
        role: "assistant",
        text: data.answer || "No response received.",
        sources: data.sources || [],
        followUps: getRandomFollowUps(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      const msg =
        error.response?.data?.error || error.message || "Failed to get answer.";
      showToast("error", msg);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage();
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleSuggestionClick(text) {
    sendMessage(text);
  }

  function getRandomFollowUps() {
    const shuffled = [...FOLLOW_UP_POOL].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 2);
  }

  const isEmpty = messages.length === 0;

  return (
    <main
      id="chat-area"
      className="relative flex flex-1 flex-col overflow-hidden"
      style={{ background: "#0f0f13" }}
    >
      {/* Messages container */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isEmpty ? (
          <EmptyState onSuggestionClick={handleSuggestionClick} />
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.map((msg, i) => (
              <MessageBubble
                key={i}
                message={msg}
                onFollowUpClick={handleSuggestionClick}
                isLast={i === messages.length - 1}
              />
            ))}

            {isLoading && <TypingIndicator />}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div
        className="px-6 pb-3 pt-3"
        style={{
          borderTop: "0.5px solid #2a2a35",
          background: "#0f0f13",
        }}
      >
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-3"
        >
          <textarea
            ref={textareaRef}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your documents..."
            rows={1}
            className="flex-1 rounded-lg px-4 py-2.5 text-sm outline-none transition-colors"
            style={{
              background: "#0f0f13",
              border: "0.5px solid #2a2a35",
              color: "#f5f5f5",
              maxHeight: 72,
              lineHeight: "1.5",
              resize: "none",
            }}
            onFocus={(e) =>
              (e.target.style.borderColor = "#d97706")
            }
            onBlur={(e) =>
              (e.target.style.borderColor = "#2a2a35")
            }
          />

          {/* Send button */}
          <button
            type="submit"
            disabled={isLoading || !question.trim()}
            className="flex items-center justify-center rounded-lg transition-all"
            style={{
              width: 40,
              height: 40,
              background:
                question.trim() && !isLoading
                  ? "#d97706"
                  : "rgba(217,119,6,0.2)",
              cursor:
                question.trim() && !isLoading ? "pointer" : "not-allowed",
            }}
            title="Send message"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke={
                question.trim() && !isLoading ? "#fff" : "#888"
              }
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>

        {/* Footer row */}
        <div className="mx-auto mt-2 flex max-w-3xl items-center justify-between">
          <span style={{ fontSize: 11, color: "#888" }}>
            Answers are grounded in uploaded documents only
          </span>
          <button
            type="button"
            onClick={clearChat}
            className="rounded px-2 py-1 text-xs transition-colors"
            style={{
              color: "#888",
              border: "0.5px solid #2a2a35",
              background: "transparent",
            }}
            onMouseEnter={(e) => {
              e.target.style.color = "#f5f5f5";
              e.target.style.borderColor = "#d97706";
            }}
            onMouseLeave={(e) => {
              e.target.style.color = "#888";
              e.target.style.borderColor = "#2a2a35";
            }}
          >
            Clear chat
          </button>
        </div>
      </div>
    </main>
  );
}

/* ── Empty State ── */
function EmptyState({ onSuggestionClick }) {
  return (
    <div className="flex h-full flex-col items-center justify-center animate-fade-in">
      {/* Icon */}
      <div
        className="mb-4 flex items-center justify-center rounded-xl"
        style={{
          width: 56,
          height: 56,
          background: "rgba(217,119,6,0.1)",
          border: "0.5px solid rgba(217,119,6,0.2)",
        }}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#d97706"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </div>

      <p
        className="text-center font-medium"
        style={{ fontSize: 15, color: "#ccc" }}
      >
        Upload a document and start asking questions
      </p>

      {/* Suggestion chips */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {INITIAL_SUGGESTIONS.map((s) => (
          <SuggestionChip key={s} text={s} onClick={onSuggestionClick} />
        ))}
      </div>
    </div>
  );
}

/* ── Suggestion Chip ── */
function SuggestionChip({ text, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(text)}
      className="rounded-lg px-3 py-2 text-xs transition-all"
      style={{
        color: "#d97706",
        border: "0.5px solid rgba(217,119,6,0.3)",
        background: "rgba(217,119,6,0.06)",
      }}
      onMouseEnter={(e) => {
        e.target.style.background = "rgba(217,119,6,0.15)";
        e.target.style.borderColor = "#d97706";
      }}
      onMouseLeave={(e) => {
        e.target.style.background = "rgba(217,119,6,0.06)";
        e.target.style.borderColor = "rgba(217,119,6,0.3)";
      }}
    >
      {text}
    </button>
  );
}

/* ── Message Bubble ── */
function MessageBubble({ message, onFollowUpClick, isLast }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end animate-slide-right">
        <div
          className="max-w-[75%] px-4 py-2.5 text-sm"
          style={{
            background: "#d97706",
            color: "#fff",
            borderRadius: "12px 12px 2px 12px",
          }}
        >
          {message.text}
        </div>
      </div>
    );
  }

  // AI message
  return (
    <div className="animate-slide-left">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="mt-1 flex flex-shrink-0 items-center justify-center rounded-lg"
          style={{
            width: 30,
            height: 30,
            background: "rgba(217,119,6,0.12)",
            border: "0.5px solid rgba(217,119,6,0.25)",
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </div>

        {/* Bubble */}
        <div
          className="markdown-body max-w-[85%] rounded-xl px-4 py-3 text-sm"
          style={{
            background: "#16161d",
            border: "0.5px solid #2a2a35",
            color: "#ccc",
          }}
        >
          <div className="prose">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ children, href }) => {
                  // Handle [Source N] citations inline
                  const text = String(children);
                  if (text.match(/^\[Source \d+\]$/)) {
                    return (
                      <span
                        className="cursor-pointer font-medium"
                        style={{ color: "#d97706" }}
                      >
                        {text}
                      </span>
                    );
                  }
                  return (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#d97706" }}
                    >
                      {children}
                    </a>
                  );
                },
              }}
            >
              {message.text}
            </ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Citation cards */}
      {message.sources?.length > 0 && (
        <div className="ml-10 mt-2 flex flex-wrap gap-2">
          {message.sources.map((source, i) => (
            <CitationCard key={i} source={source} index={i} />
          ))}
        </div>
      )}

      {/* Follow-up chips */}
      {isLast && message.followUps?.length > 0 && (
        <div className="ml-10 mt-3 flex flex-wrap gap-2">
          {message.followUps.map((text) => (
            <SuggestionChip
              key={text}
              text={text}
              onClick={onFollowUpClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Citation Card ── */
function CitationCard({ source, index }) {
  return (
    <div
      className="flex items-center gap-2 rounded-lg px-3 py-1.5 transition-colors"
      style={{
        background: "#16161d",
        border: "0.5px solid #2a2a35",
        cursor: "pointer",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.borderColor = "rgba(217,119,6,0.4)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.borderColor = "#2a2a35")
      }
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#d97706"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
      <span style={{ fontSize: 11, color: "#ccc" }}>
        {source.filename || `Source ${index + 1}`}
        {source.page ? ` : p.${source.page}` : ""}
      </span>
    </div>
  );
}

/* ── Typing Indicator ── */
function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 animate-fade-in">
      <div
        className="flex items-center justify-center rounded-lg"
        style={{
          width: 30,
          height: 30,
          background: "rgba(217,119,6,0.12)",
          border: "0.5px solid rgba(217,119,6,0.25)",
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#d97706"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      </div>
      <div
        className="flex items-center gap-1.5 rounded-xl px-4 py-3"
        style={{
          background: "#16161d",
          border: "0.5px solid #2a2a35",
        }}
      >
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            background: "#d97706",
            animation: "pulse-dot 1.2s infinite 0s",
          }}
        />
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            background: "#d97706",
            animation: "pulse-dot 1.2s infinite 0.2s",
          }}
        />
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            background: "#d97706",
            animation: "pulse-dot 1.2s infinite 0.4s",
          }}
        />
      </div>
    </div>
  );
}

export default ChatArea;
