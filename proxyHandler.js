// PaineTitan/proxyHandler.js
const path = require('path');
const fs = require('fs-extra');
const log = require('electron-log');

let PROXIES_FILE;
let proxies = [];

function setUserDataPath(userDataPath) {
    const dataDir = path.join(userDataPath, 'data');
    PROXIES_FILE = path.join(dataDir, 'proxies.json');
}

async function initialize() {
    try {
        await fs.ensureFile(PROXIES_FILE);
        const data = await fs.readFile(PROXIES_FILE, 'utf8');
        proxies = data ? JSON.parse(data) : [];
    } catch (error) {
        log.error('[Proxy Handler]: Erro ao inicializar arquivo de proxies:', error);
        proxies = [];
        await fs.writeFile(PROXIES_FILE, JSON.stringify([], null, 2), 'utf8').catch(err => log.error('Falha ao criar arquivo de proxy vazio:', err));
    }
}

async function saveProxiesToFile() {
    try {
        await fs.writeFile(PROXIES_FILE, JSON.stringify(proxies, null, 2), 'utf8');
    } catch (error) {
        log.error('[Proxy Handler]: Erro ao salvar proxies no arquivo:', error);
    }
}

async function saveProxies(newProxies) {
    try {
        if (!Array.isArray(newProxies) || newProxies.length === 0) {
            return { success: false, message: 'Nenhuma proxy válida fornecida.' };
        }
        const existingProxiesSet = new Set(proxies.map(p => `${p.address}:${p.port}`));
        const validProxies = newProxies.filter(p => !existingProxiesSet.has(`${p[0]}:${p[1]}`))
            .map((proxy) => ({
                id: Date.now() * Math.random(),
                address: proxy[0],
                port: proxy[1],
                user: proxy[2],
                pass: proxy[3],
                linkedAccountIds: [] // Estrutura atualizada para múltiplos IDs
            }));

        proxies.push(...validProxies);
        await saveProxiesToFile();
        return { success: true, message: `${validProxies.length} proxies salvas!` };
    } catch (error) {
        log.error('[Proxy Handler]: Erro ao salvar proxies:', error);
        return { success: false, message: 'Erro ao salvar proxies.' };
    }
}

async function editProxy(proxyData) {
    const proxyIndex = proxies.findIndex(p => p.id == proxyData.id);
    if (proxyIndex === -1) {
        return { success: false, message: "Proxy não encontrado." };
    }

    proxies[proxyIndex] = { ...proxies[proxyIndex], ...proxyData };
    await saveProxiesToFile();
    return { success: true, message: "Proxy atualizado com sucesso!" };
}

async function deleteProxy(proxyId) {
    const proxyIndex = proxies.findIndex(p => p.id == proxyId);
    if (proxyIndex === -1) {
        return { success: false, message: "Proxy não encontrado." };
    }
    proxies.splice(proxyIndex, 1);
    await saveProxiesToFile();
    return { success: true, message: "Proxy excluído com sucesso!" };
}

async function deleteAllProxies() {
    const count = proxies.length;
    if (count === 0) {
        return { success: true, message: "Nenhum proxy para excluir." };
    }
    proxies = [];
    await saveProxiesToFile();
    return { success: true, message: `${count} proxies foram excluídos com sucesso.` };
}

async function linkProxyToAccount(proxyId, accountId) {
    const proxy = proxies.find(p => p.id == proxyId);
    if (proxy) {
        if (!proxy.linkedAccountIds) {
            proxy.linkedAccountIds = [];
        }
        if (!proxy.linkedAccountIds.includes(accountId)) {
            proxy.linkedAccountIds.push(accountId);
            await saveProxiesToFile();
        }
    }
    return proxy;
}

async function unlinkProxyFromAccount(accountId) {
    const proxy = proxies.find(p => p.linkedAccountIds && p.linkedAccountIds.includes(accountId));
    if (proxy) {
        proxy.linkedAccountIds = proxy.linkedAccountIds.filter(id => id !== accountId);
        await saveProxiesToFile();
    }
}

function getProxies() {
    return proxies;
}

// NOVA FUNÇÃO ADICIONADA
function getFreeProxy() {
    // Retorna o primeiro proxy que não tem contas vinculadas (ou cuja lista de contas está vazia)
    return proxies.find(p => !p.linkedAccountIds || p.linkedAccountIds.length === 0);
}

module.exports = {
    setUserDataPath, 
    initialize, 
    saveProxies, 
    getProxies,
    unlinkProxyFromAccount, 
    linkProxyToAccount, 
    editProxy, 
    deleteProxy,
    deleteAllProxies,
    getFreeProxy // NOVA FUNÇÃO EXPORTADA
};