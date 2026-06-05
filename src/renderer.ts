import "./index.css";
import "./App";

// Keep your IPC interface types here so TypeScript stays happy
declare global {
  interface Window {
    electronAPI: {
      sendMessageToAgent: (
        text: string,
      ) => Promise<{ content: string; thought: string }>;
      onLogUpdate: (callback: (log: string) => void) => void;
    };
  }
}
