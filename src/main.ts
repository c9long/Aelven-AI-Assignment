import { app, BrowserWindow, ipcMain, clipboard, nativeImage } from "electron";
import path from "path";
import { mouse, straightTo } from "@nut-tree-fork/nut-js";
import screenshot from "screenshot-desktop";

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
    const data = await response.json();
    const fullText = data.response || "";

    // Keep the original thought/content extraction
    const thoughtMatch = fullText.match(/<think>([\s\S]*?)<\/think>/);
    const thought = thoughtMatch
      ? thoughtMatch[1].trim()
      : "Analyzing system state...";

    // Log the LLM's raw intent before routing
    sendInternalLog(`LLM Analysis: ${thought}`);
    sendInternalLog(`LLM Raw Output: ${fullText}`);

    const decision = fullText.trim().toLowerCase();
    let actionResult = "No action performed.";

    // ROUTING LOGIC
    switch (decision) {
      case "move":
        sendInternalLog("Action detected: Moving mouse to (400, 400).");
        await mouse.move(straightTo({ x: 400, y: 400 }));
        actionResult = "Mouse moved to target.";
        sendInternalLog("Mouse action successful."); // New specific log
        break;

      case "screenshot":
        sendInternalLog("Action detected: Taking screenshot.");
        const imgBuffer = await screenshot({ format: "png" });
        clipboard.writeImage(nativeImage.createFromBuffer(imgBuffer));
        actionResult = "Screenshot captured and saved to clipboard.";
        sendInternalLog(
          `Screenshot process complete: ${imgBuffer.length} bytes.`,
        ); // New specific log
        break;

      default:
        sendInternalLog(
          `Action mismatch: No tool matched for decision "${decision}"`,
        );
        actionResult = "No specific tool action was triggered.";
        break;
    }

    sendInternalLog("Action confirmation pipeline closed cleanly.");
    return { content: actionResult, thought };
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

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
