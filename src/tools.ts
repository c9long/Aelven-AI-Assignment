import { execSync } from "child_process";
import { mouse, straightTo } from "@nut-tree-fork/nut-js";
import screenshot from "screenshot-desktop";
import { clipboard, nativeImage, shell } from "electron";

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

export const AgentTools = {
  move: async (x = 400, y = 400) => {
    await mouse.move(straightTo({ x, y }));
    return `Mouse moved to (${x}, ${y})`;
  },

  screenshot: async () => {
    const imgBuffer = await screenshot({ format: "png" });
    clipboard.writeImage(nativeImage.createFromBuffer(imgBuffer));
    return "Screenshot saved to clipboard.";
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
