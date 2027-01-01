import { mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser } from '@wdio/globals';

const desktopDir = path.dirname(fileURLToPath(import.meta.url));

function resolveDebugAppPath() {
  if (process.env.TAURI_APP_PATH) {
    return process.env.TAURI_APP_PATH;
  }

  if (os.platform() === 'darwin') {
    return path.join(desktopDir, 'src-tauri', 'target', 'debug', 'bundle', 'macos', 'Xcreener.app');
  }

  const ext = os.platform() === 'win32' ? '.exe' : '';
  return path.join(desktopDir, 'src-tauri', 'target', 'debug', `xcreener-desktop${ext}`);
}

function resolveTauriOptions() {
  const options: {
    application: string;
    webviewOptions?: { userDataFolder: string };
  } = {
    application: resolveDebugAppPath(),
  };

  // WebView2 on Windows CI needs a writable user-data folder or msedgedriver
  // fails with "DevToolsActivePort file doesn't exist" during session create.
  if (os.platform() === 'win32') {
    const userDataFolder = path.join(os.tmpdir(), `xcreener-e2e-webview-${process.pid}`);
    mkdirSync(userDataFolder, { recursive: true });
    options.webviewOptions = { userDataFolder };
  }

  return options;
}

/** Runs in the page. */
function currentWindowLabel() {
  const { __TAURI_INTERNALS__: internals } = window as Window & {
    __TAURI_INTERNALS__?: { metadata?: { currentWindow?: { label: string } } };
  };
  return internals?.metadata?.currentWindow?.label ?? null;
}

export const config = {
  runner: 'local',
  hostname: '127.0.0.1',
  port: 4444,
  path: '/',
  specs: ['./e2e-native/specs/**/*.ts'],
  maxInstances: 1,
  capabilities: [
    {
      browserName: 'wry',
      // WebdriverIO 9 adds `webSocketUrl: true` (BiDi) for any named browser; WebKitWebDriver
      // without BiDi then answers "Failed to match capabilities". tauri-driver speaks classic WebDriver.
      'wdio:enforceWebDriverClassic': true,
      'tauri:options': resolveTauriOptions(),
    },
  ],
  reporters: ['spec'],
  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 120_000,
  },
  waitforTimeout: 15_000,
  connectionRetryTimeout: 180_000,
  connectionRetryCount: 3,
  // The driver attaches to any webview, sometimes before its page loads. Specs need the main window.
  before: async () => {
    await browser.waitUntil(
      async () => {
        for (const handle of await browser.getWindowHandles()) {
          await browser.switchToWindow(handle);
          if ((await browser.execute(currentWindowLabel)) === 'main') {
            return true;
          }
        }
        return false;
      },
      { timeout: 30_000, interval: 100, timeoutMsg: 'the main window never loaded' }
    );
  },
};

export default config;
