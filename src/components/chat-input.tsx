import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Play } from "lucide-react";

interface DictationSpeechRecognitionAlternative {
  transcript: string;
}

interface DictationSpeechRecognitionResult {
  readonly 0: DictationSpeechRecognitionAlternative;
  length: number;
}

interface DictationSpeechRecognitionResultList {
  length: number;
  [index: number]: DictationSpeechRecognitionResult;
}

interface DictationSpeechRecognitionEvent {
  results: DictationSpeechRecognitionResultList;
}

interface DictationSpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

interface DictationSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: DictationSpeechRecognitionEvent) => void) | null;
  onerror: ((event: DictationSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type DictationSpeechRecognitionConstructor = new () => DictationSpeechRecognition;
type DictationWindow = Window & {
  SpeechRecognition?: DictationSpeechRecognitionConstructor;
  webkitSpeechRecognition?: DictationSpeechRecognitionConstructor;
};

export function ChatInput({
  onSendMessage,
  disabled,
}: {
  onSendMessage: (text: string) => void;
  disabled: boolean;
}) {
  const [input, setInput] = useState("");
  const [isDictating, setIsDictating] = useState(false);
  const [dictationError, setDictationError] = useState<string | null>(null);
  const recognitionRef = useRef<DictationSpeechRecognition | null>(null);
  const draftRef = useRef("");

  useEffect(() => {
    draftRef.current = input;
  }, [input]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stopDictation = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsDictating(false);
  };

  const startDictation = () => {
    if (disabled) return;

    const dictationWindow = window as DictationWindow;
    const SpeechRecognitionCtor =
      dictationWindow.SpeechRecognition ?? dictationWindow.webkitSpeechRecognition;

    if (SpeechRecognitionCtor === undefined) {
      setDictationError("Speech recognition is not available in this build.");
      return;
    }

    setDictationError(null);
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = "en-US";

    const baseDraft = draftRef.current.trimEnd();

    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => {
        return event.results[index]?.[0]?.transcript ?? "";
      })
        .join(" ")
        .trim();

      if (!transcript) return;

      const nextValue = baseDraft.length > 0 ? `${baseDraft} ${transcript}` : transcript;
      setInput(nextValue);
    };

    recognition.onerror = (event) => {
      setDictationError(event.message || event.error);
      stopDictation();
    };

    recognition.onend = () => {
      setIsDictating(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setIsDictating(true);

    try {
      recognition.start();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setDictationError(message);
      stopDictation();
    }
  };

  const toggleDictation = () => {
    if (isDictating) {
      stopDictation();
      return;
    }

    startDictation();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    if (isDictating) {
      stopDictation();
    }
    onSendMessage(input);
    setInput("");
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 border-t border-zinc-900 bg-zinc-950/60 backdrop-blur-md">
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
            type="button"
            onClick={toggleDictation}
            disabled={disabled}
            aria-pressed={isDictating}
            title={isDictating ? "Stop dictation" : "Start dictation"}
            className={
              isDictating
                ? "bg-red-500 hover:bg-red-400 text-white p-1.5 rounded-lg transition-all disabled:opacity-50"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100 p-1.5 rounded-lg transition-all disabled:opacity-50"
            }
          >
            {isDictating ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
          <button
            type="submit"
            disabled={disabled}
            className="bg-zinc-100 hover:bg-zinc-200 text-zinc-950 p-1.5 rounded-lg transition-all disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      </div>
      <div className="max-w-4xl mx-auto mt-2 min-h-4 text-[11px] text-zinc-500">
        {dictationError !== null ? (
          <span className="text-red-400">{dictationError}</span>
        ) : isDictating ? (
          <span className="text-emerald-400">Listening for speech...</span>
        ) : null}
      </div>
    </form>
  );
}
