// PaineTitan/preload.js (VERSÃO FINAL COMPLETA + onAccountsLoaded)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loginRequest: (credentials) => ipcRenderer.invoke('login-request', credentials),
  addAccount: (accountData) => ipcRenderer.invoke('add-account', accountData),
  addAccountWithoutProxy: (accountData) => ipcRenderer.invoke('add-account-without-proxy', accountData),
  addMultipleAccounts: (accountsData) => ipcRenderer.invoke('add-multiple-accounts', accountsData),
  removeMultipleAccounts: (accountIds) => ipcRenderer.invoke('remove-multiple-accounts', accountIds),
  bulkEditAutomation: (accountIds, settings) => ipcRenderer.invoke('bulk-edit-automation', { accountIds, settings }),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getAccounts: () => ipcRenderer.invoke('get-accounts'),
  updateAccount: (id, usuario, senha, servidor, automationSettings) => ipcRenderer.invoke('edit-account', { id, usuario, senha, servidor, automation: automationSettings }),
  removeAccount: (id) => ipcRenderer.invoke('delete-account', { id }),
  startSession: (contaId) => ipcRenderer.invoke('start-session', { contaId }),
  stopSession: (contaId) => ipcRenderer.invoke('stop-session', { contaId }),
  collectData: (contaId) => ipcRenderer.invoke('collect-data', { contaId }),
  openLink: (contaId, param) => ipcRenderer.invoke('open-link', { contaId, param }),
  saveProxies: (proxies) => ipcRenderer.invoke('saveProxies', proxies),
  listProxies: () => ipcRenderer.invoke('listProxies'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  saveBuildSequence: (contaId, sequence) => ipcRenderer.invoke('save-build-sequence', { contaId, sequence }),
  saveRecruitSettings: (contaId, settings) => ipcRenderer.invoke('save-recruit-settings', { contaId, settings }),
  saveBuildTemplate: (name, sequence) => ipcRenderer.invoke('save-build-template', { name, sequence }),
  getBuildTemplates: () => ipcRenderer.invoke('get-build-templates'),
  deleteBuildTemplate: (name) => ipcRenderer.invoke('delete-build-template', name),
  saveBuildTemplateFromText: (name, text) => ipcRenderer.invoke('save-build-template-from-text', { name, text }),
  saveRecruitTemplate: (name, settings) => ipcRenderer.invoke('save-recruit-template', { name, settings }),
  getRecruitTemplates: () => ipcRenderer.invoke('get-recruit-templates'),
  deleteRecruitTemplate: (name) => ipcRenderer.invoke('delete-recruit-template', name),
  startBackgroundCheckAfterLogin: () => ipcRenderer.invoke('start-background-check-after-login'),
  getMachineId: () => ipcRenderer.invoke('get-machine-id'),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.send('maximize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
  toggleDevTools: () => ipcRenderer.send('toggle-dev-tools'),
  onAccountStatusUpdated: (callback) => ipcRenderer.on('account-status-updated', (event, account) => callback(account)),
  onExpiryWarning: (callback) => ipcRenderer.on('expiry-warning', (event, data) => callback(data)),

  // Funções de Proxy
  deleteProxy: (proxyId) => ipcRenderer.invoke('delete-proxy', proxyId),
  editProxy: (proxyData) => ipcRenderer.invoke('edit-proxy', proxyData),
  assignProxyToAccount: (accountId, proxyId) => ipcRenderer.invoke('assign-proxy-to-account', { accountId, proxyId }),
  removeProxyFromAccount: (accountId) => ipcRenderer.invoke('remove-proxy-from-account', accountId),
  deleteProxyAndAccount: (proxyId) => ipcRenderer.invoke('delete-proxy-and-account', proxyId),
  deleteAllProxies: () => ipcRenderer.invoke('delete-all-proxies'),

  // Outras Funções
  startAutoMarket: (accountId, config) => ipcRenderer.invoke('start-auto-market', { accountId, config }),
  saveColetaSettings: (accountId, settings) => ipcRenderer.invoke('save-coleta-settings', { accountId, settings }),

  // --> NOVA FUNÇÃO PARA O SINAL <--
  onAccountsLoaded: (callback) => ipcRenderer.on('accounts-loaded', (event, ...args) => callback(...args)),

  // --> NOVAS FUNÇÕES PARA MENSAGENS DE UPDATE <--
  onUpdateMessage: (callback) => ipcRenderer.on('update_message', (event, message) => callback(message)),
  onUpdateProgress: (callback) => ipcRenderer.on('update_download_progress', (event, percent) => callback(percent)),

});