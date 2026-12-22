"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function ChatInterface({ userName }: { userName: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [remaining, setRemaining] = useState(20);
  const [limit, setLimit] = useState(20);
  const [canRequestMore, setCanRequestMore] = useState(true);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, honeypot: "" }),
      });

      // Update rate limit from headers
      const rlRemaining = res.headers.get("X-RateLimit-Remaining");
      const rlLimit = res.headers.get("X-RateLimit-Limit");
      if (rlRemaining) setRemaining(parseInt(rlRemaining, 10));
      if (rlLimit) setLimit(parseInt(rlLimit, 10));

      if (res.status === 429) {
        setMessages([...newMessages, { role: "assistant", content: "You've reached your daily limit. Click \"Request More\" below to get additional queries." }]);
        setRemaining(0);
        return;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        setMessages([...newMessages, { role: "assistant", content: `Error: ${err.error || "Something went wrong. Please try again."}` }]);
        return;
      }

      // Stream the response
      const reader = res.body?.getReader();
      if (!reader) {
        setMessages([...newMessages, { role: "assistant", content: "No response received." }]);
        return;
      }

      const decoder = new TextDecoder();
      let assistantContent = "";
      setMessages([...newMessages, { role: "assistant", content: "" }]);

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantContent += delta;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: "assistant", content: assistantContent };
                return updated;
              });
            }
          } catch {
            // Skip malformed chunks
          }
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Connection error. Please check your internet and try again." }]);
    } finally {
      setIsLoading(false);
    }
  }, [input, messages, isLoading]);

  const handleRequestMore = async () => {
    const res = await fetch("/api/rate-limit/request-more", { method: "POST" });
    const data = await res.json();
    if (data.granted) {
      setRemaining(data.remaining);
      setLimit(data.newLimit);
      setCanRequestMore(false);
    }
  };

  const shareLocation = () => {
    if (!navigator.geolocation) {
      setInput("I'm looking for the nearest Collision Reporting Centre. My city is ");
      inputRef.current?.focus();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const msg = `My location is ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}. Can you find the nearest Collision Reporting Centre?`;
        setInput(msg);
        inputRef.current?.focus();
      },
      () => {
        setInput("I'm looking for the nearest Collision Reporting Centre. My city is ");
        inputRef.current?.focus();
      },
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 overflow-hidden pt-16">
      {/* Disclaimer */}
      {showDisclaimer && (
        <div className="bg-blue-50 border-b border-blue-100 px-4 py-3 flex items-start gap-3">
          <span className="text-lg flex-shrink-0">&#9878;&#65039;</span>
          <div className="flex-1 text-xs text-blue-800 leading-relaxed">
            Larry provides legal information for <strong>educational purposes only</strong> — not legal advice.
            For legal representation, Larry can connect you with a lawyer.
          </div>
          <button onClick={() => setShowDisclaimer(false)} className="text-blue-400 hover:text-blue-600 text-sm flex-shrink-0">&times;</button>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-16">
              <div className="text-5xl mb-4">&#9878;&#65039;</div>
              <h2 className="text-xl font-semibold text-slate-800">Hi {userName}, I&apos;m Larry</h2>
              <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                Ask me about your rights during a traffic stop, how to fight a ticket,
                Ontario case law, or any Canadian legal question.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {[
                  "I just got a speeding ticket",
                  "Can police search my car?",
                  "What are my rights if I get pulled over?",
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => setInput(q)}
                    className="px-4 py-2 text-xs bg-white border border-slate-200 rounded-full text-slate-600 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-lg px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white rounded-br-md"
                    : "bg-white text-slate-800 border border-slate-200 rounded-bl-md shadow-sm"
                }`}
              >
                {msg.content || (isLoading && i === messages.length - 1 ? (
                  <span className="inline-flex gap-1">
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                ) : "")}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-slate-200 bg-white px-4 py-3">
        <div className="max-w-2xl mx-auto">
          {/* Rate limit + location */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400">
                {remaining}/{limit} queries today
              </span>
              {remaining <= 5 && canRequestMore && (
                <button
                  onClick={handleRequestMore}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  Request More
                </button>
              )}
            </div>
            <button
              onClick={shareLocation}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-blue-600 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Share Location
            </button>
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask Larry a legal question..."
              rows={1}
              className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400/40 focus:border-blue-300"
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
