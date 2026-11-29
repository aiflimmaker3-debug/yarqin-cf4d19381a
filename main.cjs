const { app, BrowserWindow, shell, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
// Serve the web files from app://local/ (like a real web server) so absolute
// paths ("/assets/x.js"), fetch(), ES modules and localStorage all work.
const WWW = path.join(__dirname, 'www');
const START = "index.html";
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);
function resolveFile(u) {
  let rel; try { rel = decodeURIComponent(new URL(u).pathname); } catch { return null; }
  const file = path.normalize(path.join(WWW, rel));
  if (file !== WWW && !file.startsWith(WWW + path.sep)) return null;
  try { if (fs.statSync(file).isDirectory()) return path.join(file, 'index.html'); } catch {}
  return file;
}
function createWindow() {
  const win = new BrowserWindow({ width: 1200, height: 800, minWidth: 360, minHeight: 560, autoHideMenuBar: true, backgroundColor: "#160d2b", icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const external = url => { if (!/^(app|devtools|about|data|blob|javascript):/i.test(url)) shell.openExternal(url).catch(() => {}); };
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('app://local/')) win.loadURL(url); else external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://local/')) { e.preventDefault(); external(url); } });
  win.loadURL('app://local/' + START);
}
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit(); else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('app', req => {
      const file = resolveFile(req.url);
      if (!file || !fs.existsSync(file)) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
      return net.fetch(pathToFileURL(file).toString());
    });
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
}
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
