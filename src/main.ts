import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import { AgentTools } from "./tools";

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string;
declare const MAIN_WINDOW_VITE_NAME: string;

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    backgroundColor: "#09090b",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
}

app.whenReady().then(() => {
  createWindow();

  // IPC channel processing requests from the Frontend Chat view
  ipcMain.handle("agent-message", async (_event, userPrompt: string) => {
    sendInternalLog(`Query received: "${userPrompt}"`);

    // 1. Classification
    const { intent, thought } = await classifyIntent(userPrompt);
    sendInternalLog(`User's intent classified as: "${intent}"`);

    // 2. Dispatching
    try {
      const [action, param] = intent.split("|");
      let result = "Action performed.";

      switch (action) {
        case "intent:open":
          result = await AgentTools.open(param?.split(":")[1]);
          break;
        case "intent:move":
          result = await AgentTools.move();
          break;
        case "intent:screenshot":
          result = await AgentTools.screenshot();
          break;
        default:
          result = "No recognized action.";
      }

      // 3. Return both to the UI
      return { content: result, thought };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      sendInternalLog(`Execution error: ${message}`);
      return { content: "Action failed.", thought };
    }
  });
});

function sendInternalLog(text: string) {
  if (mainWindow) {
    mainWindow.webContents.send(
      "backend-log",
      `[${new Date().toLocaleTimeString()}] ${text}`,
    );
  }
}

async function classifyIntent(userPrompt: string) {
  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gemma4:12b",
      prompt: `You are an OS automation agent.
Analyze the user's request. 
1. If the user wants to open an app, identify the Application Name (e.g., "Edge", "Chrome", "Outlook").
   - Output format: "intent:open|target:<Application Name>"
2. If the user wants to move the mouse, output: "intent:move"
3. If the user wants to take a screenshot, output: "intent:screenshot"
4. Other intents: "intent:none"

User: "${userPrompt}"
Reply ONLY with the intent string.`,
      think: true,
      stream: false,
    }),
  });

  const data = await response.json();
  const thought = data.thinking || "Analyzing system state...";

  const intent = data.response?.trim() || "intent:none";

  return { intent, thought };
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
