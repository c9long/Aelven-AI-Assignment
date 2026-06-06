import { spawn } from "child_process";
import { mouse, straightTo } from "@nut-tree-fork/nut-js";
import screenshot from "screenshot-desktop";
import { clipboard, nativeImage } from "electron";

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
    spawn("cmd.exe", ["/c", `start ${target}`], {
      detached: true,
      stdio: "ignore",
    });
    return `Attempted to open ${target}.`;
  },
};
