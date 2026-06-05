import { app, BrowserWindow, ipcMain, clipboard, nativeImage } from "electron";
import path from "path";
import { mouse, straightTo } from "@nut-tree-fork/nut-js";
import screenshot from "screenshot-desktop";
import { exec } from "child_process";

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
    try {
      // Direct call to local Ollama API

      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gemma4:12b",
          prompt: `You are an OS desktop automation agent. 
Classify the request into: "move", "screenshot", or "open:<app_name>". 
If the user wants to open an app, output "open:appname" (e.g., "open:notepad").
If no action is requested, reply "none".
User instruction: "${userPrompt}"
Reply with ONLY the action command. Do not include extra text.`,
          stream: false,
        }),
      });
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
      if (decision.startsWith("open:")) {
        const appName = decision.split(":")[1]; // Extracts the part after the colon
        sendInternalLog(`Action detected: Opening ${appName}`);

        if (!appName || appName === "") {
          sendInternalLog("Error: Could not identify application name.");
        }

        // Use child_process to launch the app
        import("child_process").then(({ exec }) => {
          exec(`start ${appName}`, (error) => {
            if (error) {
              sendInternalLog(`Failed to open ${appName}: ${error.message}`);
            } else {
              sendInternalLog(`${appName} launched successfully.`);
              actionResult = `Successfully opened ${appName}.`;
            }
          });
        });
        return { content: actionResult, thought };
      } else {
        switch (decision) {
          case "move":
            sendInternalLog("Action detected: Moving mouse to (400, 400).");
            await mouse.move(straightTo({ x: 400, y: 400 }));
            actionResult = "Mouse moved to target.";
            sendInternalLog("Mouse action successful."); // New specific log
            return { content: actionResult, thought };

          case "screenshot":
            sendInternalLog("Action detected: Taking screenshot.");
            const imgBuffer = await screenshot({ format: "png" });
            clipboard.writeImage(nativeImage.createFromBuffer(imgBuffer));
            actionResult = "Screenshot captured and saved to clipboard.";
            sendInternalLog(
              `Screenshot process complete: ${imgBuffer.length} bytes.`,
            ); // New specific log
            return { content: actionResult, thought };

          case "open":
            // We need the LLM to provide the app name
            // Let's assume you update the prompt to output: "open:notepad"
            const appName = fullText.split(":")[1]?.trim() || "explorer";
            sendInternalLog(`Action detected: Opening ${appName}`);

            exec(`start ${appName}`, (error) => {
              if (error) {
                sendInternalLog(`Failed to open ${appName}: ${error.message}`);
              } else {
                sendInternalLog(`${appName} launched successfully.`);
              }
            });
            actionResult = `Attempted to open ${appName}.`;
            return { content: actionResult, thought };

          default:
            sendInternalLog(
              `Action mismatch: No tool matched for decision "${decision}"`,
            );
            actionResult = "No specific tool action was triggered.";
            return { content: actionResult, thought };
        }
      }
    } catch (error) {
      sendInternalLog(
        `Error processing agent message: ${(error as Error).message}`,
      );
      return {
        content: "An error occurred while processing your request.",
        thought: "Error details logged in backend.",
      };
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

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
