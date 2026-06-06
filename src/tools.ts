import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { execSync } from "child_process";
import { app, clipboard, shell, screen, desktopCapturer } from "electron";

const require = createRequire(import.meta.url);

type RobotjsModule = {
  moveMouse(x: number, y: number): void;
};

function loadRobotjs(): RobotjsModule {
  const packagedRobotjsPath = path.join(process.resourcesPath, "robotjs");

  if (app.isPackaged && fs.existsSync(packagedRobotjsPath)) {
    return require(packagedRobotjsPath) as RobotjsModule;
  }

  return require("robotjs") as RobotjsModule;
}

function getAppDictionary(): Record<string, string> {
  const psCommand = `powershell -NoProfile -Command "$StartMenuPaths = @(\\"C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\", \\"$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\"); $Shell = New-Object -ComObject WScript.Shell; Get-ChildItem -Path $StartMenuPaths -Filter \\"*.lnk\\" -File -Recurse | Select-Object @{Name='Name'; Expression={$_.BaseName}}, @{Name='Path'; Expression={try { $Shell.CreateShortcut($_.FullName).TargetPath } catch { \\"\\" }}} | Where-Object { $_.Path -ne \\"\\" } | ConvertTo-Json -Compress"`;

  try {
    const output = execSync(psCommand, {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    }).trim();

    if (!output) {
      console.warn("No applications found in Start Menu.");
      return {};
    }

    const list = JSON.parse(output);
    const appMap: Record<string, string> = {};
    const appArray = Array.isArray(list) ? list : [list];

    appArray.forEach((app) => {
      if (app.Name && app.Path) {
        appMap[app.Name.toLowerCase()] = app.Path;
      }
    });

    return appMap;
  } catch (e) {
    console.error("Failed to fetch apps:", e);
    return {};
  }
}

function findBestMatch(target: string, appMap: Record<string, string>) {
  const normalizedTarget = target.toLowerCase();

  const appList = Object.entries(appMap).map(([name, path]) => ({
    name,
    path,
  }));

  // 1. Exact match
  const exact = appList.find((app) => app.name === normalizedTarget);
  if (exact) return exact;

  // 2. Starts with match
  const startsWith = appList.find((app) =>
    app.name.startsWith(normalizedTarget),
  );
  if (startsWith) return startsWith;

  // 3. Includes match
  return appList.find((app) => app.name.includes(normalizedTarget));
}

async function takeScreenshotAndCopy() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.size;

  const scaleFactor = primaryDisplay.scaleFactor;
  const pixelWidth = width * scaleFactor;
  const pixelHeight = height * scaleFactor;

  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: pixelWidth, height: pixelHeight },
  });

  const screenImage = sources[0].thumbnail;

  clipboard.writeImage(screenImage);
}

export const AgentTools = {
  screenshot: async () => {
    await takeScreenshotAndCopy();
    return "Screenshot saved to clipboard.";
  },

  move: async () => {
    const robotjs = loadRobotjs();
    robotjs.moveMouse(500, 500);
    return "Mouse moved to 500, 500.";
  },

  open: async (target: string) => {
    const appMap = getAppDictionary();
    const normalizedTarget = target.toLowerCase();

    // Find the key that matches
    const { name: matchName } = findBestMatch(normalizedTarget, appMap) || {};

    if (matchName) {
      const pathToOpen = appMap[matchName];
      // Using shell.openPath is the safest, most Electron-native way
      await shell.openPath(pathToOpen);
      return `Launched: ${matchName}`;
    }
    return `Could not find application: ${target}`;
  },
};
