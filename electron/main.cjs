const { app, BrowserWindow, Menu, ipcMain, webContents } = require('electron');
const path = require('path');
const net = require('net');
const fs = require('fs');
const os = require('os');
// Módulos opcionais: se não estiverem embutidos no pacote, o app abre normalmente
function safeRequire(name) {
  try { return require(name); } catch (_) { return null; }
}
const noopLog = { info() {}, warn() {}, error() {}, transports: { file: {} } };
const log = safeRequire('electron-log') || noopLog;
const autoUpdater = (safeRequire('electron-updater') || {}).autoUpdater || null;

// ---------- Auto-updater setup ----------
try { log.transports.file.level = 'info'; } catch (_) {}
if (autoUpdater) {
  autoUpdater.logger = log;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
}

function sendUpdateStatus(status, data = {}) {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('update-status', { status, ...data });
    }
  } catch (_) {}
}

if (autoUpdater) {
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
    // O dono pediu que a versão nova entre sozinha assim que o download
    // termina, sem esperar o programa ser fechado. Avisa a tela e instala na
    // hora, reabrindo o programa em seguida.
    sendUpdateStatus('downloaded', { version: info?.version });
    try {
      autoUpdater.quitAndInstall(true, true);
    } catch (e) {
      log.error('install after download failed', e);
    }
  });
}


// Evita que o Chromium reduza a prioridade das janelas ocultas: sem isso a
// janela de impressão "dorme" e a comanda leva segundos para sair.
try {
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
  app.commandLine.appendSwitch('disable-print-preview');
} catch (_) {}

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
        // O callback de escrita confirma que os dados já foram entregues ao
        // sistema; só mantemos uma margem mínima antes de encerrar a conexão.
        setTimeout(() => finish(true), 30);
      });
    });
  });
}

// ---------- Silent OS driver print (HTML) ----------
// Reaproveita uma única janela oculta: criar/destruir um BrowserWindow a cada
// comanda custava segundos. A janela é criada na primeira impressão e mantida
// aquecida para as próximas.
let printWin = null;
let printQueue = Promise.resolve();

let printWinReady = null;

function getPrintWindow() {
  if (printWin && !printWin.isDestroyed()) return printWin;
  printWin = new BrowserWindow({
    show: false,
    // Sem "offscreen": esse modo renderiza por software e congela quando ocioso,
    // o que atrasava vários segundos a saída da comanda.
    webPreferences: {
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  printWin.on('closed', () => { printWin = null; printWinReady = null; });
  const wc = printWin.webContents;
  printWinReady = new Promise((resolve) => {
    wc.once('did-finish-load', () => resolve());
    wc.once('did-fail-load', () => resolve());
  });
  wc.loadURL('data:text/html;charset=utf-8,<html><body></body></html>').catch(() => {});
  return printWin;
}

/** Deixa a janela de impressão pronta antes da primeira comanda. */
function warmPrintWindow() {
  try {
    getPrintWindow();
  } catch (_) {}
}

function printHTMLSilentJob({ html, printerName, copies = 1, paperWidth = 80 }) {
  return new Promise((resolve) => {
    let win;
    try {
      win = getPrintWindow();
    } catch (e) {
      return resolve({ success: false, error: e?.message || String(e) });
    }
    const dimensions = require('./thermalPaper.cjs').getThermalPaperDimensions(paperWidth);
    paperWidth = dimensions.paperWidth;
    const { widthMicrons, printableWidth } = dimensions;

    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      resolve(res);
    };

    const doPrint = () => {
      // Fase de impressão: drivers como o da Bematech MP-4200 podem levar
      // vários segundos para receber o trabalho no spooler do Windows.
      clearTimeout(guard);
      guard = setTimeout(() => finish({ success: false, error: 'A impressora demorou para responder' }), 45_000);
      let remaining = Math.max(1, copies | 0);
      const next = () => {
        win.webContents.print(
          {
            silent: true,
            printBackground: true,
            deviceName: printerName || undefined,
            margins: { marginType: 'none' },
            pageSize: { width: widthMicrons, height: 300000 },
            scaleFactor: 100,
          },
          (ok, reason) => {
            remaining -= 1;
            if (!ok || remaining <= 0) {
              finish({ success: !!ok, error: ok ? undefined : reason });
            } else {
              next();
            }
          }
        );
      };
      next();
    };

    // Se a janela travar por algum motivo, não deixa a comanda presa.
    let guard = setTimeout(() => {
      try { if (printWin && !printWin.isDestroyed()) printWin.destroy(); } catch (_) {}
      printWin = null;
      printWinReady = null;
      finish({ success: false, error: 'Tempo esgotado ao preparar a impressão' });
    }, 15_000);

    const pageStyles = `@page { margin: 0; size: ${paperWidth}mm auto; }
      html, body { margin: 0 !important; padding: 0 !important; width: ${paperWidth}mm; min-width: ${paperWidth}mm; background: #fff; }
      .thermal-receipt { width: ${printableWidth}mm !important; max-width: ${printableWidth}mm !important; margin-left: auto !important; margin-right: auto !important; }`;

    // Reaproveita a mesma página já carregada: trocar apenas o conteúdo é
    // instantâneo, enquanto recarregar a janela custava segundos.
    const inject = `(() => new Promise((done) => {
      document.head.innerHTML = ${JSON.stringify(`<meta charset="utf-8"><style>${pageStyles}</style>`)};
      document.body.innerHTML = ${JSON.stringify(html)};
      const imgs = Array.from(document.images).filter((i) => !i.complete);
      if (!imgs.length) return done(true);
      let left = imgs.length;
      const tick = () => { if (--left <= 0) done(true); };
      imgs.forEach((i) => { i.addEventListener('load', tick, { once: true }); i.addEventListener('error', tick, { once: true }); });
      setTimeout(() => done(true), 1200);
    }))()`;

    (printWinReady || Promise.resolve())
      .then(() => win.webContents.executeJavaScript(inject, true))
      .then(() => doPrint())
      .catch((e) => finish({ success: false, error: e?.message || String(e) }));
  });
}

// ---------- Fallback: janela nova por comanda (carrega arquivo temporário) ----------
// Alguns drivers (ex.: Bematech MP-4200 TH) travam com a janela reaproveitada ou
// com tamanho de página personalizado. Este modo é mais lento, porém mais compatível.
function printHTMLFreshJob({ html, printerName, copies = 1, paperWidth = 80, customSize = true }) {
  return new Promise((resolve) => {
    const fs = require('fs');
    const os = require('os');
    const tmpFile = path.join(os.tmpdir(), `seugenio-print-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
    const dimensions = require('./thermalPaper.cjs').getThermalPaperDimensions(paperWidth);
    paperWidth = dimensions.paperWidth;
    const { widthMicrons, printableWidth } = dimensions;
    const doc = `<!doctype html><html><head><meta charset="utf-8"><style>
      @page { margin: 0; }
      html, body { margin: 0 !important; padding: 0 !important; background: #fff; }
      body { width: ${printableWidth}mm; }
      .thermal-receipt { width: ${printableWidth}mm !important; max-width: ${printableWidth}mm !important; }
    </style></head><body>${html}</body></html>`;

    let win = null;
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      setTimeout(() => {
        try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) {}
        try { fs.unlinkSync(tmpFile); } catch (_) {}
      }, 1500);
      resolve(res);
    };
    const guard = setTimeout(() => finish({ success: false, error: 'Tempo esgotado (modo compatível)' }), 60_000);

    try {
      fs.writeFileSync(tmpFile, doc, 'utf8');
      win = new BrowserWindow({ show: false, webPreferences: { sandbox: true, backgroundThrottling: false } });
    } catch (e) {
      return finish({ success: false, error: e?.message || String(e) });
    }

    win.webContents.once('did-finish-load', () => {
      // Dá tempo para imagens (logo/QR) carregarem.
      setTimeout(() => {
        let remaining = Math.max(1, copies | 0);
        const opts = {
          silent: true,
          printBackground: true,
          deviceName: printerName || undefined,
          margins: { marginType: 'none' },
        };
        if (customSize) {
          opts.pageSize = { width: widthMicrons, height: 300000 };
        }
        const next = () => {
          try {
            win.webContents.print(opts, (ok, reason) => {
              remaining -= 1;
              if (!ok || remaining <= 0) finish({ success: !!ok, error: ok ? undefined : reason });
              else next();
            });
          } catch (e) {
            finish({ success: false, error: e?.message || String(e) });
          }
        };
        next();
      }, 1500);
    });
    win.webContents.once('did-fail-load', (_e, code, desc) => finish({ success: false, error: `Falha ao carregar comanda: ${desc || code}` }));
    win.loadFile(tmpFile).catch(() => {});
  });
}

// Confere se o nome da impressora existe no Windows (ignorando maiúsculas/espaços).
async function resolvePrinterName(printerName) {
  if (!printerName) return undefined;
  try {
    const wc = mainWindow?.webContents || webContents.getAllWebContents()[0];
    if (!wc || typeof wc.getPrintersAsync !== 'function') return printerName;
    const list = (await wc.getPrintersAsync()) || [];
    const norm = (s) => String(s || '').trim().toLowerCase();
    const exact = list.find((p) => p.name === printerName);
    if (exact) return exact.name;
    const loose = list.find((p) => norm(p.name) === norm(printerName) || norm(p.displayName) === norm(printerName));
    if (loose) {
      logPrint({ note: 'printer name matched loosely', requested: printerName, using: loose.name });
      return loose.name;
    }
    const partial = list.find((p) => norm(p.name).includes(norm(printerName)) || norm(printerName).includes(norm(p.name)));
    if (partial) {
      logPrint({ note: 'printer name matched partially', requested: printerName, using: partial.name });
      return partial.name;
    }
    logPrint({ note: 'printer not found, using default', requested: printerName, available: list.map((p) => p.name) });
    return undefined;
  } catch (_) {
    return printerName;
  }
}

// Tenta 3 modos diferentes até um funcionar:
// 1) janela reaproveitada (rápido), 2) janela nova com tamanho 80mm, 3) janela nova com tamanho padrão do driver.
async function printHTMLRobustJob(payload) {
  const printerName = await resolvePrinterName(payload.printerName);
  const p = { ...payload, printerName };
  const errors = [];

  const r1 = await printHTMLSilentJob(p);
  logPrint({ mode: 'reused-window', printerName, ok: !!r1?.success, error: r1?.error });
  if (r1?.success) return r1;
  errors.push(`modo 1: ${r1?.error}`);

  const r2 = await printHTMLFreshJob({ ...p, customSize: true });
  logPrint({ mode: 'fresh-custom-size', printerName, ok: !!r2?.success, error: r2?.error });
  if (r2?.success) return r2;
  errors.push(`modo 2: ${r2?.error}`);

  const r3 = await printHTMLFreshJob({ ...p, customSize: false });
  logPrint({ mode: 'fresh-driver-size', printerName, ok: !!r3?.success, error: r3?.error });
  if (r3?.success) return r3;
  errors.push(`modo 3: ${r3?.error}`);

  return { success: false, error: errors.join(' | ') };
}

// Serializa os trabalhos para não concorrerem pela mesma janela.
function printHTMLSilent(payload) {
  const run = printQueue.then(() => printHTMLRobustJob(payload));
  printQueue = run.catch(() => {});
  return run;
}

// ---------- Retry wrapper ----------
async function withRetry(fn, attempts = 3, delayMs = 800) {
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

  // Route 2: Silent HTML via OS driver (USB / shared printer).
  // printerName may be empty -> Electron falls back to the default printer.
  if (html) {
    return withRetry(() => printHTMLSilent({ html, printerName, copies, paperWidth }), 2);
  }

  // Route 3: no HTML and no host -> nothing was printed. Report failure so the
  // print queue can retry instead of marking the job as done.
  logPrint({ note: 'print-receipt called without host/html', printerName, ok: false });
  return { success: false, error: 'Nenhum destino de impressão (sem host e sem HTML)' };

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
  return withRetry(() => printHTMLSilent({ html, printerName, copies: 1, paperWidth }), 2);
});

ipcMain.handle('print-html', async (_e, payload = {}) => {
  const { html, printerName, copies = 1, paperWidth = 80 } = payload;
  if (!html) return { success: false, error: 'HTML vazio' };
  return withRetry(() => printHTMLSilent({ html, printerName, copies, paperWidth }), 2);
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: `Uniko Delivery v${app.getVersion()}`,
    icon: path.join(__dirname, 'app-icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#F7B500', symbolColor: '#111111', height: 32 },
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  // Barra amarela no topo com nome e versão (arrastável como a barra do Windows).
  const injectTopBar = () => {
    const v = app.getVersion();
    win.setTitle(`Uniko Delivery v${v}`);
    win.webContents.insertCSS(`
      html { padding-top: 0 !important; overflow: hidden !important; height: 100vh !important; }
      body { margin-top: 32px !important; height: calc(100vh - 32px) !important; overflow: auto !important; }
      .h-screen { height: calc(100vh - 32px) !important; }
      .min-h-screen { min-height: calc(100vh - 32px) !important; }
      #uniko-topbar { position: fixed; top: 0; left: 0; right: 0; height: 32px; z-index: 2147483647;
        background: #F7B500; color: #111; display: flex; align-items: center; padding-left: 12px;
        font: 600 13px system-ui, sans-serif; -webkit-app-region: drag; user-select: none; }
    `).catch(() => {});
    win.webContents.executeJavaScript(`(() => {
      if (document.getElementById('uniko-topbar')) return;
      const d = document.createElement('div'); d.id = 'uniko-topbar';
      d.textContent = 'Uniko Delivery  •  v${v}';
      document.documentElement.appendChild(d);
    })()`).catch(() => {});
  };
  win.webContents.on('did-finish-load', injectTopBar);
  win.on('page-title-updated', (e) => e.preventDefault());

  Menu.setApplicationMenu(null);
  // Carrega direto o site em produção — assim o app sempre mostra a versão mais recente
  // sem precisar reinstalar o .exe a cada atualização.
  const REMOTE_URL = 'https://www.uniko.delivery/#/auth?tab=login';
  const BLANK_URL = 'https://www.uniko.delivery/robots.txt';
  // Sempre abre na tela de login: antes de carregar o sistema, abre uma página
  // vazia do mesmo site e apaga só o login salvo (mantém configurações da impressora).
  const clearSavedLogin = `(() => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('sb-') && k.includes('auth-token'))
        .forEach((k) => localStorage.removeItem(k));
      localStorage.removeItem('auth_redirect');
    } catch (_) {}
    return true;
  })()`;
  const openLogin = () => win.loadURL(REMOTE_URL).catch((err) => {
    log.error('Falha ao carregar URL remota, caindo para build local:', err);
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), { hash: '/auth?tab=login' });
  });
  // Preserva o cache HTTP das fotos; o HTML remoto é revalidado pelo servidor.
  win.loadURL(BLANK_URL)
    .then(() => win.webContents.executeJavaScript(clearSavedLogin, true))
    .catch((err) => log.error('Falha ao limpar login salvo:', err))
    .finally(openLogin);
  mainWindow = win;
  win.on('closed', () => { mainWindow = null; });

  // F5 / Ctrl+R: revalida o site sem apagar as fotos guardadas.
  let manualReload = false;
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = String(input.key || '').toLowerCase();
    if (key === 'f5' || ((input.control || input.meta) && key === 'r')) {
      event.preventDefault();
      manualReload = true;
      win.webContents.reload();
    }
  });

  // Mostra um aviso visível confirmando que o sistema foi atualizado.
  win.webContents.on('did-finish-load', () => {
    if (!manualReload) return;
    manualReload = false;
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const js = `(() => {
      const d = document.createElement('div');
      d.textContent = '✔ Sistema atualizado com a versão mais recente (' + ${JSON.stringify(hora)} + ')';
      d.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#16a34a;color:#fff;padding:12px 22px;border-radius:12px;font:600 15px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);transition:opacity .5s';
      document.body.appendChild(d);
      setTimeout(() => { d.style.opacity = '0'; }, 4000);
      setTimeout(() => d.remove(), 4600);
    })()`;
    setTimeout(() => win.webContents.executeJavaScript(js, true).catch(() => {}), 600);
  });
}

// O Windows guarda uma cópia do ícone de cada programa. Como o programa é
// sempre instalado no mesmo endereço, o ícone antigo pode continuar aparecendo
// na área de trabalho mesmo depois de uma atualização. Este comando pede ao
// Windows que releia os ícones; se ele não existir, nada acontece.
function refreshWindowsIconCache() {
  if (process.platform !== 'win32') return;
  try {
    require('node:child_process').execFile('ie4uinit.exe', ['-show'], () => {});
  } catch (_) {}
}

app.whenReady().then(() => {
  createWindow();
  refreshWindowsIconCache();
  // Aquece a janela oculta de impressão para a primeira comanda sair na hora.
  warmPrintWindow();

  // Checa por atualizações ao abrir (apenas em produção empacotada) e a cada 30 min
  if (app.isPackaged && autoUpdater) {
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
  if (!autoUpdater) return { success: false, error: 'Atualização automática indisponível nesta versão' };
  try {
    const r = await autoUpdater.checkForUpdates();
    return { success: true, version: r?.updateInfo?.version };
  } catch (e) {
    return { success: false, error: e?.message || String(e) };
  }
});
ipcMain.handle('install-update-now', async () => {
  if (!autoUpdater) return { success: false, error: 'Atualização automática indisponível nesta versão' };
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
