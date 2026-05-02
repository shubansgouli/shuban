import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Trash2, ShieldAlert, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { cn } from "../lib/utils";
import { getChatResponse } from "../services/geminiService";

interface Message {
  role: "user" | "model";
  parts: [{ text: string }];
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = { 
      role: "user", 
      parts: [{ text: input }] 
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Use the frontend service directly
      const responseText = await getChatResponse(input, messages);
      if (responseText) {
        setMessages(prev => [...prev, { role: "model", parts: [{ text: responseText }] }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-180px)] flex flex-col gap-6">
      <div className="flex items-center justify-between px-2">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Clinical Assistant</h1>
          <p className="text-sm text-text-muted mt-1 font-medium italic">Powered by Antigravity AI Engine</p>
        </div>
        <button 
          onClick={() => setMessages([])}
          className="p-3 bg-white/5 rounded-xl text-text-muted hover:text-red-500 transition-all border border-white/5"
          title="Clear Session"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 bg-bg-sidebar border border-border-subtle rounded-[2rem] overflow-hidden flex flex-col shadow-2xl shadow-black/40">
        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
          <AnimatePresence initial={false}>
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-6">
                <div className="h-20 w-20 bg-brand-blue/10 rounded-3xl flex items-center justify-center text-brand-blue relative">
                  <div className="absolute inset-0 bg-brand-blue/20 blur-2xl rounded-full scale-110" />
                  <Bot className="h-10 w-10 relative z-10" />
                </div>
                <div className="max-w-xs">
                  <p className="text-xl font-extrabold text-text-primary tracking-tight">System Initialized</p>
                  <p className="text-xs text-text-muted mt-2 font-medium leading-relaxed">"What are common symptoms of Vitamin D deficiency?" or "Explain my blood group B+ dietary needs."</p>
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-5 max-w-[90%]",
                    m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                  )}
                >
                  <div className={cn(
                    "h-10 w-10 rounded-xl shrink-0 flex items-center justify-center border font-black",
                    m.role === "user" ? "bg-white/5 border-white/10 text-white" : "bg-brand-blue border-transparent text-white shadow-lg shadow-blue-500/20"
                  )}>
                    {m.role === "user" ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                  </div>
                  <div className={cn(
                    "p-5 rounded-2xl text-[13px] leading-relaxed font-medium shadow-sm",
                    m.role === "user" 
                      ? "bg-white/[0.03] text-text-primary rounded-tr-none border border-white/[0.05]" 
                      : "bg-white/5 text-text-secondary rounded-tl-none border border-brand-blue/10 shadow-lg shadow-blue-500/[0.04]"
                  )}>
                    <div className="markdown-body">
                      <ReactMarkdown>{m.parts[0].text}</ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-5 mr-auto max-w-[90%]">
                <div className="h-10 w-10 rounded-xl bg-brand-blue flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <Bot className="h-5 w-5 animate-pulse" />
                </div>
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 rounded-tl-none flex items-center gap-3">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
                  <span className="text-[11px] text-text-muted font-black uppercase tracking-widest">Processing Query...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Input */}
        <div className="p-6 bg-white/[0.01] border-t border-border-subtle">
          <form onSubmit={handleSend} className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter health query..."
              className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-medium placeholder:text-text-muted/30 shadow-inner"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="h-[52px] px-6 bg-brand-blue text-white rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 hover:opacity-90 disabled:opacity-30 transition-all active:scale-95"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
          <div className="mt-4 flex items-center justify-center gap-2.5 opacity-60">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-text-muted">
              Standard Clinical Disclaimer: Educational intelligence only. Not diagnostic.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
