import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { ChatMessages } from "./components/chat-messages";
import { ChatInput } from "./components/chat-input";
import { Terminal, Cpu } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  thought?: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "System bound. Local Gemma 4 loop online. Provide computer automation tasks.",
      thought: "Ollama target set at 11434. Internal system drivers loaded.",
    },
  ]);
  const [logs, setLogs] = useState<string[]>([
    "[SYSTEM] Workspace initialized. Active listener mounted.",
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.electronAPI.onLogUpdate((newLog: string) => {
      setLogs((prev) => [...prev, newLog]);
    });
  }, []);

  const handleSendMessage = async (text: string) => {
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setLoading(true);

    const response = await window.electronAPI.sendMessageToAgent(text);

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: response.content,
        thought: response.thought,
      },
    ]);
    setLoading(false);
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans select-none overflow-hidden">
      {/* Left-hand Operational Activity Logs Panel */}
      <div className="w-80 bg-zinc-900 border-r border-zinc-800/80 p-4 flex flex-col justify-between hidden md:flex">
        <div className="flex flex-col h-full">
          <div className="flex items-center space-x-2 text-zinc-400 mb-4 border-b border-zinc-800 pb-2">
            <Terminal className="h-4 w-4 text-purple-400" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider">
              OS Environment Logs
            </span>
          </div>
          <div className="flex-1 bg-black/40 border border-zinc-800/50 rounded-lg p-3 font-mono text-[10px] text-emerald-400/90 space-y-2 overflow-y-auto">
            {logs.map((log, idx) => (
              <div key={idx} className="break-all whitespace-pre-wrap">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Agent Interface Layer */}
      <div className="flex-1 flex flex-col h-full">
        <div className="h-14 border-b border-zinc-900 px-6 flex items-center justify-between bg-zinc-950">
          <span className="text-sm font-semibold tracking-wide flex items-center gap-2">
            <Cpu className="h-4 w-4 text-purple-400 animate-pulse" />
            Gemma 4 12B Computer Automation Interface
          </span>
        </div>

        <ChatMessages messages={messages} />
        <ChatInput onSendMessage={handleSendMessage} disabled={loading} />
      </div>
    </div>
  );
}

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
