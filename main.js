// PaineTitan/main.js (VERSÃO CORRIGIDA - Sem duplicação de handlers)
const { app, BrowserWindow, ipcMain, Menu, Notification } = require('electron');
const path = require('path');
const fsp = require('fs/promises');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');
const { machineIdSync } = require('node-machine-id');
const fetch = require('node-fetch');

const puppeteerHandler = require('./puppeteer_handler');
const proxyHandler = require('./proxyHandler');

app.disableHardwareAcceleration();

let SETTINGS_FILE;
let BUILD_TEMPLATES_FILE;
let RECRUIT_TEMPLATES_FILE;
let backgroundTaskTimer;
let serverLastRunTimestamps = {};

let currentSettings = {
    globalConcurrencyLevel: 3,
    serverSettings: {},
    _defaultServerSettings: { enabled: true, monitorIntervalMinutes: 5 }
};
let isBackgroundTaskRunning = false;
let periodicSyncInterval = null;

autoUpdater.logger = log;
log.transports.file.level = "info";
log.transports.file.maxSize = 5 * 1024 * 1024;
log.transports.file.resolvePath = () => path.join(app.getPath('userData'), 'logs', 'main.log');

// --- Eventos do AutoUpdater ---
autoUpdater.on('checking-for-update', () => { log.info('Verificando por atualizações...'); });
autoUpdater.on('update-available', (info) => { log.info('Atualização disponível.', info); mainWindow?.webContents.send('update_message', 'Atualização encontrada, baixando...'); });
autoUpdater.on('update-not-available', (info) => { log.info('Nenhuma atualização disponível.', info); });
autoUpdater.on('error', (err) => { log.error('Erro no auto-update: ' + err.message); mainWindow?.webContents.send('update_message', `Erro na atualização: ${err.message}`); });
autoUpdater.on('download-progress', (progressObj) => {
    let log_message = `Baixando atualização: ${progressObj.percent.toFixed(2)}% (${(progressObj.bytesPerSecond / 1024).toFixed(2)} KB/s)`;
    log.info(log_message);
    mainWindow?.webContents.send('update_download_progress', progressObj.percent);
});
autoUpdater.on('update-downloaded', (info) => {
    log.info('Atualização baixada. Reiniciando para instalar...', info);
    mainWindow?.webContents.send('update_message', 'Atualização pronta! Reiniciando...');
    try {
        if (puppeteerHandler?.saveAccountsSync) {
            puppeteerHandler.saveAccountsSync();
            log.info('Contas salvas antes da atualização.');
        }
    } catch (saveErr) { log.error('Erro ao salvar contas antes de atualizar:', saveErr); }
    autoUpdater.quitAndInstall();
});

let mainWindow;

function showNotification(title, body) { new Notification({ title, body }).show(); }

async function ensureUserDataDir(userDataPath) {
    try {
        await fsp.mkdir(path.join(userDataPath, 'data'), { recursive: true });
        await fsp.mkdir(path.join(userDataPath, 'logs'), { recursive: true });
        BUILD_TEMPLATES_FILE = path.join(userDataPath, 'data', 'build_templates.json');
        RECRUIT_TEMPLATES_FILE = path.join(userDataPath, 'data', 'recruit_templates.json');
    } catch (error) { log.error("Erro ao criar user data dirs:", error); }
}

// =================================================================
// FUNÇÃO DE SINCRONIZAÇÃO
// =================================================================
async function performDataSync(userId) {
    if (!userId || !puppeteerHandler?.getAccounts || !loadBuildTemplates || !loadRecruitTemplates) {
        log.error('[Sync] Componentes não carregados ou UserId ausente.');
        return { success: false, message: 'Componentes não carregados.' };
    }

    try {
        log.info(`[Sync] Preparando sincronização para ${userId}...`);

        const accounts = puppeteerHandler.getAccounts();
        const buildTemplates = await loadBuildTemplates();
        const recruitTemplates = await loadRecruitTemplates();

        let deviceId = null;
        try {
            deviceId = machineIdSync(true);
        } catch (e) {
            log.warn('[Sync] Erro ao obter machineId:', e.message);
        }

        const syncPayload = {
            userId: userId,
            deviceId: deviceId,
            timestamp: Date.now(),
            globalSettings: currentSettings,
            serverSettings: currentSettings.serverSettings || {},
            accounts: accounts,
            buildTemplates: buildTemplates,
            recruitTemplates: recruitTemplates
        };

        log.info(`[Sync] Payload montado: ${Object.keys(accounts).length} contas, ${Object.keys(buildTemplates).length} build templates, ${Object.keys(recruitTemplates).length} recruit templates.`);

        const SYNC_API_URL = "http://127.0.0.1:8001/api/sync-data";

        const response = await fetch(SYNC_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(syncPayload),
        });

        const data = await response.json();

        if (response.ok && data.success) {
            log.info(`[Sync] ✓ Sincronização concluída! ${data.contasAtualizadas} contas atualizadas.`);

            if (mainWindow) {
                mainWindow.webContents.send('sync-completed', {
                    success: true,
                    message: data.message,
                    contasAtualizadas: data.contasAtualizadas
                });
            }

            return { success: true, message: data.message };
        } else {
            log.error(`[Sync] ✗ Falha: ${data.message}`);

            if (mainWindow) {
                mainWindow.webContents.send('sync-completed', {
                    success: false,
                    message: data.message || 'Erro desconhecido na sincronização.'
                });
            }

            return { success: false, message: data.message };
        }

    } catch (error) {
        log.error('[Sync] Erro crítico:', error.message);

        if (mainWindow) {
            mainWindow.webContents.send('sync-completed', {
                success: false,
                message: `Erro de rede: ${error.message}`
            });
        }

        return { success: false, message: `Erro: ${error.message}` };
    }
}

// =================================================================
// SINCRONIZAÇÃO PERIÓDICA
// =================================================================
function startPeriodicSync(userId) {
    if (periodicSyncInterval) {
        clearInterval(periodicSyncInterval);
    }

    log.info('[Periodic Sync] Iniciando sincronização automática a cada 5 minutos.');
    
    // Sincroniza imediatamente
    performDataSync(userId);
    
    // Depois sincroniza a cada 5 minutos
    periodicSyncInterval = setInterval(() => {
        log.info('[Periodic Sync] Executando sincronização periódica...');
        performDataSync(userId);
    }, 5 * 60 * 1000);
}

function stopPeriodicSync() {
    if (periodicSyncInterval) {
        clearInterval(periodicSyncInterval);
        periodicSyncInterval = null;
        log.info('[Periodic Sync] Sincronização periódica parada.');
    }
}

// =================================================================
// BACKGROUND TASK CYCLE
// =================================================================
async function runBackgroundTaskCycle() {
    clearTimeout(backgroundTaskTimer);
    if (isBackgroundTaskRunning) {
        log.warn('[Task Cycle]: Ticker anterior ainda rodando. Aguardando...');
        const TICKER_INTERVAL_MS = 60 * 1000;
        backgroundTaskTimer = setTimeout(runBackgroundTaskCycle, TICKER_INTERVAL_MS);
        return;
    }

    log.info('[Task Cycle]: Iniciando verificação (Ticker)...');
    isBackgroundTaskRunning = true;

    try {
        const allAccounts = puppeteerHandler.getAccounts ? puppeteerHandler.getAccounts() : {};
        const allAccountsList = Object.values(allAccounts);

        if (allAccountsList.length === 0) {
            log.info('[Task Cycle] Nenhuma conta registrada. Pulando ciclo.');
        } else {
            const allServers = [...new Set(allAccountsList.map(a => a.servidor))];
            const accountsToValidate = [];
            const now = Date.now();

            const serverSettingsMap = currentSettings.serverSettings || {};
            const defaults = currentSettings._defaultServerSettings || { enabled: true, monitorIntervalMinutes: 5 };

            for (const serverName of allServers) {
                if (!serverName) continue;

                const settings = serverSettingsMap[serverName] || defaults;
                if (!settings.enabled) {
                    log.debug(`[Task Cycle] Servidor ${serverName} desabilitado. Pulando.`);
                    continue;
                }

                const lastRun = serverLastRunTimestamps[serverName] || 0;
                const intervalMs = (settings.monitorIntervalMinutes || 5) * 60 * 1000;

                if (now - lastRun >= intervalMs) {
                    log.info(`[Task Cycle] Servidor ${serverName} está "due" para atualização (Intervalo: ${settings.monitorIntervalMinutes}m).`);
                    accountsToValidate.push(...allAccountsList.filter(a => a.servidor === serverName));
                    serverLastRunTimestamps[serverName] = now;
                } else {
                    log.debug(`[Task Cycle] Servidor ${serverName} ainda não precisa rodar.`);
                }
            }

            if (accountsToValidate.length > 0) {
                if (puppeteerHandler?.validateAllAccountsHeadless) {
                    const serverCount = new Set(accountsToValidate.map(a => a.servidor)).size;
                    log.info(`[Task Cycle] Validando ${accountsToValidate.length} contas de ${serverCount} servidor(es). Concorrência Global: ${currentSettings.globalConcurrencyLevel}`);

                    await puppeteerHandler.validateAllAccountsHeadless(
                        mainWindow,
                        currentSettings.globalConcurrencyLevel,
                        currentSettings,
                        accountsToValidate
                    );
                } else {
                    log.error('[Task Cycle]: puppeteerHandler.validateAllAccountsHeadless não disponível.');
                }
            } else {
                log.info('[Task Cycle]: Nenhum servidor "due" para atualização.');
            }
        }

    } catch (e) {
        log.error(`[Task Cycle]: Erro fatal no ticker: ${e.message}`);
    } finally {
        isBackgroundTaskRunning = false;
        const TICKER_INTERVAL_MS = 60 * 1000;
        log.info(`[Task Cycle]: Verificação (Ticker) finalizada. Próximo check em ${TICKER_INTERVAL_MS / 1000}s`);
        backgroundTaskTimer = setTimeout(runBackgroundTaskCycle, TICKER_INTERVAL_MS);
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200, height: 800, minWidth: 900, minHeight: 700,
        show: false, frame: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false, contextIsolation: true, enableRemoteModule: false,
        }
    });
    Menu.setApplicationMenu(null);
    mainWindow.loadFile(path.join(__dirname, 'public', 'index.html'));
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        if (app.isPackaged) { 
            log.info('App Produção, verificando atualizações...'); 
            autoUpdater.checkForUpdatesAndNotify(); 
        } else { 
            log.info('App Dev, pulando verificação.'); 
        }
    });
    mainWindow.on('closed', () => { mainWindow = null; });
    ipcMain.on('show-notification', (event, title, body) => { showNotification(title, body); });
}

async function loadSettings() {
    const defaults = {
        globalConcurrencyLevel: 3,
        serverSettings: {},
        _defaultServerSettings: { enabled: true, monitorIntervalMinutes: 5 }
    };
    try {
        if (!SETTINGS_FILE) throw new Error("SETTINGS_FILE path not defined");
        await fsp.access(SETTINGS_FILE);
        const data = await fsp.readFile(SETTINGS_FILE, 'utf8');
        let loaded = JSON.parse(data);

        if (loaded.concurrencyLevel && !loaded.globalConcurrencyLevel) {
            log.warn(`[LoadSettings] Migrando config 'concurrencyLevel' (${loaded.concurrencyLevel}) para 'globalConcurrencyLevel'.`);
            loaded.globalConcurrencyLevel = loaded.concurrencyLevel;
        }

        return {
            ...defaults,
            ...loaded,
            serverSettings: { ...defaults.serverSettings, ...(loaded.serverSettings || {}) },
            _defaultServerSettings: { ...defaults._defaultServerSettings, ...(loaded._defaultServerSettings || {}) }
        };
    }
    catch (error) {
        log.warn(`Erro carregar settings (usando defaults): ${error.message}`);
        return defaults;
    }
}

async function saveSettings(settings) {
    try {
        if (!settings || typeof settings.globalConcurrencyLevel !== 'number' || isNaN(settings.globalConcurrencyLevel) || typeof settings.serverSettings !== 'object') {
            return { success: false, message: 'Dados de configuração inválidos.' };
        }
        if (!SETTINGS_FILE) throw new Error("SETTINGS_FILE path not defined");

        await fsp.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf8');
        currentSettings = settings;

        log.info('[saveSettings] Configs salvas. O ticker irá usar as novas configs no próximo ciclo.');

        return { success: true, message: 'Configurações salvas!' };
    } catch (error) { 
        log.error('Erro salvar settings:', error); 
        return { success: false, message: `Erro: ${error.message}` }; 
    }
}

// Funções de Template
async function saveBuildTemplateFromText({ name, text }) { try { const lines = text.split('\n'), sequence = []; const regex = /Sequência_Construção\.push\("([^"]+)"\)/; for (const line of lines) { const match = line.match(regex); if (match?.[1]) sequence.push(match[1]); } if (sequence.length === 0) return { success: false, message: 'Nenhuma instrução válida.' }; return await saveBuildTemplate(name, sequence); } catch (error) { log.error('Erro processar texto build:', error); return { success: false, message: 'Erro ao processar texto.' }; } }
async function loadBuildTemplates() { const d = { 'Padrão': [] }; try { if (!BUILD_TEMPLATES_FILE) throw new Error("BUILD_TEMPLATES_FILE path not defined"); await fsp.access(BUILD_TEMPLATES_FILE); const data = await fsp.readFile(BUILD_TEMPLATES_FILE, 'utf8'); return { ...d, ...JSON.parse(data) }; } catch (e) { if (e.code === 'ENOENT' && BUILD_TEMPLATES_FILE) { await fsp.writeFile(BUILD_TEMPLATES_FILE, JSON.stringify(d, null, 2), 'utf8'); return d; } log.error('Erro carregar build templates:', e); return d; } }
async function saveBuildTemplate(name, sequence) { try { if (!BUILD_TEMPLATES_FILE) throw new Error("BUILD_TEMPLATES_FILE path not defined"); const t = await loadBuildTemplates(); t[name] = sequence; await fsp.writeFile(BUILD_TEMPLATES_FILE, JSON.stringify(t, null, 2), 'utf8'); return { success: true, message: `Modelo "${name}" salvo!` }; } catch (e) { log.error('Erro salvar build template:', e); return { success: false, error: 'Erro ao salvar.' }; } }
async function deleteBuildTemplate(name) { if (name === 'Padrão') return { success: false, message: '"Padrão" não pode ser excluído.' }; try { if (!BUILD_TEMPLATES_FILE) throw new Error("BUILD_TEMPLATES_FILE path not defined"); const t = await loadBuildTemplates(); if (t[name]) { delete t[name]; await fsp.writeFile(BUILD_TEMPLATES_FILE, JSON.stringify(t, null, 2), 'utf8'); return { success: true, message: `Modelo "${name}" excluído.` }; } return { success: false, message: 'Modelo não encontrado.' }; } catch (e) { log.error('Erro excluir build template:', e); return { success: false, message: 'Erro ao excluir.' }; } }
async function loadRecruitTemplates() { try { if (!RECRUIT_TEMPLATES_FILE) throw new Error("RECRUIT_TEMPLATES_FILE path not defined"); await fsp.access(RECRUIT_TEMPLATES_FILE); const data = await fsp.readFile(RECRUIT_TEMPLATES_FILE, 'utf8'); return JSON.parse(data) || {}; } catch (e) { if (e.code === 'ENOENT' && RECRUIT_TEMPLATES_FILE) { await fsp.writeFile(RECRUIT_TEMPLATES_FILE, JSON.stringify({}, null, 2), 'utf8'); return {}; } log.error('Erro carregar recruit templates:', e); return {}; } }
async function saveRecruitTemplate(name, settings) { try { if (!RECRUIT_TEMPLATES_FILE) throw new Error("RECRUIT_TEMPLATES_FILE path not defined"); const t = await loadRecruitTemplates(); t[name] = settings; await fsp.writeFile(RECRUIT_TEMPLATES_FILE, JSON.stringify(t, null, 2), 'utf8'); return { success: true }; } catch (e) { log.error('Erro salvar recruit template:', e); return { success: false, error: 'Erro ao salvar.' }; } }
async function deleteRecruitTemplate(name) { try { if (!RECRUIT_TEMPLATES_FILE) throw new Error("RECRUIT_TEMPLATES_FILE path not defined"); const t = await loadRecruitTemplates(); if (t[name]) { delete t[name]; await fsp.writeFile(RECRUIT_TEMPLATES_FILE, JSON.stringify(t, null, 2), 'utf8'); return { success: true, message: `Modelo "${name}" excluído.` }; } return { success: false, message: 'Modelo não encontrado.' }; } catch (e) { log.error('Erro excluir recruit template:', e); return { success: false, message: 'Erro ao excluir.' }; } }

// =================================================================
// APP READY
// =================================================================
app.on('ready', async () => {
    const userDataPath = app.getPath('userData');
    log.info(`================= [ MAIN Ready ] =================`);
    log.info(`User Data Path: ${userDataPath}`);
    log.info(`==================================================`);

    SETTINGS_FILE = path.join(userDataPath, 'data', 'settings.json');
    await ensureUserDataDir(userDataPath);

    proxyHandler.setUserDataPath(userDataPath);
    if (puppeteerHandler?.setUserDataPath) {
        puppeteerHandler.setUserDataPath(userDataPath);
    }

    await proxyHandler.initialize();
    if (puppeteerHandler?.initializeDirectories) {
        await puppeteerHandler.initializeDirectories();
    }

    currentSettings = await loadSettings();

    if (puppeteerHandler?.loadAccounts) {
        await puppeteerHandler.loadAccounts();
        log.info('[MAIN Ready] Contas carregadas.');
    }

    createWindow();

    mainWindow.webContents.on('did-finish-load', () => {
        log.info('[MAIN] Janela carregada (did-finish-load).');

        if (puppeteerHandler?.loadAccounts) {
            mainWindow.webContents.send('accounts-loaded');
            log.info('[MAIN] Sinal accounts-loaded enviado.');
        }

        // =================================================================
        // HANDLER DE LOGIN (REGISTRADO UMA ÚNICA VEZ)
        // =================================================================
        ipcMain.handle('login-request', async (event, { usuario, senha, deviceId }) => {
            log.info(`[Login API] Tentativa: ${usuario}`);

            const LOGIN_API_URL = "http://127.0.0.1:8001/login";

            try {
                const response = await fetch(LOGIN_API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user: usuario,
                        pass: senha,
                        deviceId: deviceId
                    }),
                });

                const data = await response.json();

                if (response.ok && data.sucesso === true) {
                    const loggedInUser = {
                        usuario: data.dados.NOME_USUARIO,
                        deviceId: deviceId,
                        expiry: new Date(data.dados.EXP)
                    };

                    log.info(`[Login API] ✓ Sucesso! Usuário: ${loggedInUser.usuario}`);

                    mainWindow.webContents.send('expiry-warning', { user: loggedInUser });

                    // Sincronização automática após login
                    log.info('[Login API] Iniciando sincronização automática...');

                    setTimeout(async () => {
                        const syncResult = await performDataSync(loggedInUser.usuario);

                        if (syncResult.success) {
                            log.info('[Login API] ✓ Sincronização inicial bem-sucedida.');
                            startPeriodicSync(loggedInUser.usuario);
                        } else {
                            log.warn('[Login API] ⚠ Sincronização inicial falhou:', syncResult.message);
                        }
                    }, 2000);

                    return {
                        success: true,
                        message: data.mensagem || 'Login realizado com sucesso.',
                        user: loggedInUser
                    };
                }

                const errorMessage = data.mensagem || `Erro de validação (${response.status}).`;
                log.warn(`[Login API] ✗ Falha: ${errorMessage}`);
                return { success: false, message: errorMessage };

            } catch (error) {
                log.error('[Login API] Erro de rede:', error.message);
                return {
                    success: false,
                    message: `Erro de rede: ${error.message}`
                };
            }
        });
    });
});

app.on('before-quit', () => {
    log.info('App fechando...');
    stopPeriodicSync();
    if (puppeteerHandler?.saveAccountsSync) {
        puppeteerHandler.saveAccountsSync();
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        clearTimeout(backgroundTaskTimer);
        if (puppeteerHandler?.closeBrowser) puppeteerHandler.closeBrowser();
        app.quit();
    }
});

app.on('activate', () => { 
    if (mainWindow === null) { 
        createWindow(); 
    } 
});

// =================================================================
// HANDLERS IPC (REGISTRADOS UMA ÚNICA VEZ)
// =================================================================
ipcMain.on('toggle-dev-tools', () => { mainWindow?.webContents.toggleDevTools(); });

ipcMain.handle('manual-sync', async (event, userId) => {
    log.info(`[IPC Manual Sync] Solicitação de sincronização manual para ${userId}`);
    return await performDataSync(userId);
});

// Handler unificado para iniciar background check
ipcMain.handle('start-background-check-after-login', () => {
    log.info('[IPC]: Login OK. Iniciando ciclo background.');
    clearTimeout(backgroundTaskTimer);
    runBackgroundTaskCycle();
});

ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('get-machine-id', () => { 
    try { 
        return { success: true, id: machineIdSync(true) }; 
    } catch (e) { 
        log.error('Erro machineId:', e); 
        return { success: false, error: e.message }; 
    } 
});

ipcMain.on('minimize-window', () => mainWindow?.minimize());
ipcMain.on('maximize-window', () => { 
    mainWindow?.isMaximized() ? mainWindow.unmaximize() : mainWindow?.maximize(); 
});
ipcMain.on('close-window', () => mainWindow?.close());

ipcMain.handle('add-account', async (event, data) => { 
    if (!puppeteerHandler?.addAccount) return { success: false, error: 'Handler não carregado.' }; 
    if (!data.usuario || !data.servidor) return { success: false, error: 'Dados incompletos.' }; 
    const id = `${data.usuario}-${data.servidor}`; 
    const freeProxy = proxyHandler.getFreeProxy(); 
    if (!freeProxy) return { success: false, error: 'Nenhum proxy livre.' }; 
    const result = await puppeteerHandler.addAccount(id, data.servidor, data.usuario, data.senha, freeProxy); 
    if (result.success) await proxyHandler.linkProxyToAccount(freeProxy.id, id); 
    return result; 
});

ipcMain.handle('add-account-without-proxy', async (event, d) => { 
    if (!puppeteerHandler?.addAccountWithoutProxy) return { success: false, error: 'Handler não carregado.' }; 
    if (!d.usuario || !d.servidor) return { success: false, error: 'Dados incompletos.' }; 
    const id = `${d.usuario}-${d.servidor}`; 
    return puppeteerHandler.addAccountWithoutProxy(id, d.servidor, d.usuario, d.senha); 
});

ipcMain.handle('add-multiple-accounts', async (event, d) => 
    puppeteerHandler?.addMultipleAccounts ? puppeteerHandler.addMultipleAccounts(d) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('remove-multiple-accounts', async (event, ids) => 
    puppeteerHandler?.removeMultipleAccounts ? puppeteerHandler.removeMultipleAccounts(ids) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('bulk-edit-automation', async (event, { accountIds, settings }) => { 
    if (!puppeteerHandler?.bulkUpdateAutomation) return { success: false, error: 'Handler não carregado.' }; 
    const bT = await loadBuildTemplates(); 
    const rT = await loadRecruitTemplates(); 
    return puppeteerHandler.bulkUpdateAutomation(accountIds, settings, bT, rT); 
});

ipcMain.handle('get-accounts', () => 
    puppeteerHandler?.getAccounts ? puppeteerHandler.getAccounts() : []
);

ipcMain.handle('delete-account', async (event, d) => 
    puppeteerHandler?.removeAccount ? puppeteerHandler.removeAccount(d.id) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('edit-account', async (event, d) => 
    puppeteerHandler?.updateAccount ? puppeteerHandler.updateAccount(d.id, d.usuario, d.senha, d.servidor, d.automation) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('start-session', async (event, d) => 
    puppeteerHandler?.startSession ? puppeteerHandler.startSession(d.contaId) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('stop-session', async (event, d) => 
    puppeteerHandler?.stopSession ? puppeteerHandler.stopSession(d.contaId) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('collect-data', async (event, d) => 
    puppeteerHandler?.handleColetarDados ? puppeteerHandler.handleColetarDados(d.contaId, mainWindow, 'manual_collect', null, currentSettings) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('open-link', async (event, d) => 
    puppeteerHandler?.handleAbrirLink ? puppeteerHandler.handleAbrirLink(d.contaId, d.param) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('saveProxies', async (event, proxies) => proxyHandler.saveProxies(proxies));
ipcMain.handle('listProxies', () => proxyHandler.getProxies());
ipcMain.handle('get-settings', loadSettings);
ipcMain.handle('save-settings', async (event, settings) => saveSettings(settings));
ipcMain.handle('save-build-sequence', async (event, d) => 
    puppeteerHandler?.saveBuildSequence ? puppeteerHandler.saveBuildSequence(d.contaId, d.sequence) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('save-recruit-settings', async (event, d) => 
    puppeteerHandler?.saveRecruitSettings ? puppeteerHandler.saveRecruitSettings(d.contaId, d.settings) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('get-build-templates', loadBuildTemplates);
ipcMain.handle('save-build-template', async (event, d) => saveBuildTemplate(d.name, d.sequence));
ipcMain.handle('delete-build-template', async (event, name) => deleteBuildTemplate(name));
ipcMain.handle('save-build-template-from-text', async (event, d) => saveBuildTemplateFromText(d));

ipcMain.handle('get-recruit-templates', loadRecruitTemplates);
ipcMain.handle('save-recruit-template', async (event, d) => saveRecruitTemplate(d.name, d.settings));
ipcMain.handle('delete-recruit-template', async (event, name) => deleteRecruitTemplate(name));

ipcMain.handle('save-coleta-settings', async (event, d) => 
    puppeteerHandler?.saveColetaSettings ? puppeteerHandler.saveColetaSettings(d.accountId, d.settings) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('delete-proxy', async (event, proxyId) => proxyHandler.deleteProxy(proxyId));
ipcMain.handle('edit-proxy', async (event, proxyData) => proxyHandler.editProxy(proxyData));

ipcMain.handle('assign-proxy-to-account', async (event, d) => 
    puppeteerHandler?.assignProxyToAccount ? puppeteerHandler.assignProxyToAccount(d.accountId, d.proxyId) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('remove-proxy-from-account', async (event, accountId) => 
    puppeteerHandler?.removeProxyFromAccount ? puppeteerHandler.removeProxyFromAccount(accountId) : { success: false, error: 'Handler não carregado.' }
);

ipcMain.handle('delete-proxy-and-account', async (event, proxyId) => { 
    if (!puppeteerHandler?.unlinkAccountsByProxyId) return { success: false, error: 'Handler não carregado.' }; 
    log.info(`[IPC]: Excluir proxy ${proxyId} e desvincular.`); 
    const unlinkRes = await puppeteerHandler.unlinkAccountsByProxyId(proxyId); 
    if (!unlinkRes.success) log.error(`[IPC]: Falha desvincular ${proxyId}.`, unlinkRes.message); 
    else log.info(`[IPC]: ${unlinkRes.count} desvinculadas ${proxyId}.`); 
    const proxyRes = await proxyHandler.deleteProxy(proxyId); 
    if (proxyRes.success) proxyRes.message = `Proxy excluído. ${unlinkRes.count} conta(s) desvinculada(s).`; 
    else proxyRes.message = `Erro excluir proxy: ${proxyRes.message}`; 
    return proxyRes; 
});

ipcMain.handle('delete-all-proxies', async () => { 
    if (!puppeteerHandler?.unlinkAllProxiesFromAccounts) return { success: false, error: 'Handler não carregado.' }; 
    try { 
        await puppeteerHandler.unlinkAllProxiesFromAccounts(); 
        return await proxyHandler.deleteAllProxies(); 
    } catch (e) { 
        log.error('Erro excluir todos proxies:', e); 
        return { success: false, message: 'Erro inesperado.' }; 
    } 
});

ipcMain.handle('start-auto-market', async (event, d) => 
    puppeteerHandler?.handleStartAutoMarket ? puppeteerHandler.handleStartAutoMarket(d.accountId, d.config) : { success: false, error: 'Handler não carregado.' }
);