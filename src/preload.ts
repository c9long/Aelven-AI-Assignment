// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  sendMessageToAgent: (text: string) =>
    ipcRenderer.invoke("agent-message", text),
  onLogUpdate: (callback: (log: string) => void) =>
    ipcRenderer.on("backend-log", (_event, value) => callback(value)),
});
