import React, { useState } from "react";
import { Play } from "lucide-react";

export function ChatInput({
  onSendMessage,
  disabled,
}: {
  onSendMessage: (text: string) => void;
  disabled: boolean;
}) {
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    onSendMessage(input);
    setInput("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 border-t border-zinc-900 bg-zinc-950/60 backdrop-blur-md"
    >
      <div className="relative flex items-center max-w-4xl mx-auto bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 focus-within:border-zinc-700 transition-all shadow-2xl">
        <input
          type="text"
          value={input}
          disabled={disabled}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            disabled
              ? "Agent is processing computer tasks..."
              : "Instruct the local agent..."
          }
          className="w-full bg-transparent border-0 outline-none text-sm placeholder-zinc-600 text-zinc-100 pr-12 disabled:opacity-50"
        />
        <div className="absolute right-3 flex items-center gap-2">
          <button
            type="submit"
            disabled={disabled}
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-950 p-1.5 rounded-lg transition-all disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      </div>
    </form>
  );
}
