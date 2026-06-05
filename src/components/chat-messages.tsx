import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../utils/utils";
import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown, Cpu, User } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  thought?: string;
}

export function ChatMessages({ messages }: { messages: Message[] }) {
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-zinc-950">
      {messages.map((message, index) => (
        <div
          key={index}
          className={cn(
            "flex w-full items-start gap-4 p-4 rounded-xl border border-zinc-900/50 transition-all",
            message.role === "user" ? "bg-zinc-900/30" : "bg-zinc-900/80",
          )}
        >
          <div
            className={cn(
              "p-2 rounded-lg border",
              message.role === "user"
                ? "bg-zinc-800 border-zinc-700 text-zinc-300"
                : "bg-purple-950/40 border-purple-800 text-purple-400",
            )}
          >
            {message.role === "user" ? (
              <User className="h-4 w-4" />
            ) : (
              <Cpu className="h-4 w-4" />
            )}
          </div>

          <div className="flex-1 space-y-2 overflow-hidden">
            <div className="text-xs font-semibold tracking-wider uppercase text-zinc-500">
              {message.role === "user" ? "Operator" : "Gemma Agent"}
            </div>

            {message.role === "assistant" && message.thought && (
              <Accordion.Root type="single" collapsible className="w-full my-2">
                <Accordion.Item
                  value="thought"
                  className="border border-purple-900/40 bg-purple-950/10 font-mono text-xs rounded-lg"
                >
                  <Accordion.Header className="flex">
                    <Accordion.Trigger className="flex flex-1 items-center justify-between px-3 py-1.5 text-purple-400/80 hover:text-purple-300 transition-all">
                      <span className="text-[11px] tracking-wide font-bold">
                        &gt; THINKING PROCESS
                      </span>
                      <ChevronDown className="h-3 w-3 shrink-0 transition-transform duration-200" />
                    </Accordion.Trigger>
                  </Accordion.Header>
                  <Accordion.Content className="px-3 pb-3 pt-1 text-zinc-400 border-t border-purple-900/20 whitespace-pre-wrap leading-relaxed text-[11px]">
                    {message.thought}
                  </Accordion.Content>
                </Accordion.Item>
              </Accordion.Root>
            )}

            <div className="prose prose-invert text-sm text-zinc-200 max-w-none break-words leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
