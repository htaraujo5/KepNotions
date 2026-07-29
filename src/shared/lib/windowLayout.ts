import {
  currentMonitor,
  getCurrentWindow,
  LogicalSize,
  primaryMonitor,
  type Monitor,
} from "@tauri-apps/api/window";

const SPLASH_SIZE = { width: 520, height: 220 };
const APP_SIZE = { width: 1280, height: 800 };
const APP_MIN = { width: 640, height: 480 };
const SCREEN_FIT = 0.82;

async function safe(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    console.warn(`[windowLayout] ${label}:`, err);
  }
}

function logicalMonitorSize(monitor: Monitor): { width: number; height: number } {
  const scale = monitor.scaleFactor || 1;
  return {
    width: monitor.size.width / scale,
    height: monitor.size.height / scale,
  };
}

async function resolveMainSize(): Promise<{ width: number; height: number }> {
  try {
    const monitor = (await currentMonitor()) ?? (await primaryMonitor());
    if (monitor) {
      const { width: sw, height: sh } = logicalMonitorSize(monitor);
      return {
        width: Math.min(APP_SIZE.width, Math.max(APP_MIN.width, Math.floor(sw * SCREEN_FIT))),
        height: Math.min(APP_SIZE.height, Math.max(APP_MIN.height, Math.floor(sh * SCREEN_FIT))),
      };
    }
  } catch {
    /* fall through */
  }
  return { ...APP_SIZE };
}

export async function applySplashWindow(): Promise<void> {
  const win = getCurrentWindow();
  await safe("decorations", () => win.setDecorations(false));
  await safe("resizable", () => win.setResizable(false));
  await safe("maximizable", () => win.setMaximizable(false));
  await safe("minimizable", () => win.setMinimizable(false));
  await safe("minSize", () => win.setMinSize(new LogicalSize(400, 180)));
  await safe("size", () => win.setSize(new LogicalSize(SPLASH_SIZE.width, SPLASH_SIZE.height)));
  await safe("title", () => win.setTitle("KepNotion"));
  await safe("center", () => win.center());
}

export async function applyMainWindow(): Promise<void> {
  const win = getCurrentWindow();
  const size = await resolveMainSize();

  await safe("decorations", () => win.setDecorations(false));
  await safe("unmaximize", () => win.unmaximize());
  await safe("resizable", () => win.setResizable(true));
  await safe("maximizable", () => win.setMaximizable(true));
  await safe("minimizable", () => win.setMinimizable(true));
  await safe("closable", () => win.setClosable(true));
  await safe("minSize-clear", () => win.setMinSize(null));
  await safe("size", () => win.setSize(new LogicalSize(size.width, size.height)));
  await safe("minSize", () => win.setMinSize(new LogicalSize(APP_MIN.width, APP_MIN.height)));
  await safe("title", () => win.setTitle("KepNotion"));
  await safe("center", () => win.center());
  await safe("focus", () => win.setFocus());
}
