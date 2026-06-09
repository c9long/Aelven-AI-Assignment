// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  sendMessageToAgent: (text: string) =>
    ipcRenderer.invoke("agent-message", text),
  onLogUpdate: (callback: (log: string) => void) => {
    const handler = (_event: any, value: string) => callback(value);
    ipcRenderer.on("backend-log", handler);
    return () => ipcRenderer.removeListener("backend-log", handler);
  },
  transcribeAudio: (wavBase64: string) =>
    ipcRenderer.invoke("ollama-transcribe-audio", wavBase64),
});
