const { app, BrowserWindow, Menu, ipcMain, webContents } = require('electron');
const path = require('path');
const net = require('net');
const fs = require('fs');
const os = require('os');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');

// ---------- Auto-updater setup ----------
log.transports.file.level = 'info';
autoUpdater.logger = log;
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

function sendUpdateStatus(status, data = {}) {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('update-status', { status, ...data });
    }
  } catch (_) {}
}

autoUpdater.on('checking-for-update', () => sendUpdateStatus('checking'));
autoUpdater.on('update-available', (info) => sendUpdateStatus('available', { version: info?.version }));
autoUpdater.on('update-not-available', () => sendUpdateStatus('not-available'));
autoUpdater.on('error', (err) => sendUpdateStatus('error', { error: err?.message || String(err) }));
autoUpdater.on('download-progress', (p) => sendUpdateStatus('downloading', {
  percent: Math.round(p?.percent || 0),
  bytesPerSecond: p?.bytesPerSecond,
  transferred: p?.transferred,
  total: p?.total,
}));
autoUpdater.on('update-downloaded', (info) => {
  sendUpdateStatus('downloaded', { version: info?.version });
  // Instala automaticamente na próxima abertura; força reinício aqui após 3s
  setTimeout(() => {
    try { autoUpdater.quitAndInstall(false, true); } catch (e) { log.error(e); }
  }, 3000);
});

let mainWindow = null;

// ---------- Logging ----------
const LOG_FILE = path.join(app.getPath('userData'), 'print-log.txt');
function logPrint(entry) {
  try {
    const line = `[${new Date().toISOString()}] ${JSON.stringify(entry)}\n`;
    fs.appendFile(LOG_FILE, line, () => {});
  } catch (_) {}
}

// ---------- TCP/IP 9100 RAW ----------
function printTcpRaw(host, port, bytes, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (ok, err) => {
      if (done) return;
      done = true;
      try { socket.destroy(); } catch (_) {}
      resolve({ success: ok, error: err });
    };
    socket.setTimeout(timeoutMs);
    socket.once('timeout', () => finish(false, 'TCP timeout'));
    socket.once('error', (e) => finish(false, e.message));
    socket.connect(port || 9100, host, () => {
      socket.write(Buffer.from(bytes), (err) => {
        if (err) return finish(false, err.message);
        // small delay to ensure data is flushed
        setTimeout(() => finish(true), 200);
      });
    });
  });
}

// ---------- Silent OS driver print (HTML) ----------
async function printHTMLSilent({ html, printerName, copies = 1, paperWidth = 80 }) {
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { offscreen: true, sandbox: true },
    });
    const widthMicrons = paperWidth === 58 ? 58000 : 80000;
    const dataUrl =
      'data:text/html;charset=utf-8,' +
      encodeURIComponent(
        `<html><head><meta charset="utf-8"><style>
          @page { margin: 0; size: ${paperWidth}mm auto; }
          body { font-family: monospace; font-size: 12px; margin: 4px; width: ${paperWidth - 4}mm; }
        </style></head><body>${html}</body></html>`
      );
    win.loadURL(dataUrl);
    win.webContents.once('did-finish-load', () => {
      let remaining = Math.max(1, copies | 0);
      const next = () => {
        win.webContents.print(
          {
            silent: true,
            printBackground: true,
            deviceName: printerName || undefined,
            margins: { marginType: 'none' },
            pageSize: { width: widthMicrons, height: 300000 },
          },
          (ok, reason) => {
            remaining -= 1;
            if (!ok || remaining <= 0) {
              try { win.destroy(); } catch (_) {}
              resolve({ success: !!ok, error: ok ? undefined : reason });
            } else {
              next();
            }
          }
        );
      };
      next();
    });
    win.webContents.once('did-fail-load', (_e, _c, desc) => {
      try { win.destroy(); } catch (_) {}
      resolve({ success: false, error: desc });
    });
  });
}

// ---------- Retry wrapper ----------
async function withRetry(fn, attempts = 3, delayMs = 500) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fn();
      if (res && res.success) {
        logPrint({ attempt: i, ok: true });
        return res;
      }
      lastErr = res?.error || 'unknown';
    } catch (e) {
      lastErr = e.message;
    }
    logPrint({ attempt: i, ok: false, error: lastErr });
    await new Promise((r) => setTimeout(r, delayMs * i));
  }
  return { success: false, error: `Falha após ${attempts} tentativas: ${lastErr}` };
}

// ---------- ESC/POS bytes builder for HTML route fallback ----------
function bytesToBuffer(data) {
  if (Buffer.isBuffer(data)) return data;
  if (Array.isArray(data)) return Buffer.from(data);
  if (data && data.type === 'Buffer' && Array.isArray(data.data)) return Buffer.from(data.data);
  if (data instanceof Uint8Array) return Buffer.from(data);
  return Buffer.from(String(data || ''), 'binary');
}

// ---------- IPC ----------
ipcMain.handle('get-printers', async () => {
  try {
    const wc = mainWindow?.webContents || webContents.getAllWebContents()[0];
    if (!wc || typeof wc.getPrintersAsync !== 'function') {
      logPrint({ type: 'get-printers', ok: false, error: 'API de impressoras indisponível' });
      return [];
    }

    const list = await wc.getPrintersAsync();
    const printers = (list || [])
      .filter((p) => p && p.name)
      .map((p) => ({
        name: p.name,
        displayName: p.displayName || p.name,
        description: p.description || '',
        status: p.status,
        isDefault: !!p.isDefault,
        options: p.options || {},
      }));

    logPrint({ type: 'get-printers', ok: true, count: printers.length });
    return printers;
  } catch (e) {
    logPrint({ type: 'get-printers', ok: false, error: e?.message || String(e) });
    return [];
  }
});

ipcMain.handle('print-receipt', async (_e, payload = {}) => {
  const { printerName, data, host, port, html, options = {} } = payload;
  const copies = Math.max(1, options.copies || 1);
  const paperWidth = options.paperWidth || 80;

  // Route 1: TCP/IP RAW (host given) — ESC/POS bytes
  if (host) {
    return withRetry(async () => {
      const buf = bytesToBuffer(data);
      let last = { success: false, error: 'no-data' };
      for (let c = 0; c < copies; c++) {
        last = await printTcpRaw(host, port || 9100, buf);
        if (!last.success) return last;
      }
      return last;
    });
  }

  // Route 2: Silent HTML via OS driver (USB / shared printer)
  if (html && printerName) {
    return withRetry(() => printHTMLSilent({ html, printerName, copies, paperWidth }));
  }

  // Route 3: Bytes are handled in renderer via Web Serial; here we just log success.
  logPrint({ note: 'print-receipt called without host/html — handled by renderer', printerName });
  return { success: true };
});

ipcMain.handle('print-test', async (_e, payload = {}) => {
  const { printerName, host, port, width = '80mm', storeName = 'Seu Gênio' } = payload;
  const paperWidth = parseInt(String(width)) || 80;
  const orderNumber = String(Math.floor(Math.random() * 900) + 100);
  const now = new Date().toLocaleString('pt-BR');
  const qrData = encodeURIComponent(`SEUGENIO|TESTE|#${orderNumber}|${Date.now()}`);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=${qrData}`;
  const html = `
    <div style="font-family:monospace;font-size:12px;line-height:1.35">
      <div style="text-align:center;font-weight:bold;font-size:16px">${storeName}</div>
      <div style="text-align:center;font-weight:bold;font-size:13px">*** FOLHA DE TESTE ***</div>
      <div style="text-align:center;font-size:11px">${now}</div>
      <div>------------------------------------------</div>
      <div><b>Pedido:</b> #${orderNumber} (TESTE)</div>
      <div><b>Cliente:</b> João da Silva</div>
      <div><b>Telefone:</b> (21) 99999-0000</div>
      <div><b>Endereço:</b> Rua Exemplo, 123 - Centro</div>
      <div><b>Pagamento:</b> Pix</div>
      <div>------------------------------------------</div>
      <div><b>ITENS</b></div>
      <div>1x  Hambúrguer Artesanal ......... R$ 32,00</div>
      <div>     + Bacon extra ............... R$  4,00</div>
      <div>2x  Refrigerante Lata ............ R$ 14,00</div>
      <div>1x  Batata Frita G ............... R$ 18,00</div>
      <div>------------------------------------------</div>
      <div style="text-align:right">Subtotal: R$ 68,00</div>
      <div style="text-align:right">Entrega:  R$  6,00</div>
      <div style="text-align:right;font-weight:bold;font-size:14px">TOTAL: R$ 74,00</div>
      <div>------------------------------------------</div>
      <div><b>Impressora:</b> ${printerName || (host ? host + ':' + (port || 9100) : 'padrão')}</div>
      <div><b>Largura:</b> ${paperWidth}mm</div>
      <div style="text-align:center;margin-top:8px">
        <img src="${qrUrl}" alt="QR" style="width:160px;height:160px"/>
        <div style="font-size:10px">Escaneie para validar o teste</div>
      </div>
      <div style="text-align:center;margin-top:6px">Seu Gênio - Impressão OK ✔</div>
      <div style="text-align:center;font-size:10px">-------- fim do teste --------</div>
    </div>
  `;
  if (host) {
    const text =
      '\x1B\x40' +
      '*** FOLHA DE TESTE ***\n' +
      `${storeName}\n` +
      `Pedido: #${orderNumber} (TESTE)\n` +
      'Cliente: Joao da Silva\n' +
      'Itens: 1x Hamburguer, 2x Refri, 1x Batata\n' +
      'TOTAL: R$ 74,00\n' +
      `Impressora: ${host}:${port || 9100}\n` +
      `Data: ${new Date().toLocaleString('pt-BR')}\n` +
      'Seu Genio - OK\n\n\n\n' +
      '\x1D\x56\x00';
    return withRetry(() => printTcpRaw(host, port || 9100, Buffer.from(text, 'binary')));
  }
  return withRetry(() => printHTMLSilent({ html, printerName, copies: 1, paperWidth }));
});

ipcMain.handle('print-html', async (_e, payload = {}) => {
  const { html, printerName, copies = 1, paperWidth = 80 } = payload;
  if (!html) return { success: false, error: 'HTML vazio' };
  return withRetry(() => printHTMLSilent({ html, printerName, copies, paperWidth }));
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Seu Gênio - Delivery',
    icon: path.join(__dirname, '..', 'public', 'logo-seu-genio.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  Menu.setApplicationMenu(null);
  // Carrega direto o site em produção — assim o app sempre mostra a versão mais recente
  // sem precisar reinstalar o .exe a cada atualização.
  const REMOTE_URL = 'https://seugeniodelivery.vercel.app/auth';
  win.loadURL(REMOTE_URL).catch((err) => {
    log.error('Falha ao carregar URL remota, caindo para build local:', err);
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  });
  mainWindow = win;
  win.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();
  // Checa por atualizações ao abrir (apenas em produção empacotada) e a cada 30 min
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify().catch((e) => log.error('update check failed', e));
    setInterval(() => {
      autoUpdater.checkForUpdatesAndNotify().catch((e) => log.error('update check failed', e));
    }, 30 * 60 * 1000);
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// IPC manual: renderer pode pedir checagem/instalação
ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { success: false, error: 'Somente em app empacotado' };
  try {
    const r = await autoUpdater.checkForUpdates();
    return { success: true, version: r?.updateInfo?.version };
  } catch (e) {
    return { success: false, error: e?.message || String(e) };
  }
});
ipcMain.handle('install-update-now', async () => {
  try { autoUpdater.quitAndInstall(false, true); return { success: true }; }
  catch (e) { return { success: false, error: e?.message || String(e) }; }
});
ipcMain.handle('get-app-version', async () => app.getVersion());

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Permitir Web Serial automaticamente para impressoras térmicas
app.on('web-contents-created', (_e, contents) => {
  contents.session.setPermissionRequestHandler((_wc, permission, cb) => {
    if (permission === 'serial' || permission === 'usb' || permission === 'bluetooth') return cb(true);
    cb(false);
  });
  let serialCallback = null;
  contents.session.on('select-serial-port', (event, portList, _webContents, callback) => {
    event.preventDefault();
    serialCallback = callback;
    if (portList && portList.length > 0) {
      try { serialCallback(portList[0].portId); } catch (_) {}
      serialCallback = null;
    }
  });
  contents.session.on('serial-port-added', (_event, port) => {
    if (serialCallback) {
      try { serialCallback(port.portId); } catch (_) {}
      serialCallback = null;
    }
  });
  contents.session.on('serial-port-removed', () => {});

  let btCallback = null;
  contents.session.on('select-bluetooth-device', (event, deviceList, callback) => {
    event.preventDefault();
    btCallback = callback;
    if (deviceList && deviceList.length > 0) {
      try { btCallback(deviceList[0].deviceId); } catch (_) {}
      btCallback = null;
    }
  });
});
