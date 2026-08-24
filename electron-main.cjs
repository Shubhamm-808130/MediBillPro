const { app, BrowserWindow } = require('electron');
const path = require('path');
const { fork } = require('child_process');

let backendProcess = null;
let mainWindow = null;

function startBackend() {
  // Start the Node.js Express server
  const serverPath = path.join(__dirname, 'server', 'index.js');
  const isPackaged = app.isPackaged;
  const userDataPath = app.getPath('userData');
  backendProcess = fork(serverPath, [], {
    env: { 
      ...process.env, 
      PORT: '3001', 
      NODE_ENV: isPackaged ? 'production' : 'development',
      USER_DATA_PATH: userDataPath
    }
  });

  backendProcess.on('error', (err) => {
    console.error('Failed to start backend server:', err);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'MediBill Pharmacy Manager Pro',
    icon: path.join(__dirname, 'public', 'favicon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Load the built frontend index.html
  const distPath = path.join(__dirname, 'dist', 'index.html');
  mainWindow.loadFile(distPath).catch(() => {
    // If not built yet, load the local dev server
    mainWindow.loadURL('http://localhost:5173');
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Terminate backend process when Electron app closes
  if (backendProcess) {
    backendProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
