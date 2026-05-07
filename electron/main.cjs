const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { PosPrinter } = require('electron-pos-printer');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    title: "Seu Gênio - Gestor de Pedidos",
    icon: path.join(__dirname, '..', 'public', 'logo-seu-genio.png'),
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  // IPC Handlers
  ipcMain.handle('get-printers', async () => {
    if (!mainWindow) return [];
    return await mainWindow.webContents.getPrintersAsync();
  });

  ipcMain.handle('print-receipt', async (event, { printerName, data, options }) => {
    try {
      await PosPrinter.print(data, {
        printerName,
        silent: true,
        preview: false,
        width: options.width || '80mm',
        margin: '0 0 0 0',
        copies: options.copies || 1,
        timeOutPerLine: 400,
        pageSize: '80mm'
      });
      return { success: true };
    } catch (error) {
      console.error('Print Error:', error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('print-test', async (event, { printerName, width }) => {
    const data = [
      {
        type: 'text',
        value: 'TESTE DE IMPRESSORA',
        style: { fontWeight: '700', textAlign: 'center', fontSize: '18px' }
      },
      {
        type: 'text',
        value: 'Seu Gênio Delivery',
        style: { textAlign: 'center', fontSize: '14px' }
      },
      {
        type: 'text',
        value: 'Pedido #0001',
        style: { textAlign: 'center', fontSize: '14px', marginBottom: '10px' }
      },
      {
        type: 'text',
        value: '1x X-Burguer\n1x Refrigerante',
        style: { fontSize: '12px' }
      },
      {
        type: 'text',
        value: '\nTOTAL: R$ 39,90',
        style: { fontWeight: '700', fontSize: '16px' }
      },
      {
        type: 'text',
        value: '\nObrigado pela preferência',
        style: { textAlign: 'center', fontSize: '12px' }
      }
    ];

    try {
      await PosPrinter.print(data, { printerName, silent: true, preview: false, width: width || '80mm' });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('print-html', async (event, { html, printerName }) => {
    const workerWin = new BrowserWindow({ show: false });
    workerWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    
    return new Promise((resolve) => {
      workerWin.webContents.on('did-finish-load', () => {
        workerWin.webContents.print({
          silent: true,
          printBackground: true,
          deviceName: printerName || ''
        }, (success, failureReason) => {
          workerWin.close();
          resolve({ success, error: failureReason });
        });
      });
    });
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});