// PaineTitan/puppeteer_handler.js (VERSÃO FINAL - BLINDADA CONTRA QUEDA DE LUZ)
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs-extra');
const path = require('path');
const os = require('os'); // Necessário para detectar o sistema operacional
const proxyHandler = require('./proxyHandler');
const log = require('electron-log');
const { ipcMain } = require('electron');

puppeteer.use(StealthPlugin());

let ACCOUNTS_FILE, BACKUP_FILE, COOKIES_DIR; // ADICIONADO BACKUP_FILE
let TEMP_PROFILES_DIR; 
let accounts = {};
let activeSessions = {};

// Mapa de Scripts e Ordem
const SCRIPT_URL_MAP = {
    'ContinuosRecruting.user': { screen: 'train' },
    'coletarRecompensa': { screen: 'overview' },
    'coletaAutomatica': { screen: 'place', mode: 'scavenge' },
    'liberarColeta': { screen: 'place', mode: 'scavenge' },
    'upadorAutomatico': { screen: 'main' },
    'coletarRecompensaDiaria': { screen: 'info_player', mode: 'daily_bonus' },
    'vendaAutomatica': { screen: 'market', mode: 'exchange' },
    'RecrutarPaladino': { screen: 'statue' }
};
const SCRIPT_EXECUTION_ORDER = [
    'coletarRecompensa', 'coletarRecompensaDiaria', 'upadorAutomatico',
    'ContinuosRecruting.user', 'RecrutarPaladino', 'liberarColeta',
    'coletaAutomatica', 'vendaAutomatica'
];

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// =================================================================
// [FUNÇÃO] Encontrar o caminho do Google Chrome no Sistema
// =================================================================
function findChromePath() {
    const platform = os.platform();
    
    if (platform === 'win32') {
        // Caminhos comuns no Windows (64bit e 32bit)
        const suffixes = [
            '\\Google\\Chrome\\Application\\chrome.exe',
            '\\Google\\Chrome Beta\\Application\\chrome.exe',
            '\\Google\\Chrome Canary\\Application\\chrome.exe'
        ];
        
        const prefixes = [
            process.env.LOCALAPPDATA,
            process.env.PROGRAMFILES,
            process.env['PROGRAMFILES(X86)']
        ];

        for (const prefix of prefixes) {
            if (!prefix) continue;
            for (const suffix of suffixes) {
                const tryPath = path.join(prefix, suffix);
                if (fs.existsSync(tryPath)) {
                    log.info(`[Chrome Path] Encontrado: ${tryPath}`);
                    return tryPath;
                }
            }
        }
    } 
    else if (platform === 'darwin') { // macOS
        const tryPath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
        if (fs.existsSync(tryPath)) return tryPath;
    } 
    else if (platform === 'linux') { // Linux
        const tryPath = '/usr/bin/google-chrome';
        if (fs.existsSync(tryPath)) return tryPath;
    }

    log.warn('[Chrome Path] Google Chrome não encontrado nos locais padrão. Tentando usar o bundled (se existir).');
    return null; // Retorna null para o Puppeteer tentar usar o padrão se falhar
}

// wrapScriptForInjection
const wrapScriptForInjection = (scriptContent, scriptFileName) => {
    return `
    (async () => {
        try {
            const result = await (async () => {
                ${scriptContent}
            })();
            return result; // Retorna o resultado do script
        } catch (e) {
            console.error(\`[${scriptFileName}] Erro browser:\`, e.message);
            return { success: false, message: e.message }; // Retorna erro padronizado
        }
    })();
    `;
};


// Funções coletarStatusConstrucao e coletarStatusRecrutamento
async function coletarStatusConstrucao(page, accountName) {
    try {
        const acc = accounts[accountName]; if (!acc) return false;
        if (!page.url().includes('screen=main')) { log.debug(`[${accountName} FilaC]: Nav main...`); await page.goto(`https://${acc.servidor}.tribalwars.com.br/game.php?screen=main`, { waitUntil: 'networkidle2', timeout: 30000 }); }
        const status = await page.evaluate(() => (document.getElementById('buildqueue')?.children.length || 0) > 1);
        log.debug(`[${accountName} FilaC]: Ativa? ${status}`); return status;
    } catch (error) { log.error(`[${accountName} FilaC ERRO]: ${error.message}`); return false; }
}
async function coletarStatusRecrutamento(page, accountName) {
    try {
        const acc = accounts[accountName]; if (!acc) return false;
        if (!page.url().includes('screen=train')) { log.debug(`[${accountName} FilaR]: Nav train...`); await page.goto(`https://${acc.servidor}.tribalwars.com.br/game.php?screen=train`, { waitUntil: 'networkidle2', timeout: 30000 }); }
        const status = await page.evaluate(() => !!(document.querySelector('#trainqueue_wrap_barracks tr.lit, #trainqueue_barracks tr.sortable_row, #trainqueue_stable tr.lit, #trainqueue_stable tr.sortable_row, #trainqueue_garage tr.lit, #trainqueue_garage tr.sortable_row')));
        log.debug(`[${accountName} FilaR]: Ativa? ${status}`); return status;
    } catch (error) { log.error(`[${accountName} FilaR ERRO]: ${error.message}`); return false; }
}


// runAutomations (Verifica captcha ANTES de cada script)
async function runAutomations(page, account, currentSettings) {
    const accountName = account.id;
    log.info(`[${accountName}] Iniciando execução de automações...`);
    let latestCompletionTime = null, captchaDetectedDuringRun = false;
    if (!account.automation) { log.info(`[${accountName}] Sem config.`); return { latestCompletionTime, captchaDetected: false }; }
    const enabledScripts = Object.keys(account.automation).filter(f => account.automation[f]?.enabled && SCRIPT_URL_MAP[f]).sort((a, b) => SCRIPT_EXECUTION_ORDER.indexOf(a) - SCRIPT_EXECUTION_ORDER.indexOf(b));
    if (enabledScripts.length === 0) { log.info(`[${accountName}] Nenhuma ativa.`); return { latestCompletionTime, captchaDetected: false }; }
    log.info(`[${accountName}] Fila:`, enabledScripts);
    const scriptFolderName = 'Scripts-obfuscated';
    let successCount = 0, errorCount = 0;

    for (const fileName of enabledScripts) {
        try {
            const scriptPath = path.join(__dirname, scriptFolderName, `${fileName}.js`);
            if (!fs.existsSync(scriptPath)) { log.error(`[${accountName}] Script ${fileName} não achado. Pulando.`); errorCount++; continue; }
            let scriptContent = await fs.readFile(scriptPath, 'utf8'), result;
            const scriptConfig = SCRIPT_URL_MAP[fileName];
            let screensToVisitForRecruit = [];

            // Navegação e Preparação
            if (fileName === 'ContinuosRecruting.user') {
                const opts = account.automation[fileName]?.options || {}; const map = { spear:'b', sword:'b', axe:'b', archer:'b', spy:'s', light:'s', marcher:'s', heavy:'s', ram:'g', catapult:'g' }; const screens = new Set();
                for (const u in opts) if (opts[u]?.enabled && opts[u].amount > 0) { const b = map[u]; if(b==='b')screens.add('barracks'); else if(b==='s')screens.add('stable'); else if(b==='g')screens.add('garage'); }
                screensToVisitForRecruit = [...screens];
                if (screensToVisitForRecruit.length === 0) { log.info(`[${accountName}] Recrutamento: Nenhuma unidade. Pulando.`); successCount++; continue; }
                log.info(`[${accountName}] Recrutamento visitará: [${screensToVisitForRecruit.join(', ')}]`);
            } else {
                 const targetUrl = `https://${account.servidor}.tribalwars.com.br/game.php?screen=${scriptConfig.screen}${scriptConfig.mode ? '&mode=' + scriptConfig.mode : ''}`;
                 if (!page.url().includes(targetUrl)) {
                     log.info(`[${accountName}] Nav ${targetUrl} para ${fileName}.`); try { await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 30000 }); } catch (navError) { log.error(`[${accountName}] Falha NAV ${targetUrl} (${fileName}): ${navError.message}`); errorCount++; continue; }
                 } else { log.info(`[${accountName}] Já na tela ${fileName}.`); }
            }

            // Verificação Captcha (exceto antes do loop de recrutamento)
            if (fileName !== 'ContinuosRecruting.user') {
                 log.debug(`[${accountName}] Verificando captcha antes de ${fileName}...`);
                 if (await verificarCaptcha(page, account)) { log.warn(`[${accountName}] CAPTCHA antes de ${fileName}. Parando.`); captchaDetectedDuringRun = true; accounts[accountName].captchaActive = true; break; }
            }

            // Execução
            if (fileName === 'ContinuosRecruting.user') {
                 const opts = account.automation[fileName]?.options || {}; scriptContent = scriptContent.replace('__RECRUIT_OPTIONS__', JSON.stringify(opts));
                 const wrapped = wrapScriptForInjection(scriptContent, fileName); let recruitError = false;
                for (const screen of screensToVisitForRecruit) {
                     const url = `https://${account.servidor}.tribalwars.com.br/game.php?screen=${screen}`;
                     if (!page.url().includes(`screen=${screen}`)) { log.info(`[${accountName}] Nav recrutamento ${screen}...`); try { await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 }); } catch (navError) { log.error(`[${accountName}] Falha NAV ${url}: ${navError.message}`); recruitError = true; break; } } else { log.info(`[${accountName}] Já em ${screen}.`); }
                     log.debug(`[${accountName}] Verificando captcha antes rec ${screen}...`); // Captcha *antes* de cada tela
                     if (await verificarCaptcha(page, account)) { log.warn(`[${accountName}] CAPTCHA antes rec ${screen}. Parando.`); captchaDetectedDuringRun = true; accounts[accountName].captchaActive = true; recruitError = true; break; }

                     log.info(`[${accountName}] Executando recrutamento em ${screen}...`); result = await page.evaluate(wrapped);
                    if (result?.completionTime) latestCompletionTime = Math.max(latestCompletionTime || 0, result.completionTime);
                    if (result?.message) log.info(`[${accountName}] Mensagem (${screen}): ${result.message}`);
                    if (result?.success === false) { log.error(`[${accountName}] Script (${screen}) falhou: ${result.message || 'Erro?'}`); recruitError = true; }
                    if (result?.message?.startsWith('Ordem de recrutamento enviada')) { log.info(`[${accountName}] Aguardando recarregar...`); await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => log.warn(`[${accountName}] Nav pós-rec não detectada.`)); }
                    await delay(1500 + Math.random() * 500);
                } // Fim loop telas
                if (captchaDetectedDuringRun) break; // Sai loop principal
                if (!recruitError) successCount++; else errorCount++; continue;
            }

            // Injeção Config Padrão
            if (fileName === 'RecrutarPaladino') scriptContent = scriptContent.replace('__RECRUIT_OPTIONS__', JSON.stringify(account.automation['ContinuosRecruting.user']?.options || {}));
            if (fileName === 'upadorAutomatico') scriptContent = scriptContent.replace('__BUILD_SEQUENCE__', JSON.stringify(account.automation[fileName]?.options?.buildSequence || []));
            if (fileName === 'coletaAutomatica') scriptContent = scriptContent.replace('__COLETA_CONFIG__', JSON.stringify({ enabled: true, ...account.automation[fileName]?.options }));
            if (fileName === 'vendaAutomatica') { const opts = account.automation[fileName]?.options || {}; scriptContent = scriptContent.replace('__VENDA_CONFIG__', JSON.stringify({ enabled: true, reservas: { wood: opts.reservaRecursos||10000, stone: opts.reservaRecursos||10000, iron: opts.reservaRecursos||10000 }, limiteTaxa: opts.limiteTaxa||200 })); }

            // Execução Padrão
            const wrapped = wrapScriptForInjection(scriptContent, fileName); log.info(`[${accountName}] Executando '${fileName}'...`); result = await page.evaluate(wrapped);
            if (result?.completionTime) latestCompletionTime = Math.max(latestCompletionTime || 0, result.completionTime);
            if (result?.success) { log.info(`[${accountName}] '${fileName}' sucesso: ${result.message || ''}`); successCount++; }
            else { log.error(`[${accountName}] '${fileName}' falha: ${result?.message || 'Erro?'}`); errorCount++; }
            await delay(3000 + Math.random() * 1000);
        } catch (e) { log.error(`[${accountName}] FALHA CRÍTICA ${fileName}: ${e.message}`, e.stack); errorCount++; }
    } // Fim loop scripts
    log.info(`[${accountName}] Automações FIM. Sucesso: ${successCount}, Erro: ${errorCount}. Captcha: ${captchaDetectedDuringRun}`);
    return { latestCompletionTime, captchaDetected: captchaDetectedDuringRun };
}

// handleColetarDados (Coleta final)
async function handleColetarDados(accountName, mainWindow, mode = 'full_automation', existingBrowser = null, currentSettings) {
    const account = accounts[accountName]; if (!account) { log.warn(`[HCD] Conta ${accountName} não achada.`); return { success: false }; }
    const cookies = await loadCookies(accountName); if (!cookies) { log.warn(`[HCD ${accountName}] Cookies não achados.`); accounts[accountName].status = 'Requer Login Manual'; if (mainWindow) mainWindow.webContents.send('account-status-updated', accounts[accountName]); return { success: false, message: 'Cookies não encontrados.' }; }
    
    let page, browser, newAttackDetected = false, overviewData = {}, statusFilas = { construcao: false, recrutamento: false };
    let profilePathToDelete = null;

    try {
        log.info(`[HCD ${accountName}] Iniciando (Modo: ${mode}).`); accounts[accountName].status = 'Verificando...'; if (mainWindow) mainWindow.webContents.send('account-status-updated', accounts[accountName]);
        
        if (existingBrowser) { 
            log.debug(`[HCD ${accountName}] Usando browser (manual).`); 
            page = await existingBrowser.newPage(); 
        }
        else { 
            log.debug(`[HCD ${accountName}] Criando browser headless...`); 
            const b = await getOrCreateHeadlessPage(account); 
            browser = b.browser; 
            page = b.newPage; 
            profilePathToDelete = b.profilePath;
        }
        
        await page.setCookie(...cookies); log.debug(`[HCD ${accountName}] Cookies OK.`);

        // --- Automações ---
        let captchaStoppedAutomations = false, latestCompletionTime = null;
        if (mode === 'full_automation') { const r = await runAutomations(page, account, currentSettings); latestCompletionTime = r.latestCompletionTime; captchaStoppedAutomations = r.captchaDetected; if (latestCompletionTime) log.info(`[HCD ${accountName}] Última conclusão: ${new Date(latestCompletionTime).toLocaleTimeString()}`); }
        else { log.info(`[HCD ${accountName}] Automações puladas.`); }

        // --- Pós-Automações ---
        if (captchaStoppedAutomations) { log.warn(`[HCD ${accountName}] Interrompido por CAPTCHA.`); accounts[accountName].status = 'Captcha Ativo'; accounts[accountName].conectado = false; accounts[accountName].captchaActive = true; }
        else {
            log.info(`[HCD ${accountName}] Coletando dados finais...`);
            if (!page.url().includes('screen=overview')) { log.debug(`[HCD ${accountName}] Nav overview final...`); await page.goto(`https://${account.servidor}.tribalwars.com.br/game.php?screen=overview`, { waitUntil: 'networkidle2', timeout: 30000 }); }
            else { log.debug(`[HCD ${accountName}] Já na overview final.`); }
            overviewData = await coletarDadosDaPagina(page); log.debug(`[HCD ${accountName}] Dados overview OK.`);
            const oldInc = parseInt(accounts[accountName].incomings || '0', 10), newInc = parseInt(overviewData.incomings || '0', 10);
            if (newInc > oldInc) { log.info(`[HCD ${accountName}] Ataque(s)! (${oldInc} -> ${newInc})`); newAttackDetected = true; }
            log.info(`[HCD ${accountName}] Coletando status filas...`); statusFilas.construcao = await coletarStatusConstrucao(page, accountName); statusFilas.recrutamento = await coletarStatusRecrutamento(page, accountName); log.info(`[HCD ${accountName}] Status final: C=${statusFilas.construcao}, R=${statusFilas.recrutamento}`);
            Object.assign(accounts[accountName], overviewData, { buildingStatus: statusFilas }); accounts[accountName].status = 'Dados Atualizados'; accounts[accountName].conectado = true; accounts[accountName].captchaActive = false;
        }
        accounts[accountName].lastUpdateTime = new Date().toLocaleTimeString('pt-BR'); await saveAccounts(); if (mainWindow) mainWindow.webContents.send('account-status-updated', accounts[accountName]);
        if (captchaStoppedAutomations) { return { success: false, message: 'Captcha durante automação.' }; }
        else { log.info(`[HCD ${accountName}] Ciclo finalizado OK.`); return { success: true, conta: accounts[accountName], newAttack: newAttackDetected }; }
    } catch (error) {
        log.error(`[HCD ${accountName}] ERRO CRÍTICO: ${error.message}`, error.stack);
        if (accounts[accountName]) { accounts[accountName].status = `Erro Tarefa`; accounts[accountName].conectado = false; if (mainWindow) mainWindow.webContents.send('account-status-updated', accounts[accountName]); }
        return { success: false, message: `Erro: ${error.message}` };
    } finally {
        if (browser) { 
            log.info(`[HCD ${accountName}] ==> TENTANDO FECHAR BROWSER HEADLESS PID: ${browser.process()?.pid}`); 
            await browser.close().catch(e => log.error(`[HCD ${accountName}] ==> ERRO AO FECHAR BROWSER:`, e)); 
            log.info(`[HCD ${accountName}] ==> Comando browser.close() EXECUTADO.`); 
        }
        else if (page && !page.isClosed()) { 
            log.debug(`[HCD ${accountName}] Fechando página (manual)...`); 
            await page.close().catch(e => log.error(`[HCD ${accountName}] Erro fechar página:`, e)); 
        }
         
        // Tenta apagar a pasta de perfil temporária
        if (profilePathToDelete) {
            try {
                await new Promise(r => setTimeout(r, 1000)); // Pequeno delay para soltar arquivos
                await fs.remove(profilePathToDelete);
                log.debug(`[HCD ${accountName}] Pasta temporária removida: ${profilePathToDelete}`);
            } catch (cleanupErr) {
                log.warn(`[HCD ${accountName}] Falha ao apagar pasta temp (será limpa no reinício): ${cleanupErr.message}`);
            }
        }

         log.debug(`[HCD ${accountName}] Finalizando.`);
    }
}

// coletarDadosDaPagina (Com correção tropas)
async function coletarDadosDaPagina(page) {
    try {
        await page.waitForSelector('#wood', { timeout: 20000 }); log.debug(`[Coleta Dados] Recursos OK.`);
    } catch (e) { log.error(`[Coleta ERRO]: Recursos não carregaram. URL: ${page.url()}`, e.message); return {}; }
    try {
        return await page.evaluate(() => {
            const getText = (s) => document.querySelector(s)?.textContent.trim().replace(/\./g,'')||'0';
            const data = {
                recursos: { wood: getText('#wood'), stone: getText('#stone'), iron: getText('#iron') },
                populacao: { atual: getText('#pop_current_label'), maxima: getText('#pop_max_label') },
                pontos: { valor: getText('#rank_points') },
                unidades: {},
                incomings: document.getElementById('incomings_amount')?.textContent.trim()||'0',
            };
            const unitTable = document.getElementById('unit_overview_table');
            if(unitTable){
                const unitNames = ['spear','sword','axe','archer','spy','light','marcher','heavy','ram','catapult','knight','snob'];
                unitNames.forEach(unit => {
                    const homeUnitStrong = unitTable.querySelector(`tr.home_unit strong[data-count="${unit}"]`);
                    const allUnitStrong = unitTable.querySelector(`tr.all_unit strong[data-count="${unit}"]`);
                    const targetStrong = homeUnitStrong || allUnitStrong; // Prioriza home_unit
                    data.unidades[unit] = parseInt(targetStrong?.textContent.trim().replace(/\./g,'') || '0');
                });
                console.log('[Browser Coleta] Tropas via #unit_overview_table OK.'); // Log no browser
            } else { console.warn("[Browser Coleta] Tabela #unit_overview_table não achada."); }
            return data;
        });
    } catch (evalError) { log.error(`[Coleta Evaluate ERRO]: ${page.url()}: ${evalError.message}`); return {}; }
}

// =================================================================
// [FUNÇÃO 'verificarCaptcha' ATUALIZADA]
// =================================================================
async function verificarCaptcha(page, account) {
    const accountId = account.id;
    try {
        const currentUrl = page.url();
        log.debug(`[${accountId} Captcha] Verificando URL: ${currentUrl}`);
        let captchaDetected = false;
        let detectionSource = 'Nenhum';

        // 1. Verificação Rápida no DOM (mais comum)
        try {
             captchaDetected = await page.evaluate(() => {
                const bodyHTML = document.body.innerHTML;
                // Palavras-chave e seletores comuns
                if (bodyHTML.includes('data-bot-protect="forced"')) return 'data-bot-protect';
                if (document.querySelector('form[action*="captcha"]')) return 'form[action*="captcha"]';
                if (document.querySelector('.g-recaptcha, #g-recaptcha')) return '.g-recaptcha';
                if (document.querySelector('.h-captcha, #h-captcha')) return '.h-captcha';
                // Textos comuns (case-insensitive)
                const lowerBody = bodyHTML.toLowerCase();
                if (lowerBody.includes('proteção contra bots') || lowerBody.includes('bot protection')) return 'Texto "Proteção"';
                if (lowerBody.includes('resolva este captcha')) return 'Texto "Resolva"';
                return false; // Nenhum encontrado
            });

            if (captchaDetected) {
                detectionSource = `DOM (${captchaDetected})`; // Indica qual seletor/texto encontrou
            }
        } catch (evalError) {
             log.warn(`[${accountId} Captcha] Erro leve na avaliação do DOM: ${evalError.message}`);
             // Continua para a verificação de rede
        }


        // 2. Verificação por Resposta de Rede (se DOM falhar)
        // Mais útil se o captcha for carregado dinamicamente ou forçar redirect
        if (!captchaDetected) {
            log.debug(`[${accountId} Captcha] Verificando respostas de rede...`);
            let responseChecked = false;
            const responseHandler = async (response) => {
                try {
                    const respUrl = response.url();
                    // Foca em respostas HTML do próprio jogo
                    if (respUrl.includes('game.php') && respUrl.includes(account.servidor) && response.ok() && response.headers()['content-type']?.includes('text/html')) {
                        responseChecked = true;
                        const text = await response.text().catch(() => '');
                        const lowerText = text.toLowerCase();
                        if (text.includes('data-bot-protect="forced"')) { captchaDetected = true; detectionSource = 'Rede (data-bot-protect)'; }
                        else if (lowerText.includes('bot protection') || lowerText.includes('proteção contra bots')) { captchaDetected = true; detectionSource = 'Rede (Texto Proteção)'; }
                        else if (text.includes('h-captcha') || text.includes('g-recaptcha')) { captchaDetected = true; detectionSource = 'Rede (h/g-captcha)'; }
                    }
                } catch (e) { log.warn(`[${accountId} Captcha] Erro handler response: ${e.message}`); }
            };

            page.on('response', responseHandler);
            // Espera um pouco para capturar respostas que podem vir após o load inicial
            await page.waitForNetworkIdle({ idleTime: 1000, timeout: 5000 }).catch(()=>{ log.debug(`[${accountId} - Captcha] Timeout/erro no waitForNetworkIdle (rede)...`)});
            page.off('response', responseHandler);

            if (!responseChecked && !captchaDetected) {
                 log.warn(`[${accountId} Captcha] Nenhuma resposta HTML relevante interceptada e DOM estava limpo.`);
            }
        }

        // Log Final
        if (captchaDetected) {
            log.warn(`[${accountId} Captcha] DETECTADO! Fonte: ${detectionSource} na URL: ${currentUrl}`);
        } else {
            log.debug(`[${accountId} Captcha] Não detectado.`);
        }

        return captchaDetected; // Retorna true ou false
    } catch (error) {
        log.error(`[${accountId} Captcha ERRO CRÍTICO]: ${error.message}`);
        return false; // Assume que não há captcha em caso de erro grave
    }
}


// --- Funções de Gerenciamento (setUserDataPath, initializeDirectories, load/saveAccounts, loadCookies) ---

function setUserDataPath(userDataPath) {
    try {
        const d = path.join(userDataPath, 'data');
        COOKIES_DIR = path.join(userDataPath, 'cookies');
        ACCOUNTS_FILE = path.join(d, 'game_accounts.json');
        BACKUP_FILE = path.join(d, 'game_accounts.bak.json'); // DEFINIÇÃO DO BACKUP
        // Define uma pasta para os perfis temporários dentro dos dados do utilizador
        TEMP_PROFILES_DIR = path.join(userDataPath, 'temp_puppeteer_profiles');
        
        log.info(`[Paths] ACC=${ACCOUNTS_FILE}, BAK=${BACKUP_FILE}, COOK=${COOKIES_DIR}, TEMP=${TEMP_PROFILES_DIR}`);
    } catch (err) {
        log.error('[Paths] Erro:', err);
    }
}

function initializeDirectories() {
    try {
        if (!COOKIES_DIR || !ACCOUNTS_FILE || !TEMP_PROFILES_DIR) {
            log.error('[Dirs] Paths não setados.');
            return;
        }
        fs.ensureDirSync(COOKIES_DIR);
        fs.ensureDirSync(path.dirname(ACCOUNTS_FILE));
        fs.ensureDirSync(TEMP_PROFILES_DIR); 
        
        // Limpa perfis antigos ao iniciar o programa para liberar espaço
        fs.emptyDirSync(TEMP_PROFILES_DIR); 
        
        log.info('[Dirs] OK e Temp limpo.');
    } catch (err) {
        log.error('[Dirs] Erro:', err);
    }
}

// =================================================================
// [CORREÇÃO CRÍTICA: LOAD/SAVE BLINDADOS]
// =================================================================
async function loadAccounts() { 
    if (!ACCOUNTS_FILE) { log.error('[LoadAcc] Path não setado!'); accounts={}; return; } 

    // Tentativa 1: Arquivo Principal
    try {
        if (await fs.pathExists(ACCOUNTS_FILE)) { 
            const data = await fs.readFile(ACCOUNTS_FILE, 'utf8');
            if (data && data.trim() !== '') {
                accounts = JSON.parse(data); 
                log.info(`[LoadAcc] ${Object.keys(accounts).length} contas carregadas.`); 
                
                // Sucesso? Cria Backup imediatamente
                try {
                    await fs.copy(ACCOUNTS_FILE, BACKUP_FILE, { overwrite: true });
                    log.info('[LoadAcc] Backup de segurança atualizado.');
                } catch(bkpErr) { log.warn(`[LoadAcc] Falha ao criar backup: ${bkpErr.message}`); }
                
                return; // Sai se deu certo
            }
        } else {
            log.warn(`[LoadAcc] Arquivo principal não achado.`);
        }
    } catch (e) { 
        log.error(`[LoadAcc] Erro no arquivo principal: ${e.message}. Tentando Backup...`);
    }

    // Tentativa 2: Backup (Recuperação)
    try {
        if (await fs.pathExists(BACKUP_FILE)) {
            const bkpData = await fs.readFile(BACKUP_FILE, 'utf8');
            if (bkpData && bkpData.trim() !== '') {
                accounts = JSON.parse(bkpData);
                log.info(`[LoadAcc] SUCESSO! Recuperado do backup (${Object.keys(accounts).length} contas).`);
                // Restaura o principal
                await saveAccounts();
                return;
            }
        }
    } catch (bkpReadErr) {
        log.error(`[LoadAcc] Falha fatal também no backup: ${bkpReadErr.message}`);
    }

    // Falha Total: Inicia Vazio
    log.error('[LoadAcc] Não foi possível carregar contas. Iniciando vazio.');
    accounts={}; 
}

async function saveAccounts() { 
    if (!ACCOUNTS_FILE) { log.error('[SaveAcc] Path não setado!'); return; } 
    try { 
        // Escrita Atômica: Escreve em .tmp e renomeia
        const tempFile = `${ACCOUNTS_FILE}.tmp`;
        await fs.writeJson(tempFile, accounts, { spaces: 2 }); 
        await fs.move(tempFile, ACCOUNTS_FILE, { overwrite: true });
        // log.debug('[SaveAcc] Salvo (Atomic).'); 
    } catch (err) { 
        log.error('[SaveAcc] Erro:', err); 
    } 
}

function saveAccountsSync() { 
    if (!ACCOUNTS_FILE) { log.error('[SaveSync] Path não definido!'); return; } 
    try { 
        // Escrita Atômica Síncrona
        const tempFile = `${ACCOUNTS_FILE}.tmp`;
        fs.writeJsonSync(tempFile, accounts, { spaces: 2 }); 
        fs.moveSync(tempFile, ACCOUNTS_FILE, { overwrite: true });
        log.info('[SaveSync] Contas salvas (Atomic Sync).'); 
    } catch (err) { 
        log.error('[SaveSync] Erro:', err); 
    } 
}

async function loadCookies(accountName) { if (!COOKIES_DIR) { log.error('[LoadCook] Path não setado!'); return null; } try { const p=path.join(COOKIES_DIR,`${accountName}_cookies.json`); if(await fs.pathExists(p)){return await fs.readJson(p);} else {log.warn(`[LoadCook] ${accountName} não achado.`); return null;} } catch (e) { log.error(`[LoadCook] ${accountName} Erro:`, e); return null; } }

// --- Funções de Criação de Navegador (getOrCreateHeadlessPage, getOrCreateBrowserAndPage) ---

// [MODIFICAÇÃO] Injetar executablePath do Chrome encontrado
async function getOrCreateHeadlessPage(account) {
    const uniqueProfilePath = path.join(TEMP_PROFILES_DIR, `profile_${account.id}_${Date.now()}`);
    const chromePath = findChromePath(); // Encontra o Chrome local

    const args = [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
    ];
    if (account.proxy) {
        args.push(`--proxy-server=${account.proxy.address}:${account.proxy.port}`);
        log.debug(`[${account.id} Headless] Proxy: ${account.proxy.address}`);
    }
    
    const launchOptions = {
        headless: 'new',
        args,
        userDataDir: uniqueProfilePath
    };

    // Se encontrou o Chrome local, usa ele. Se não, o Puppeteer tenta usar o dele (se existir).
    if (chromePath) {
        launchOptions.executablePath = chromePath;
        log.info(`[${account.id} Headless] Usando Chrome Local: ${chromePath}`);
    } else {
        log.warn(`[${account.id} Headless] Chrome Local não encontrado, tentando versão bundled (pode falhar em dist).`);
    }
    
    log.info(`[${account.id} Headless] Lançando...`);
    
    const browser = await puppeteer.launch(launchOptions);
    
    log.info(`[${account.id} Headless] Browser lançado. PID: ${browser.process()?.pid}`);
    const page = (await browser.pages())[0] || await browser.newPage();
    
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1366, height: 768 });
    
    if (account.proxy?.user && account.proxy?.pass) {
        await page.authenticate({ username: account.proxy.user, password: account.proxy.pass });
    }
    
    return { browser, newPage: page, profilePath: uniqueProfilePath };
}

// [MODIFICAÇÃO] Injetar executablePath do Chrome encontrado
async function getOrCreateBrowserAndPage(account) { 
    const name=account.id; 
    let session=activeSessions[name]; 
    if(session?.browser?.isConnected()&&!session.page?.isClosed()){log.debug(`[${name} Visible] Reutilizando.`); return session;} 
    
    log.info(`[${name} Visible] Criando nova.`); 
    await closeSession(name); 
    
    const args=['--no-sandbox','--disable-setuid-sandbox']; 
    if(account.proxy)args.push(`--proxy-server=${account.proxy.address}:${account.proxy.port}`); 
    
    const chromePath = findChromePath();
    const launchOptions = {
        headless: false,
        args,
        defaultViewport: null,
        ignoreDefaultArgs:['--enable-automation']
    };

    if (chromePath) {
        launchOptions.executablePath = chromePath;
        log.info(`[${name} Visible] Usando Chrome Local: ${chromePath}`);
    }

    log.info(`[${name} Visible] Lançando...`); 
    const browser=await puppeteer.launch(launchOptions); 
    
    const page=(await browser.pages())[0]||await browser.newPage(); 
    browser.on('disconnected',async()=>{ 
        log.warn(`[${name} Visible] Desconectado.`); 
        delete activeSessions[name]; 
        if(accounts[name]){
            accounts[name].status='Jogo Fechado'; 
            accounts[name].conectado=false; 
            accounts[name].isViewActive=false; 
            await saveAccounts(); 
            if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[name]);
        } 
    }); 
    if(account.proxy?.user&&account.proxy?.pass){
        await page.authenticate({username:account.proxy.user,password:account.proxy.pass});
    } 
    session={browser,page,isHeadless:false}; 
    activeSessions[name]=session; 
    return session; 
}

// --- Funções de Gerenciamento de Sessão (closeSession, closeAllBrowsers) ---
async function closeSession(accountName) { const session=activeSessions[accountName]; if(session?.browser){log.info(`[CloseSess] Fechando ${accountName}...`); await session.browser.close().catch(e=>log.error(`Erro fechar ${accountName}: ${e.message}`));} else {log.debug(`[CloseSess] Sem sessão ${accountName}.`);} delete activeSessions[accountName]; }
async function closeAllBrowsers() { log.info('[CloseAll] Fechando...'); const keys=Object.keys(activeSessions); await Promise.all(keys.map(k=>closeSession(k))); log.info(`[CloseAll] ${keys.length} fechadas.`); }

// --- Função de Login (performLogin) ---
async function performLogin(page, account) { log.info(`[${account.id} Login] Iniciando...`); await page.goto(`https://www.tribalwars.com.br/`,{waitUntil:'domcontentloaded',timeout:30000}); try { await page.waitForSelector('#user',{timeout:10000}); log.debug(`[${account.id} Login] Campos OK.`); await page.type('#user',account.usuario,{delay:50+Math.random()*50}); await page.type('#password',account.senha,{delay:50+Math.random()*50}); await delay(200+Math.random()*300); await page.click('a.btn-login'); log.info(`[${account.id} Login] Enviado.`); } catch(e){ log.warn(`[${account.id} Login] Campos não achados/erro.`); } try { await page.waitForSelector('.worlds-container, #header_info, #overview_village',{timeout:45000}); log.info(`[${account.id} Login] Pós-login OK.`); } catch(e){ log.error(`[${account.id} Login] Falha pós-login. URL: ${page.url()}`); const c=await page.content().catch(()=>''); log.debug(`[${account.id} Login] Conteúdo: ${c.substring(0,500)}...`); throw new Error('Falha pós-login.'); } if(await page.$('.worlds-container')){ log.info(`[${account.id} Login] Seleção. Procurando ${account.servidor}...`); const href=`/page/play/${account.servidor}`; const clicked=await page.evaluate((h)=>{const l=Array.from(document.querySelectorAll('a.world-select')).find(a=>a.href&&a.href.includes(h)); if(l){console.log(`[Browser] Clicando ${h}`);l.click();return true} console.warn(`[Browser] Link ${h} não achado.`); return false},href); if(clicked){log.info(`[${account.id} Login] Clicou. Navegando...`); await page.waitForNavigation({waitUntil:'networkidle2',timeout:60000}); log.info(`[${account.id} Login] Navegou.`);} else {log.error(`[${account.id} Login] Link ${account.servidor} não achado!`); throw new Error(`Mundo ${account.servidor} não achado.`);} } else { log.info(`[${account.id} Login] Já no jogo/pulou.`); } }

// --- Funções de Interação (startSession, stopSession, handleAbrirLink) ---
async function startSession(accountName) { const account=accounts[accountName]; if(!account)return{success:false,message:`Conta ${accountName} não achada.`}; log.info(`[${accountName} Start] Iniciando visível...`); accounts[accountName].status='Abrindo...'; accounts[accountName].isViewActive=true; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]); try { const {page}=await getOrCreateBrowserAndPage(account); log.debug(`[${accountName} Start] Browser/Página OK.`); let cookies=await loadCookies(accountName),loggedIn=false; if(cookies){log.debug(`[${accountName} Start] Carregando cookies...`); await page.setCookie(...cookies); log.debug(`[${accountName} Start] Indo overview...`); await page.goto(`https://${account.servidor}.tribalwars.com.br/game.php?screen=overview`,{waitUntil:'networkidle2',timeout:30000}); loggedIn=page.url().includes('game.php'); log.info(`[${accountName} Start] Logado cookies? ${loggedIn}. URL: ${page.url()}`);} else {log.warn(`[${accountName} Start] Cookies não achados. Login...`);} if(!loggedIn){log.info(`[${accountName} Start] Não logado. performLogin...`); await performLogin(page,account); log.info(`[${accountName} Start] Login OK. Salvando cookies...`); await fs.writeJson(path.join(COOKIES_DIR,`${accountName}_cookies.json`),await page.cookies()); log.info(`[${accountName} Start] Cookies salvos.`);} log.info(`[${accountName} Start] Coletando dados...`); const dados=await coletarDadosDaPagina(page); log.debug(`[${accountName} Start] Dados:`,dados); accounts[accountName]={...accounts[accountName],...dados,status:'Conectado',conectado:true,isViewActive:true,lastUpdateTime:new Date().toLocaleTimeString('pt-BR')}; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]); log.info(`[${accountName} Start] Sessão iniciada.`); return {success:true,conta:accounts[accountName]}; } catch(error){ log.error(`[${accountName} Start] ERRO GERAL: ${error.message}`,error.stack); if(accounts[accountName]){accounts[accountName].status=`Erro ao Abrir`; accounts[accountName].conectado=false; accounts[accountName].isViewActive=false; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]);} await closeSession(accountName); return {success:false,message:`Erro Crítico: ${error.message}`}; } }
async function stopSession(accountName) { log.info(`[${accountName} Stop] Fechando visível.`); await closeSession(accountName); if(accounts[accountName]){accounts[accountName].status='Desconectado'; accounts[accountName].conectado=false; accounts[accountName].isViewActive=false; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]);} else {log.warn(`[${accountName} Stop] Conta não achada pós-fechar.`);} return {success:true,conta:accounts[accountName]}; }
async function handleAbrirLink(accountName, param) { const account=accounts[accountName]; if(!account)return{success:false,message:`Conta ${accountName} não achada.`}; log.info(`[${accountName} Link] Abrindo screen=${param}...`); account.status='Abrindo Link...'; account.isViewActive=true; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]); try { const {page}=await getOrCreateBrowserAndPage(account); const cookies=await loadCookies(accountName); if(cookies)await page.setCookie(...cookies); const url=`https://${account.servidor}.tribalwars.com.br/game.php?screen=${param}`; log.debug(`[${accountName} Link] Nav ${url}...`); await page.goto(url,{waitUntil:'networkidle2',timeout:30000}); if(!page.url().includes('game.php')){log.warn(`[${accountName} Link] Não no jogo (${page.url()}). Logando...`); await performLogin(page,account); await fs.writeJson(path.join(COOKIES_DIR,`${accountName}_cookies.json`),await page.cookies()); log.info(`[${accountName} Link] Logado. Tentando ${url} de novo...`); await page.goto(url,{waitUntil:'networkidle2',timeout:30000});} log.info(`[${accountName} Link] Aberto em ${page.url()}`); account.status='Conectado'; account.conectado=true; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]); return {success:true}; } catch(error){ log.error(`[${accountName} Link] Erro screen=${param}: ${error.message}`,error.stack); if(accounts[accountName]){accounts[accountName].status='Erro Link'; accounts[accountName].isViewActive=false; await saveAccounts(); if(global.mainWindow)global.mainWindow.webContents.send('account-status-updated',accounts[accountName]);} await closeSession(accountName); return {success:false,message:`Erro: ${error.message}`}; } }

// --- Função Principal de Validação Headless ---
async function validateAllAccountsHeadless(mainWindow, concurrencyLevel, currentSettings, accountsToRun = null) {
    log.info(`[ValidateAll] Ciclo. Conc: ${concurrencyLevel}`);
    
    const accountsToCheck = accountsToRun ? accountsToRun : Object.values(accounts);

    if(accountsToCheck.length === 0){
        log.info('[ValidateAll] Nenhuma conta para checar neste ciclo.');
        return;
    }
    
    log.info(`[ValidateAll] ${accountsToCheck.length} na fila.`);
    const accountQueue=[...accountsToCheck];
    
    const worker=async(id)=>{
        while(accountQueue.length>0){
            const acc=accountQueue.shift();
            if(!acc)continue;
            const name=acc.id;
            log.info(`[Worker ${id}] Proc ${name}`);
            try {
                await handleColetarDados(name,mainWindow,'full_automation',null,currentSettings);
            } catch(e){
                log.error(`[Worker ${id}] ERRO CRÍTICO (fora handle) ${name}: ${e.message}`,e.stack);
            }
        }
        log.info(`[Worker ${id}] Fila vazia.`);
    };
    const workers=[];
    const numWorkers=Math.max(1,concurrencyLevel);
    for(let i=0;i<numWorkers;i++){
        workers.push(worker(i+1));
    }
    await Promise.all(workers);
    log.info(`[ValidateAll] Ciclo de ${accountsToCheck.length} contas FIM.`);
}


// --- Funções CRUD de Contas e Proxies ---
function findAvailableProxyForServer(server) { const accountsInServer = Object.values(accounts).filter(a => a.servidor === server && a.proxy); const usedProxyIds = new Set(accountsInServer.map(a => a.proxy.id)); return proxyHandler.getProxies().find(p => !usedProxyIds.has(p.id)); }
async function addAccount(id, servidor, usuario, senha, proxy) { if (accounts[id]) return { success: false, error: 'Conta já registrada.' }; accounts[id] = { id, servidor, usuario, senha, proxy, automation: {}, conectado: false, status: 'Recém-adicionada' }; await saveAccounts(); return { success: true, message: 'Conta adicionada com proxy!', conta: accounts[id] }; }
async function addAccountWithoutProxy(id, servidor, usuario, senha) { if (accounts[id]) return { success: false, error: 'Conta já registrada.' }; accounts[id] = { id, servidor, usuario, senha, proxy: null, automation: {}, conectado: false, status: 'Recém-adicionada' }; await saveAccounts(); return { success: true, message: 'Conta adicionada (Sem Proxy)!', conta: accounts[id] }; }
async function updateAccount(id, newUsuario, newSenha, newServidor, newAutomationSettings) { if (!accounts[id]) return { success: false, message: 'Conta não encontrada.' }; const conta = accounts[id]; conta.usuario=newUsuario||conta.usuario; conta.servidor=newServidor||conta.servidor; if(newSenha)conta.senha=newSenha; if(newAutomationSettings){ if(!conta.automation)conta.automation={}; for(const scriptId in newAutomationSettings){ if(!conta.automation[scriptId])conta.automation[scriptId]={enabled:false,options:{}}; conta.automation[scriptId].enabled=newAutomationSettings[scriptId].enabled; if(newAutomationSettings[scriptId].options)conta.automation[scriptId].options=newAutomationSettings[scriptId].options; } } await saveAccounts(); return { success: true, message: 'Conta atualizada!', conta: conta }; }
async function removeAccount(id) { if (!accounts[id]) return { success: false, message: 'Conta não encontrada.' }; await stopSession(id); const proxyId = accounts[id].proxy?.id; if (proxyId) await proxyHandler.unlinkProxyFromAccount(id); delete accounts[id]; await saveAccounts(); const cookiePath = path.join(COOKIES_DIR, `${id}_cookies.json`); await fs.remove(cookiePath).catch(err => log.warn(`Não removeu cookies ${id}: ${err.message}`)); return { success: true, message: 'Conta excluída!' }; }
function getAccounts() { return Object.values(accounts).map(acc => ({...acc})); }
async function addMultipleAccounts(data) { const { accounts: accountsArray, useProxy } = data; let added=0, failed=0, noProxy=0; let errors=[]; for (const acc of accountsArray){ const id=`${acc.usuario}-${acc.servidor}`; if(accounts[id]){failed++; errors.push(`${id}: Já existe.`); continue;} if(useProxy){ const freeProxy=proxyHandler.getFreeProxy(); if(freeProxy){ const result=await addAccount(id,acc.servidor,acc.usuario,acc.senha,freeProxy); if(result.success){await proxyHandler.linkProxyToAccount(freeProxy.id,id); added++;} else {failed++; errors.push(`${id}: ${result.error}`);} } else {noProxy++; await addAccountWithoutProxy(id,acc.servidor,acc.usuario,acc.senha);} } else {await addAccountWithoutProxy(id,acc.servidor,acc.usuario,acc.senha); added++;} } let msg=`${added} adicionadas.\n`; if(failed>0)msg+=`${failed} falharam.\n`; if(noProxy>0)msg+=`${noProxy} SEM PROXY.\n`; if(errors.length>0)msg+=`Detalhes: ${errors.join(' ')}`; return { success: true, message: msg }; }
async function removeMultipleAccounts(accountIds) { let removed=0, failed=0; for(const id of accountIds){const result=await removeAccount(id); if(result.success)removed++; else failed++;} return { success: true, message: `${removed} removidas. ${failed} falharam.` }; }
async function bulkUpdateAutomation(accountIds, settings, allBuildTemplates, allRecruitTemplates) { let updated=0; for(const id of accountIds){ if(!accounts[id])continue; if(!accounts[id].automation)accounts[id].automation={}; for(const scriptId in settings){ const {action,template}=settings[scriptId]; if(!accounts[id].automation[scriptId])accounts[id].automation[scriptId]={enabled:false,options:{}}; if(action==='enable'){ accounts[id].automation[scriptId].enabled=true; if(template){ if(scriptId==='upadorAutomatico'&&allBuildTemplates[template])accounts[id].automation[scriptId].options.buildSequence=allBuildTemplates[template]; else if(scriptId==='ContinuosRecruting.user'&&allRecruitTemplates[template])accounts[id].automation[scriptId].options=allRecruitTemplates[template]; } } else if(action==='disable')accounts[id].automation[scriptId].enabled=false; } updated++; } await saveAccounts(); return { success: true, message: `${updated} contas atualizadas.` }; }
async function saveBuildSequence(accountId, sequence) { if (!accounts[accountId]) return { success: false, message: "Conta não encontrada." }; if (!accounts[accountId].automation['upadorAutomatico']) accounts[accountId].automation['upadorAutomatico'] = { enabled: false, options: {} }; accounts[accountId].automation['upadorAutomatico'].options.buildSequence = sequence; await saveAccounts(); return { success: true, message: "Sequência salva!" }; }
async function saveRecruitSettings(accountId, settings) { if (!accounts[accountId]) return { success: false, message: "Conta não encontrada." }; if (!accounts[accountId].automation['ContinuosRecruting.user']) accounts[accountId].automation['ContinuosRecruting.user'] = { enabled: false, options: {} }; accounts[accountId].automation['ContinuosRecruting.user'].options = settings; await saveAccounts(); return { success: true, message: "Recrutamento salvo!" }; }
async function removeProxyFromAccount(accountId) { const account=accounts[accountId]; if(!account) return { success: false, message: "Conta não encontrada." }; const proxyId=account.proxy?.id; if(!proxyId) return { success: true, message: "Conta sem proxy." }; await proxyHandler.unlinkProxyFromAccount(accountId); account.proxy=null; await saveAccounts(); return { success: true, message: "Proxy removido!" }; }
async function assignProxyToAccount(accountId, proxyId) { const account=accounts[accountId]; if(!account) return { success: false, error: "Conta não encontrada." }; const proxy=proxyHandler.getProxies().find(p=>p.id==proxyId); if(!proxy) return { success: false, error: "Proxy não encontrado." }; const accountsInServer=Object.values(accounts).filter(a=>a.servidor===account.servidor&&a.proxy); const proxyInUse=accountsInServer.some(a=>a.proxy.id==proxyId&&a.id!==accountId); if(proxyInUse) return { success: false, error: "Proxy em uso neste servidor." }; if(account.proxy) await proxyHandler.unlinkProxyFromAccount(accountId); await proxyHandler.linkProxyToAccount(proxyId,accountId); account.proxy=proxy; await saveAccounts(); return { success: true }; }
async function unlinkAllProxiesFromAccounts() { log.warn('[Handler] Desvinculando proxies...'); for(const id in accounts) if(accounts[id].proxy) accounts[id].proxy=null; await saveAccounts(); const allProxies=proxyHandler.getProxies(); for(const p of allProxies) p.linkedAccountIds=[]; log.info('[Handler] Contas desvinculadas.'); }
async function editAccount(id, usuario, senha, servidor, automationSettings) { return updateAccount(id, usuario, senha, servidor, automationSettings); }
async function openLink(accountName, param) { return handleAbrirLink(accountName, param); }
async function saveColetaSettings(accountId, settings) { if (!accounts[accountId]) return { success: false, message: "Conta não encontrada." }; if (!accounts[accountId].automation['coletaAutomatica']) accounts[accountId].automation['coletaAutomatica'] = { enabled: false, options: {} }; accounts[accountId].automation['coletaAutomatica'].options = { ...accounts[accountId].automation['coletaAutomatica'].options, ...settings }; await saveAccounts(); return { success: true, message: "Coleta salva!" }; }
async function unlinkAccountsByProxyId(proxyId) { let count=0; for(const id in accounts){if(accounts[id].proxy?.id==proxyId){accounts[id].proxy=null; count++;}} if(count>0) await saveAccounts(); return { success: true, count }; }


// --- Exportações ---
module.exports = {
    setUserDataPath, initializeDirectories, loadAccounts, addAccount, addAccountWithoutProxy,
    updateAccount, removeAccount, getAccounts, startSession, stopSession, handleColetarDados,
    handleAbrirLink, openLink, closeBrowser: closeAllBrowsers, addMultipleAccounts, removeMultipleAccounts,
    bulkUpdateAutomation: bulkUpdateAutomation, editAccount, saveAccountsSync, saveBuildSequence, saveRecruitSettings,
    assignProxyToAccount,
    removeProxyFromAccount, unlinkAllProxiesFromAccounts,
    saveColetaSettings,
    unlinkAccountsByProxyId,
    validateAllAccountsHeadless
};