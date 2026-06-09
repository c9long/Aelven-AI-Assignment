import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Play } from "lucide-react";

// Window augmentation for Electron contextBridge API
interface ElectronAPI {
  transcribeAudio: (wavBase64: string) => Promise<string>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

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
  const draftRef = useRef("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    draftRef.current = input;
  }, [input]);

  useEffect(() => {
    return () => {
      const rec = mediaRecorderRef.current;
      if (rec && rec.state !== "inactive") {
        rec.stop();
      }
    };
  }, []);

  const stopDictation = () => {
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsDictating(false);
  };

  const startDictation = async () => {
    if (disabled) return;

    setDictationError(null);
    audioChunksRef.current = [];

    // Request microphone access first
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setDictationError(
        "Microphone access denied. Please allow microphone permissions.",
      );
      return;
    }

    const baseDraft = draftRef.current.trimEnd();

    // Use MediaRecorder to capture audio (outputs webm/ogg, which Whisper accepts)
    const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/ogg;codecs=vorbis")
        ? "audio/ogg;codecs=vorbis"
        : "audio/webm";

    const recorder = new MediaRecorder(stream, { mimeType });
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      // Release all mic tracks
      stream.getTracks().forEach((track) => track.stop());

      const blob = new Blob(audioChunksRef.current, { type: mimeType });

      // Convert to WAV via base64 (Whisper on Ollama expects PCM WAV)
      const wavBase64 = await blobToWavBase64(blob);

      try {
        const transcribedText =
          await window.electronAPI?.transcribeAudio(wavBase64);

        if (!transcribedText || transcribedText.trim().length === 0) {
          setDictationError("No speech detected. Please try again.");
          return;
        }

        const nextValue =
          baseDraft.length > 0
            ? `${baseDraft} ${transcribedText}`
            : transcribedText;
        setInput(nextValue);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setDictationError(
          `Transcription failed: ${message}. Ensure Ollama is running with a Whisper model.`,
        );
      }
    };

    recorder.start();
    setIsDictating(true);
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
            {isDictating ? (
              <MicOff className="h-3.5 w-3.5" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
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
          <span className="text-emerald-400">Listening... Speak clearly.</span>
        ) : null}
      </div>
    </form>
  );
}

// Convert audio blob to WAV/PCM base64 for Ollama Whisper API
function blobToWavBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const arrayBuffer = reader.result as ArrayBuffer;
      const view = new DataView(arrayBuffer);

      // Parse input format (webm/ogg container) — we need raw PCM data
      // Since MediaRecorder outputs webm/ogg, decode via AudioContext for WAV
      const audioContext = new AudioContext();
      blob.arrayBuffer().then((buffer) => {
        audioContext.decodeAudioData(buffer).then((decodedData) => {
          const wav = encodeWav(decodedData);
          const bytes = new Uint8Array(wav);
          let binary = "";
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          resolve(btoa(binary));
          audioContext.close();
        });
      });
    };
    reader.onerror = () => {
      reject(new Error("Failed to read audio data"));
    };
    reader.readAsArrayBuffer(blob);
  });
}

// Encode AudioBuffer to WAV (PCM 16-bit, mono, 16kHz) — standard Whisper format
function encodeWav(decodedData: AudioBuffer): ArrayBuffer {
  const numChannels = decodedData.numberOfChannels;
  const sampleRate = decodedData.sampleRate;
  // Resample to 16kHz (Whisper's native sampling rate) with mono channel mixdown
  const resampled = resampleToMono16k(decodedData);
  const channels = resampled.numberOfChannels;
  const sr = resampled.sampleRate;

  const length = resampled.length * channels * 2; // 16-bit PCM = 2 bytes per sample
  const buffer = new ArrayBuffer(44 + length);
  const view = new DataView(buffer);

  // WAV header (RIFF format)
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + length, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, channels, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * channels * 2, true); // byte rate
  view.setUint16(32, channels * 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(view, 36, "data");
  view.setUint32(40, length, true);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < resampled.length; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const sample = resampled.getChannelData(ch)[i];
      const int16 = Math.max(-1, Math.min(1, sample)) * 32767;
      view.setInt16(offset, int16, true);
      offset += 2;
    }
  }

  return buffer;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

// Resample AudioBuffer to mono at 16kHz using simple linear interpolation
function resampleToMono16k(source: AudioBuffer): AudioBuffer {
  const targetLength = Math.round(
    (source.duration * 16000) / source.sampleRate,
  );
  const destination = new AudioContext({ sampleRate: 16000 }).createBuffer(
    1,
    targetLength,
    16000,
  );
  const dstData = destination.getChannelData(0);

  for (let i = 0; i < targetLength; i++) {
    const position = i * (source.sampleRate / 16000);
    const index = Math.floor(position);
    const fraction = position - index;
    const srcChannel = source.getChannelData(0);

    if (index + 1 < srcChannel.length) {
      dstData[i] =
        srcChannel[index] * (1 - fraction) + srcChannel[index + 1] * fraction;
    } else {
      dstData[i] = srcChannel[index] || 0;
    }
  }

  return destination;
}
