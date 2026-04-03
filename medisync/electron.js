require('dotenv').config();
const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const { fork } = require('child_process');

let mainWindow;
let backendProcess;

const isDev = process.env.NODE_ENV === 'development';

function startBackend() {
  backendProcess = fork(path.join(__dirname, 'backend/src/server.js'), [], {
    env: { ...process.env, NODE_ENV: process.env.NODE_ENV || 'production' },
    silent: false,
  });
  backendProcess.on('message', (msg) => console.log('[BACKEND]', msg));
  backendProcess.on('error', (err) => console.error('[BACKEND ERROR]', err));
  backendProcess.on('exit', (code) => console.log('[BACKEND] Exited with code', code));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    titleBarStyle: 'hidden',
    frame: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'frontend/public/icon.ico'),
    backgroundColor: '#F7F9FC',
    show: false,
  });

  // Load app
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'frontend/dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

// IPC: Window controls (since titleBarStyle is hidden)
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

// IPC: Show native notification
ipcMain.on('notification:show', (_event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});

app.whenReady().then(() => {
  startBackend();
  // Small delay to let backend start
  setTimeout(createWindow, 1500);
});

app.on('window-all-closed', () => {
  if (backendProcess) backendProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on('before-quit', () => {
  if (backendProcess) backendProcess.kill();
});
