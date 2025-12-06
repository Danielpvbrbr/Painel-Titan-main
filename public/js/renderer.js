// PaineTitan/public/js/renderer.js (VERSÃO FINAL - Com Debounce para UI)
document.addEventListener('DOMContentLoaded', async () => {
    // --- Referências aos elementos ---
    const loginAuthWrapper = document.getElementById('login-auth-wrapper');
    const appContainer = document.getElementById('app-container');
    const appFooterBar = document.getElementById('app-footer-bar');
    const painelContas = document.getElementById('painel');
    const filterInput = document.getElementById('filter-input');
    const toggleNicksBtn = document.getElementById('toggle-nicks-btn');
    const loginForm = document.getElementById('login-form');
    const userRegisterForm = document.getElementById('user-register-form');
    const gameRegistrationForm = document.getElementById('registration-form');
    const useProxyCheckbox = document.getElementById('use-proxy-checkbox');
    const loggedInUserDisplay = document.getElementById('logged-in-user-display');
    const subscriptionValueSpan = document.getElementById('subscription-value');
    const logoutBtnApp = document.getElementById('logout-btn-app');
    const settingsForm = document.getElementById('settings-form');
    const proxyInput = document.getElementById('proxy-input-textarea');
    const saveProxyBtn = document.getElementById('save-proxy-btn');
    const listProxiesBtn = document.getElementById('list-proxies-btn');
    const proxyMessage = document.getElementById('proxy-message');
    const availableProxiesList = document.getElementById('available-proxies-list');
    const openBulkRegisterModalBtn = document.getElementById('open-bulk-register-modal-btn');
    const bulkRegisterModalOverlay = document.getElementById('bulk-register-modal-overlay');
    const bulkRegisterModalCloseBtn = document.getElementById('bulk-register-modal-close-btn');
    const bulkRegistrationForm = document.getElementById('bulk-registration-form');
    const confirmModal = document.getElementById('confirm-modal-overlay');
    const confirmModalMessage = document.getElementById('confirm-modal-message');
    const confirmModalOkBtn = document.getElementById('confirm-modal-ok-btn');
    const confirmModalCancelBtn = document.getElementById('confirm-modal-cancel-btn');
    const editModal = document.getElementById('edit-modal');
    const editModalContent = document.getElementById('edit-modal-content');
    const buildSequenceModal = document.getElementById('build-sequence-modal');
    const closeBuildModalBtn = document.getElementById('close-build-modal-btn');
    const saveBuildSequenceBtn = document.getElementById('save-build-sequence-btn');
    const availableBuildingsList = document.getElementById('available-buildings-list');
    const buildingSequenceList = document.getElementById('building-sequence-list');
    const recruitModalOverlay = document.getElementById('recruit-modal-overlay');
    const saveRecruitSettingsBtn = document.getElementById('save-recruit-settings-btn');
    const closeRecruitModalBtn = document.getElementById('close-recruit-modal-btn');
    const saveTemplateBtn = document.getElementById('save-template-btn');
    const templateNameInput = document.getElementById('template-name-input');
    const loadTemplateSelect = document.getElementById('load-template-select');
    const loadSelectedTemplateBtn = document.getElementById('load-selected-template-btn');
    const loadDefaultTemplateBtn = document.getElementById('load-default-template-btn');
    const deleteTemplateBtn = document.getElementById('delete-template-btn');
    const clearSequenceBtn = document.getElementById('clear-sequence-btn');
    const openImportModalBtn = document.getElementById('open-import-modal-btn');
    const importSequenceModal = document.getElementById('import-sequence-modal-overlay');
    const closeImportModalBtn = document.getElementById('close-import-modal-btn');
    const saveImportedSequenceBtn = document.getElementById('save-imported-sequence-btn');
    const saveRecruitTemplateBtn = document.getElementById('save-recruit-template-btn');
    const recruitTemplateNameInput = document.getElementById('recruit-template-name-input');
    const loadRecruitTemplateSelect = document.getElementById('load-recruit-template-select');
    const loadSelectedRecruitTemplateBtn = document.getElementById('load-selected-recruit-template-btn');
    const deleteRecruitTemplateBtn = document.getElementById('delete-recruit-template-btn');
    const recruitOptionsList = document.getElementById('recruit-options-list');
    const tabsContainer = document.querySelector('.tabs-container');
    const authTabsContainer = document.querySelector('.auth-tabs-vertical');
    const bulkDeleteBtn = document.getElementById('bulk-delete-btn');
    const bulkEditScriptsBtn = document.getElementById('bulk-edit-scripts-btn');
    const bulkScriptsModal = document.getElementById('bulk-scripts-modal-overlay');
    const bulkScriptsList = document.getElementById('bulk-scripts-list');
    const saveBulkScriptsBtn = document.getElementById('save-bulk-scripts-btn');
    const cancelBulkScriptsBtn = document.getElementById('cancel-bulk-scripts-btn');
    const editProxyModal = document.getElementById('edit-proxy-modal');
    const expiryWarningModal = document.getElementById('expiry-warning-modal-overlay');
    const expiryWarningTitle = document.getElementById('expiry-warning-title');
    const expiryWarningMessage = document.getElementById('expiry-warning-message');
    const expiryWarningOkBtn = document.getElementById('expiry-warning-ok-btn');
    const expiryWarningModalContent = document.getElementById('expiry-warning-modal-content');
    const sellConfigModal = document.getElementById('sell-config-modal-overlay');
    const saveSellConfigBtn = document.getElementById('save-sell-config-btn');
    const cancelSellConfigBtn = document.getElementById('cancel-sell-config-btn');
    const coletaConfigModal = document.getElementById('coleta-config-modal-overlay');
    const saveColetaConfigBtn = document.getElementById('save-coleta-config-btn');
    const cancelColetaConfigBtn = document.getElementById('cancel-coleta-config-btn');
    const coletaTroopConfigDiv = document.getElementById('coleta-troop-config');

    const selectedAccounts = new Set();

    let allAccounts = [];
    let displayedAccounts = [];
    let nicksVisible = true;
    let currentBuildingAccount = null;
    let currentRecruitAccount = null;
    let currentSellConfigAccount = null;
    let currentColetaConfigAccount = null;
    let captchaSortDirection = 'desc';

    // =================================================================
    // [NOVA VARIÁVEL]
    // =================================================================
    let renderTimeout = null; 

    const PANEL_AUTH_BACKEND_URL = "http://31.97.93.42";

    const ICON_URLS = { /* ... (mantido) ... */
        wood: 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/holz.png', stone: 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/lehm.png',
        iron: 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/eisen.png', population: 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/face.png',
        spear: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_spear.webp', sword: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_sword.webp',
        axe: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_axe.webp', archer: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_archer.webp',
        spy: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_spy.webp', light: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_light.webp',
        marcher: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_marcher.webp', heavy: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_heavy.webp',
        ram: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_ram.webp', catapult: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_catapult.webp',
        knight: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_knight.webp',
        snob: 'https://dsbr.innogamescdn.com/asset/d2c9c906/graphic/unit/unit_snob.webp'
    };
    const DATA_ORDER = ['wood', 'stone', 'iron', 'population', 'spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'ram', 'catapult', 'knight', 'snob'];
    const BUILDING_NAMES = { /* ... (mantido) ... */
        'main': 'Edifício Principal', 'barracks': 'Quartel', 'stable': 'Cavalaria', 'garage': 'Oficina',
        'church': 'Igreja', 'church_f': 'Primeira Igreja', 'academy': 'Academia', 'smith': 'Ferreiro',
        'market': 'Mercado', 'wood': 'Bosque', 'stone': 'Pedreira', 'iron': 'Mina de Ferro',
        'farm': 'Fazenda', 'storage': 'Armazém', 'hide': 'Esconderijo', 'wall': 'Muralha',
        'snob': 'Nobre', 'statue': 'Estátua'
    };
    const BUILDING_ICONS = { /* ... (mantido) ... */
        'main': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/main.png', 'barracks': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/barracks.png',
        'stable': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/stable.png', 'garage': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/garage.png',
        'church': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/church.png', 'church_f': 'httpsD://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/church.png',
        'academy': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/smith.png',
        'smith': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/smith.png', 'market': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/market.png',
        'wood': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/wood.png', 'stone': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/stone.png',
        'iron': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/iron.png', 'farm': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/farm.png',
        'storage': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/storage.png', 'hide': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/hide.png',
        'wall': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/wall.png', 'snob': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/snob.png',
        'statue': 'https://dsbr.innogamescdn.com/asset/e86c7c8/graphic/buildings/statue.png'
    };
    const RECRUIT_UNITS = [ /* ... (mantido) ... */
        {id: 'spear', name: 'Lança'}, {id: 'sword', name: 'Espada'},
        {id: 'axe', name: 'Bárbaro'}, {id: 'archer', name: 'Arqueiro'},
        {id: 'spy', name: 'Explorador'}, {id: 'light', name: 'Cavalaria Leve'},
        {id: 'marcher', name: 'Arqueiro a Cavalo'}, {id: 'heavy', name: 'Cavalaria Pesada'},
        {id: 'ram', name: 'Aríete'}, {id: 'catapult', name: 'Catapulta'}
    ];

    async function loadAndDisplaySettings() {
        try {
            const settings = await window.electronAPI.getSettings();
            const serverSettingsList = document.getElementById('server-settings-list');
            const globalConcurrencySelect = document.getElementById('global-concurrency-level');

            if (!settings || !serverSettingsList || !globalConcurrencySelect) {
                console.error('Elementos de settings não encontrados.');
                return;
            }

            // 1. Carregar Config Global
            globalConcurrencySelect.value = settings.globalConcurrencyLevel || '3';

            // 2. Preparar Configs por Servidor
            serverSettingsList.innerHTML = ''; // Limpar "Carregando..."
            
            // Usamos a 'allAccounts' (que já carregamos no login) para saber quais servidores existem
            const servers = [...new Set(allAccounts.map(c => c.servidor))].filter(s => s).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
            
            if (servers.length === 0) {
                serverSettingsList.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Nenhuma conta registrada para configurar.</p>';
                return;
            }

            const defaults = settings._defaultServerSettings || { enabled: true, monitorIntervalMinutes: 5 };

            // 3. Criar HTML para cada servidor
            servers.forEach(serverName => {
                // Pega a config salva para esse servidor, ou usa o padrão
                const serverConfig = settings.serverSettings[serverName] || defaults;
                const isEnabled = serverConfig.enabled;
                const interval = serverConfig.monitorIntervalMinutes;

                const row = document.createElement('div');
                row.className = 'script-toggle-row'; // Estilo já existe no style.css
                row.innerHTML = `
                    <label style="font-weight: 600; color: var(--gold-color);">${serverName}</label>
                    <input 
                        type="number" 
                        class="server-interval-input" 
                        data-server="${serverName}" 
                        value="${interval}" 
                        min="1"
                        ${!isEnabled ? 'disabled' : ''}
                        title="Intervalo em minutos (ex: 60 = 1 hora)"
                    >
                    <label class="toggle-switch" title="Habilitar/Desabilitar atualizações para este servidor">
                        <input 
                            type="checkbox" 
                            class="server-enabled-toggle" 
                            data-server="${serverName}" 
                            ${isEnabled ? 'checked' : ''}
                        >
                        <span class="slider"></span>
                    </label>
                `;
                serverSettingsList.appendChild(row);
            });

            // 4. Adicionar lógica para habilitar/desabilitar o input de tempo
            serverSettingsList.querySelectorAll('.server-enabled-toggle').forEach(toggle => {
                toggle.addEventListener('change', (e) => {
                    const input = serverSettingsList.querySelector(`.server-interval-input[data-server="${e.target.dataset.server}"]`);
                    if (input) {
                        input.disabled = !e.target.checked;
                    }
                });
            });

        } catch (error) {
            console.error('Falha ao carregar configurações:', error);
            document.getElementById('server-settings-list').innerHTML = '<p style="text-align: center; color: var(--danger-color);">Erro ao carregar servidores.</p>';
        }
    }

    // Função loadAccountList agora será chamada pelo listener 'onAccountsLoaded'
    async function loadAccountList() {
        try {
            allAccounts = await window.electronAPI.getAccounts() || [];
            console.log(`[Renderer] ${allAccounts.length} contas recebidas do main.`);
            filterAndRender(); // Renderiza com a lista atual
        } catch (error) {
            console.error('Erro ao buscar contas:', error);
            allAccounts = [];
            filterAndRender(); // Tenta renderizar mesmo com erro (mostrará "Nenhuma conta")
        }
    }

    function generateBuildingListHTML() { /* ... (mantido) ... */
        const buildings = ['main', 'barracks', 'stable', 'garage', 'church', 'church_f', 'academy', 'smith', 'market', 'wood', 'stone', 'iron', 'farm', 'storage', 'hide', 'wall', 'snob', 'statue'];
        return buildings.map(b => `<li class="building-item" data-building-id="${b}"><img src="${BUILDING_ICONS[b]}" alt="${BUILDING_NAMES[b]}" class="building-icon"><span>${BUILDING_NAMES[b]}</span><button class="add-building-btn btn-icon" data-building-id="${b}"><i class="fas fa-plus-circle"></i></button></li>`).join('');
    }
    function updateBuildingSequenceUI(sequence) { /* ... (mantido) ... */
        if (!buildingSequenceList) return; buildingSequenceList.innerHTML = ''; if (!sequence || !Array.isArray(sequence)) return;
        sequence.forEach((item, index) => { if (typeof item !== 'string') return; const match = item.match(/_buildlink_(\w+)_(\d+)/); if (!match) return; const [_, building, level] = match; if (!BUILDING_NAMES[building] || !BUILDING_ICONS[building]) return; const li = document.createElement('li'); li.className = 'building-item'; li.draggable = true; li.dataset.buildingId = item; li.innerHTML = `<img src="${BUILDING_ICONS[building]}" alt="${BUILDING_NAMES[building]}" class="building-icon"><span>${BUILDING_NAMES[building]} (Nível ${level})</span><button class="remove-building-btn btn-icon" data-index="${index}"><i class="fas fa-times-circle"></i></button>`; buildingSequenceList.appendChild(li); });
        updateRemoveButtons();
    }
    function updateRemoveButtons() { /* ... (mantido) ... */
        if (!buildingSequenceList) return; buildingSequenceList.querySelectorAll('.remove-building-btn').forEach(btn => { btn.onclick = (e) => { e.target.closest('.building-item')?.remove(); }; });
    }
    function showBuildSequenceModal(sequence = []) { /* ... (mantido) ... */
        if (!buildSequenceModal) return; buildSequenceModal.style.display = 'flex'; availableBuildingsList.innerHTML = generateBuildingListHTML(); updateBuildingSequenceUI(sequence); loadBuildTemplates();
    }
    function showRecruitModal(settings) { /* ... (mantido) ... */
        if (!recruitModalOverlay) return; recruitModalOverlay.style.display = 'flex'; const allRecruitUnits = [ ...RECRUIT_UNITS, { id: 'knight', name: 'Paladino' } ];
        recruitOptionsList.innerHTML = allRecruitUnits.map(unit => { const isKnight = unit.id === 'knight'; const amountInputHTML = isKnight ? '' : `<div class="recruit-amount-wrapper hidden"><label for="amount-${unit.id}">Qtd:</label><input type="number" class="recruit-amount" id="amount-${unit.id}" value="1" min="0"></div>`; return `<div class="script-toggle-row"><label>${unit.name}</label><div class="recruit-controls">${amountInputHTML}<label class="toggle-switch"><input type="checkbox" class="recruit-enabled" data-unit-id="${unit.id}"><span class="slider"></span></label></div></div>`; }).join('');
        document.getElementById('max-queue-size-input').value = settings.maxQueueSize || 5;
        allRecruitUnits.forEach(unit => { const unitSettings = settings[unit.id] || { enabled: false, amount: 1 }; const checkbox = recruitOptionsList.querySelector(`.recruit-enabled[data-unit-id="${unit.id}"]`); if (checkbox) checkbox.checked = unitSettings.enabled; if (unit.id !== 'knight') { const amountInput = recruitOptionsList.querySelector(`#amount-${unit.id}`); const amountWrapper = amountInput?.closest('.recruit-amount-wrapper'); if (amountInput && amountWrapper) { amountInput.value = unitSettings.amount; if (unitSettings.enabled) amountWrapper.classList.remove('hidden'); } } });
        recruitOptionsList.querySelectorAll('.recruit-enabled').forEach(checkbox => { if (checkbox.dataset.unitId === 'knight') return; checkbox.addEventListener('change', (event) => { const wrapper = event.target.closest('.recruit-controls').querySelector('.recruit-amount-wrapper'); if (event.target.checked) wrapper.classList.remove('hidden'); else wrapper.classList.add('hidden'); }); });
        loadRecruitTemplates();
    }
    function showSellConfigModal(options = {}) { /* ... (mantido) ... */
        if (!sellConfigModal) return; document.getElementById('sell-reserve-input').value = options.reservaRecursos || 10000; document.getElementById('sell-rate-limit-input').value = options.limiteTaxa || 200; sellConfigModal.style.display = 'flex';
    }
    function showColetaModal(options = {}) { /* ... (mantido) ... */
        if (!coletaConfigModal) return; const allTroops = [{ id: 'spear', name: 'Lanceiro' }, { id: 'sword', name: 'Espadachim' }, { id: 'axe', name: 'Bárbaro' }, { id: 'archer', name: 'Arqueiro' }, { id: 'light', name: 'C. Leve' }, { id: 'marcher', name: 'A. a Cavalo' }, { id: 'heavy', name: 'C. Pesada' }, { id: 'knight', name: 'Paladino' }]; const currentEnabled = options.enabled_troops || { spear: true, sword: true, axe: true, archer: true }; coletaTroopConfigDiv.innerHTML = allTroops.map(troop => `<div class="script-toggle-row"><label>${troop.name}</label><label class="toggle-switch" title="Usar na coleta"><input type="checkbox" data-troop-id="${troop.id}" ${currentEnabled[troop.id] ? 'checked' : ''}><span class="slider"></span></label></div>`).join(''); coletaConfigModal.style.display = 'flex';
    }
    function exibirMensagemModal(mensagem) { /* ... (mantido) ... */
        const overlay = document.getElementById('custom-modal-overlay'); const messageP = document.getElementById('custom-modal-message'); if (overlay && messageP) { messageP.textContent = mensagem; overlay.style.display = 'flex'; }
    }
    function showConfirmModal(message) { /* ... (mantido) ... */
        return new Promise((resolve) => { if (!confirmModalMessage || !confirmModal) return resolve(false); confirmModalMessage.textContent = message; confirmModal.style.display = 'flex'; confirmModalOkBtn.onclick = () => { confirmModal.style.display = 'none'; resolve(true); }; confirmModalCancelBtn.onclick = () => { confirmModal.style.display = 'none'; resolve(false); }; });
    }
    async function saveBuildTemplate() { /* ... (mantido) ... */
        const name = templateNameInput?.value.trim(); if (!name) return exibirMensagemModal('Nome do modelo?'); const seq = Array.from(buildingSequenceList?.children || []).map(li => li.dataset.buildingId); if (seq.length === 0) return exibirMensagemModal('Sequência vazia.'); const res = await window.electronAPI.saveBuildTemplate(name, seq); exibirMensagemModal(res.success ? res.message : `Erro: ${res.error}`); if (res.success) { await loadBuildTemplates(); templateNameInput.value = ''; }
    }
    async function loadBuildTemplates() { /* ... (mantido) ... */
        const templates = await window.electronAPI.getBuildTemplates(); if (!loadTemplateSelect) return; const current = loadTemplateSelect.value; loadTemplateSelect.innerHTML = '<option value="">Carregar modelo...</option>'; if (templates) { for (const name in templates) { if (name !== 'Padrão') { const opt = document.createElement('option'); opt.value = name; opt.textContent = name; loadTemplateSelect.appendChild(opt); } } } loadTemplateSelect.value = current; loadTemplateSelect.dispatchEvent(new Event('change'));
    }
    async function loadSelectedTemplate() { /* ... (mantido) ... */
        const name = loadTemplateSelect?.value; if (!name) return; const tpls = await window.electronAPI.getBuildTemplates(); if (tpls[name]) { updateBuildingSequenceUI(tpls[name]); exibirMensagemModal(`"${name}" carregado!`); } else { exibirMensagemModal('Modelo não encontrado.'); }
    }
    async function saveRecruitTemplate() { /* ... (mantido) ... */
        const name = recruitTemplateNameInput?.value.trim(); if (!name) return exibirMensagemModal('Nome do modelo?'); const settings = { maxQueueSize: parseInt(document.getElementById('max-queue-size-input').value, 10) || 5 }; recruitOptionsList.querySelectorAll('.recruit-enabled').forEach(cb => { const uId = cb.dataset.unitId; const en = cb.checked; if (uId === 'knight') { settings[uId] = { enabled: en }; } else { const input = recruitOptionsList.querySelector(`#amount-${uId}`); const amt = input ? parseInt(input.value, 10) || 0 : 0; settings[uId] = { enabled: en, amount: amt }; } }); const res = await window.electronAPI.saveRecruitTemplate(name, settings); exibirMensagemModal(res.success ? `"${name}" salvo!` : `Erro: ${res.error}`); if (res.success) { await loadRecruitTemplates(); recruitTemplateNameInput.value = ''; }
    }
    async function loadRecruitTemplates() { /* ... (mantido) ... */
        const templates = await window.electronAPI.getRecruitTemplates(); if (!loadRecruitTemplateSelect) return; const current = loadRecruitTemplateSelect.value; loadRecruitTemplateSelect.innerHTML = '<option value="">Carregar Modelo...</option>'; if (templates) { for (const name in templates) { const opt = document.createElement('option'); opt.value = name; opt.textContent = name; loadRecruitTemplateSelect.appendChild(opt); } } loadRecruitTemplateSelect.value = current; loadRecruitTemplateSelect.dispatchEvent(new Event('change'));
    }
    async function loadSelectedRecruitTemplate() { /* ... (mantido) ... */
        const name = loadRecruitTemplateSelect?.value; if (!name) return; const tpls = await window.electronAPI.getRecruitTemplates(); const settings = tpls[name]; if (settings) { showRecruitModal(settings); exibirMensagemModal(`"${name}" carregado!`); } else { exibirMensagemModal('Modelo não encontrado.'); }
    }
    function formatNumberToK(num) { /* ... (mantido) ... */
        if (!num || num === 0) return '0'; num = parseInt(num.toString().replace(/\./g, '')); if (isNaN(num)) return '0'; return num >= 1000 ? (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : num.toString();
    }
    async function editarConta(contaId) { /* ... (mantido - código longo omitido para brevidade) ... */
        const conta = allAccounts.find(c => c.id === contaId); if (!conta) return; if (!conta.automation) conta.automation = {}; const allProxies = await window.electronAPI.listProxies(); const currentAccounts = allAccounts; const contaServer = conta.servidor; const availableProxiesForDropdown = allProxies.filter(proxy => { if (conta.proxy && conta.proxy.id === proxy.id) return true; const isUsedOnSameServer = (proxy.linkedAccountIds || []).some(accId => { const linkedAcc = currentAccounts.find(a => a.id === accId); return linkedAcc && linkedAcc.servidor === contaServer; }); return !isUsedOnSameServer; }); let proxyDropdownHTML = '<option value="">Selecione...</option>'; availableProxiesForDropdown.forEach(p => { const linkedCount = p.linkedAccountIds?.length || 0; proxyDropdownHTML += `<option value="${p.id}">${p.address}:${p.port} (${linkedCount}v)</option>`; }); const currentProxyInfo = conta.proxy ? `${conta.proxy.address}:${conta.proxy.port}` : 'Nenhum'; const proxyManagementHTML = `<div class="form-section-title">Proxy</div><div class="form-group"><label>Atual:</label><p style="font-weight: 500; color: var(--gold-color);">${currentProxyInfo}</p>${conta.proxy ? '<button id="remove-proxy-btn" class="btn-danger btn-sm">Remover</button>' : ''}</div><div class="form-group"><label for="assign-proxy-select">Atribuir:</label><div style="display: flex; gap: 10px;"><select id="assign-proxy-select" style="flex-grow: 1;">${proxyDropdownHTML}</select><button id="assign-proxy-btn" class="btn-primary">Atribuir</button></div></div>`; const scriptList = [{ id: 'upadorAutomatico', name: 'Upador', configurable: true, type: 'build' },{ id: 'ContinuosRecruting.user', name: 'Recrutamento', configurable: true, type: 'recruit' },{ id: 'RecrutarPaladino', name: 'Recrutar Paladino' },{ id: 'vendaAutomatica', name: 'Venda Automática', configurable: true, type: 'sell' },{ id: 'coletarRecompensaDiaria', name: 'Coletar Recompensa Diária' },{ id: 'coletaAutomatica', name: 'Coleta Automática', configurable: true, type: 'coleta' },{ id: 'liberarColeta', name: 'Liberar Coleta' },{ id: 'coletarRecompensa', name: 'Coletar Recompensa' }]; const automationTogglesHTML = scriptList.map(s => `<div class="script-toggle-row"><label>${s.name}</label><div style="display: flex; align-items: center; gap: 15px;">${s.configurable ? `<button class="btn-icon configure-script-btn" title="Configurar" data-script-type="${s.type}" data-conta-id="${contaId}"><i class="fas fa-cog"></i></button>` : ''}<label class="toggle-switch"><input type="checkbox" data-script-id="${s.id}" ${conta.automation[s.id]?.enabled ? 'checked' : ''}><span class="slider"></span></label></div></div>`).join(''); editModalContent.innerHTML = `<h2>Editar: ${conta.usuario}</h2><div class="form-section-title">Login</div><input type="text" id="edit-usuario" value="${conta.usuario}" placeholder="Usuário"><input type="password" id="edit-senha" placeholder="Nova Senha (branco=não alterar)"><input type="text" id="edit-servidor" value="${conta.servidor}" placeholder="Servidor">${proxyManagementHTML}<div class="form-section-title">Automações</div><div class="scripts-list-container">${automationTogglesHTML}</div><div class="modal-buttons"><button id="save-edit-btn" class="btn-primary">Salvar</button><button class="btn-secondary" onclick="document.getElementById('edit-modal').style.display='none'">Cancelar</button></div>`; editModal.style.display = 'flex';
        document.getElementById('save-edit-btn').addEventListener('click', async () => { const currentAcc = allAccounts.find(c => c.id === contaId); if (!currentAcc) return; const newSettings = JSON.parse(JSON.stringify(currentAcc.automation || {})); editModalContent.querySelectorAll('.scripts-list-container input[type="checkbox"]').forEach(t => { const sId = t.dataset.scriptId; if (!newSettings[sId]) newSettings[sId] = { enabled: false, options: {} }; newSettings[sId].enabled = t.checked; }); await window.electronAPI.updateAccount(conta.id, document.getElementById('edit-usuario').value, document.getElementById('edit-senha').value, document.getElementById('edit-servidor').value, newSettings); await loadAccountList(); editModal.style.display = 'none'; });
        document.getElementById('remove-proxy-btn')?.addEventListener('click', async () => { if (await showConfirmModal('Remover proxy?')) { await window.electronAPI.removeProxyFromAccount(contaId); await loadAccountList(); editModal.style.display = 'none'; exibirMensagemModal('Proxy removido!'); } });
        document.getElementById('assign-proxy-btn')?.addEventListener('click', async () => { const selId = document.getElementById('assign-proxy-select').value; if (!selId) return exibirMensagemModal('Selecione um proxy.'); const res = await window.electronAPI.assignProxyToAccount(contaId, selId); if (res.success) { await loadAccountList(); editModal.style.display = 'none'; exibirMensagemModal('Proxy atribuído!'); } else { exibirMensagemModal(res.error); } });
        editModalContent.querySelectorAll('.configure-script-btn').forEach(btn => { btn.addEventListener('click', () => { const type = btn.dataset.scriptType; const currAcc = allAccounts.find(c => c.id === btn.dataset.contaId); if (!currAcc) return; if (type === 'build') { currentBuildingAccount = currAcc; showBuildSequenceModal(currAcc.automation['upadorAutomatico']?.options?.buildSequence || []); } else if (type === 'recruit') { currentRecruitAccount = currAcc; showRecruitModal(currAcc.automation['ContinuosRecruting.user']?.options || {}); } else if (type === 'sell') { currentSellConfigAccount = currAcc; showSellConfigModal(currAcc.automation['vendaAutomatica']?.options || {}); } else if (type === 'coleta') { currentColetaConfigAccount = currAcc; showColetaModal(currAcc.automation['coletaAutomatica']?.options || {}); } }); });
    }
    function renderAllServerTables(accountsToRender) { /* ... (mantido - código longo omitido) ... */
        const currentAccounts = accountsToRender || displayedAccounts; const servidores = [...new Set(currentAccounts.map(c => c.servidor))].filter(s => s).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); if (!painelContas) return; painelContas.innerHTML = ''; const hasFilter = filterInput?.value.trim().length > 0; if (currentAccounts.length === 0 && hasFilter) { painelContas.innerHTML = '<p style="text-align:center; padding: 20px;">Nenhuma conta com filtro.</p>'; return; } if (allAccounts.length === 0) { painelContas.innerHTML = '<p style="text-align:center; padding: 20px;">Nenhuma conta registrada.</p>'; return; } const table = document.createElement('table'); const headerIcons = DATA_ORDER.map(item => `<th class="data-cell ${item === 'spear' ? 'troop-group-start' : ''}"><img src="${ICON_URLS[item]}" class="icon" title="${item}"></th>`).join(''); table.innerHTML = `<thead><tr><th class="select-account-cell"><input type="checkbox" id="select-all-checkbox" title="Selecionar Todas"></th><th class="account-cell">Conta</th><th class="points-cell">Pontos</th><th class="status-icon-cell" title="Construção"><i class="fas fa-hammer"></i></th><th class="status-icon-cell" title="Recrutamento"><i class="fas fa-chess-rook"></i></th>${headerIcons}<th class="incomings-cell" title="Ataques"><i class="fas fa-exclamation-triangle"></i></th><th id="sort-by-captcha-btn" class="captcha-cell sortable-header" title="Ordenar Captcha"><i class="fas fa-robot"></i></th><th class="status-cell">Status</th><th class="actions-cell">Ações</th></tr></thead><tbody></tbody>`; const tbody = table.querySelector('tbody'); servidores.forEach(s => { const contasS = currentAccounts.filter(c => c.servidor === s); if (contasS.length > 0) { const sr = document.createElement('tr'); sr.className = 'server-row'; sr.dataset.server = s; sr.innerHTML = `<td colspan="${DATA_ORDER.length + 9}"><span class="toggle-arrow">&#9660;</span> ${s} (${contasS.length})</td>`; tbody.appendChild(sr); renderizarContasNaTabela(tbody, contasS); } }); painelContas.appendChild(table);
    }
    function renderizarContasNaTabela(tbody, contas) { /* ... (mantido - código longo omitido) ... */
        const template = document.getElementById('account-row-template'); if (!template) return; contas.forEach(conta => { const clone = document.importNode(template.content, true); const linha = clone.querySelector('tr'); if(!linha) return; linha.id = `account-row-${conta.id}`; linha.dataset.server = conta.servidor; const cbCell = document.createElement('td'); cbCell.className = 'select-account-cell'; cbCell.innerHTML = `<input type="checkbox" class="account-checkbox" data-account-id="${conta.id}">`; linha.prepend(cbCell); linha.querySelector('.account-checkbox').checked = selectedAccounts.has(conta.id); const accCell = linha.querySelector('.account-cell'); const dName = nicksVisible ? conta.usuario : '**********'; if (accCell) accCell.innerHTML = `<a href="#" class="account-link" data-action="open-overview" data-conta-id="${conta.id}">${dName}</a>`; linha.querySelector('.points-cell').textContent = formatNumberToK(conta.pontos?.valor); const cDot = linha.querySelector('.status-icon-cell:nth-of-type(4) .status-dot'); if (cDot) cDot.className = `status-dot ${conta.buildingStatus?.construcao ? 'status-ok-dot' : 'status-inactive-dot'}`; const rDot = linha.querySelector('.status-icon-cell:nth-of-type(5) .status-dot'); if (rDot) rDot.className = `status-dot ${conta.buildingStatus?.recrutamento ? 'status-ok-dot' : 'status-inactive-dot'}`; const dataCells = linha.querySelectorAll('.data-cell'); let dIdx = 0; DATA_ORDER.forEach(item => { if (dataCells[dIdx]) { if (['wood', 'stone', 'iron'].includes(item)) dataCells[dIdx++].textContent = formatNumberToK(conta.recursos?.[item]); else if (item === 'population') { const cur = parseInt(conta.populacao?.atual || '0'); const max = parseInt(conta.populacao?.maxima || '0'); dataCells[dIdx++].textContent = formatNumberToK(max - cur); } else dataCells[dIdx++].textContent = formatNumberToK(conta.unidades?.[item]); } }); const incCell = linha.querySelector('.incomings-cell'); if(incCell) { const count = parseInt(conta.incomings || '0'); if (count > 0) { incCell.textContent = count; linha.classList.add('has-incomings'); } else { incCell.textContent = ''; linha.classList.remove('has-incomings'); } } const capCell = linha.querySelector('.captcha-cell'); if (capCell) { const icon = conta.captchaActive ? 'fa-robot status-error' : 'fa-check-circle status-ok'; const title = conta.captchaActive ? 'Captcha Ativo' : 'Sem Captcha'; capCell.innerHTML = `<i class="fas ${icon}" title="${title}"></i>`; } const statCell = linha.querySelector('.status-cell'); const sText = conta.status || '...'; const sDot = conta.captchaActive ? 'status-error-dot' : (conta.conectado ? 'status-ok-dot' : 'status-inactive-dot'); if (statCell) statCell.innerHTML = `<div><span>${sText}</span> <span class="status-dot ${sDot}"></span></div><small class="update-time">${conta.lastUpdateTime || ''}</small>`; linha.querySelectorAll('.btn-icon').forEach(btn => { if (btn) btn.dataset.contaId = conta.id; }); const startBtn = linha.querySelector('[data-action="iniciar"]'); if (startBtn && conta.isViewActive) { startBtn.innerHTML = '<i class="fas fa-stop"></i>'; startBtn.dataset.action = 'encerrar'; startBtn.title = 'Encerrar'; } tbody.appendChild(linha); });
    }
    async function executarAcao(actionButton, contaId, acao) { /* ... (mantido) ... */
        const conta = allAccounts.find(c => c.id === contaId); if (!conta) return; if (acao === 'editar-conta') return editarConta(contaId); if (acao === 'excluir-conta') { if (await showConfirmModal(`Excluir ${conta.usuario}?`)) { await window.electronAPI.removeAccount(conta.id); await loadAccountList(); } return; } if (acao === 'open-overview') return window.electronAPI.openLink(contaId, 'overview'); try { let res; switch (acao) { case 'iniciar': res = await window.electronAPI.startSession(contaId); break; case 'encerrar': res = await window.electronAPI.stopSession(contaId); break; case 'coletar': res = await window.electronAPI.collectData(contaId); break; } if (res?.conta) { const idx = allAccounts.findIndex(c => c.id === res.conta.id); if (idx > -1) Object.assign(allAccounts[idx], res.conta); filterAndRender(); } } catch (e) { exibirMensagemModal(`Erro "${acao}": ${e.message}`); }
    }
    function toggleApplicationUI(isLoggedIn) { /* ... (mantido) ... */
        if (loginAuthWrapper) loginAuthWrapper.style.display = isLoggedIn ? 'none' : 'flex'; if (appContainer) appContainer.style.display = isLoggedIn ? 'flex' : 'none'; if (appFooterBar) appFooterBar.style.display = isLoggedIn ? 'flex' : 'none';
    }
    async function handleLogin() { /* ... (mantido) ... */
        const u = document.getElementById('login-usuario')?.value, p = document.getElementById('login-senha')?.value; if (!u || !p) return exibirMensagemModal('Preencha os campos.'); try { const devIdRes = await window.electronAPI.getMachineId(); if (!devIdRes.success) throw new Error(devIdRes.error); const res = await window.electronAPI.loginRequest({ usuario: u, senha: p, deviceId: devIdRes.id }); 
        
        if (res.success && res.user) { 
            updateSubscriptionInfo(res.user); 
            toggleApplicationUI(true); 
            await loadAccountList(); 
            await loadAndDisplaySettings();
            window.electronAPI.startBackgroundCheckAfterLogin(); 
        } else { 
            throw new Error(res.message || 'Login inválido.'); 
        } 
        
    } catch (e) { exibirMensagemModal(e.message); }
    }
    async function handleUserRegistration() { /* ... (mantido) ... */
        const u = document.getElementById('register-usuario')?.value, p = document.getElementById('register-senha')?.value, pC = document.getElementById('register-senha-confirm')?.value; if (!u || !p || !pC) return exibirMensagemModal('Preencha os campos.'); if (p !== pC) return exibirMensagemModal('Senhas não coincidem.'); try { const devIdRes = await window.electronAPI.getMachineId(); if (!devIdRes.success) throw new Error(devIdRes.error || "Erro ID dispositivo."); const res = await fetch(`${PANEL_AUTH_BACKEND_URL}/api/register-user`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p, deviceId: devIdRes.id }), }); const data = await res.json(); if (data.success) { exibirMensagemModal('Usuário registrado! Aguarde ativação.'); document.querySelector('.auth-tab[data-target-panel="login-panel"]')?.click(); } else { throw new Error(data.message || 'Erro do servidor.'); } } catch (e) { exibirMensagemModal(`Erro registro: ${e.message}`); }
    }
    function updateSubscriptionInfo(userData) { /* ... (mantido) ... */
        if (loggedInUserDisplay) loggedInUserDisplay.textContent = userData.username || 'N/A'; if (subscriptionValueSpan) subscriptionValueSpan.textContent = userData.accessPlan === 'vitalicio' ? 'Vitalício' : 'Expirado';
    }
    
    function filterAndRender() { /* ... (Função filterAndRender mantida) ... */
        const term = filterInput.value.toLowerCase().trim(); displayedAccounts = term === '' ? [...allAccounts] : allAccounts.filter(c => c.usuario.toLowerCase().includes(term) || c.servidor.toLowerCase().includes(term)); renderAllServerTables();
    }

    // =================================================================
    // [NOVA FUNÇÃO]
    // =================================================================
    /**
     * Agrupa múltiplas chamadas de renderização em uma só para evitar
     * que a UI trave (debounce).
     */
    function debouncedFilterAndRender() {
        // Limpa o timer anterior, se houver
        clearTimeout(renderTimeout);
        // Define um novo timer
        renderTimeout = setTimeout(() => {
            console.log("[Renderer] Debounce timer executado. Renderizando painel...");
            filterAndRender();
        }, 300); // Espera 300ms de "calma" antes de renderizar
    }

    async function setupBulkScriptsModal() { /* ... (mantido - código longo omitido) ... */
        const scriptList = [{ id: 'upadorAutomatico', name: 'Upador', templateType: 'build' },{ id: 'ContinuosRecruting.user', name: 'Recrutamento', templateType: 'recruit' },{ id: 'RecrutarPaladino', name: 'Recrutar Paladino' },{ id: 'vendaAutomatica', name: 'Venda Automática' },{ id: 'coletarRecompensaDiaria', name: 'Coleta Diária' },{ id: 'coletaAutomatica', name: 'Coleta Auto' },{ id: 'liberarColeta', name: 'Liberar Coleta' },{ id: 'coletarRecompensa', name: 'Coleta Recompensa' }]; const buildTpls = await window.electronAPI.getBuildTemplates(); const recruitTpls = await window.electronAPI.getRecruitTemplates(); let content = ''; for (const s of scriptList) { let tplSel = ''; if (s.templateType) { const tpls = s.templateType === 'build' ? buildTpls : recruitTpls; const opts = Object.keys(tpls).map(n => `<option value="${n}">${n}</option>`).join(''); tplSel = `<div class="bulk-template-selector" style="display: none;" id="tpl-sel-${s.id.replace(/\./g,'_')}"><select data-template-for="${s.id}"><option value="none">Não alterar</option>${opts}</select></div>`; } content += `<div class="script-toggle-row"><label>${s.name}</label><select class="bulk-action-selector" data-script-id="${s.id}"><option value="keep">Manter</option><option value="enable">Ativar</option><option value="disable">Desativar</option></select>${tplSel}</div>`; } bulkScriptsList.innerHTML = content; bulkScriptsList.querySelectorAll('.bulk-action-selector').forEach(sel => { sel.addEventListener('change', (e) => { const tplDiv = document.getElementById(`tpl-sel-${e.target.dataset.scriptId.replace(/\./g,'_')}`); if (tplDiv) tplDiv.style.display = (e.target.value === 'enable') ? 'block' : 'none'; }); });
    }
    function showProxyMessage(message, type = 'success') { /* ... (mantido) ... */
        if (!proxyMessage) return; proxyMessage.textContent = message; proxyMessage.style.color = type === 'error' ? 'var(--danger-color)' : 'var(--success-color-text)'; proxyMessage.style.visibility = 'visible'; proxyMessage.style.opacity = '1'; setTimeout(() => { proxyMessage.style.opacity = '0'; proxyMessage.style.visibility = 'hidden'; }, 4000);
    }
    function updateProxyStatus(proxies) { /* ... (mantido) ... */
        let linked = 0; proxies.forEach(p => { if (p.linkedAccountIds?.length > 0) linked++; }); const total = proxies.length; document.getElementById('total-proxies').textContent = total; document.getElementById('linked-proxies').textContent = linked; document.getElementById('free-proxies').textContent = total - linked;
    }
    function showEditProxyModal(proxy) { /* ... (mantido - código longo omitido) ... */
        if (!editProxyModal) return; let links = '<p>Nenhuma.</p>'; if (proxy.linkedAccountIds?.length > 0) { links = '<ul>' + proxy.linkedAccountIds.map(id => { const acc = allAccounts.find(a => a.id === id); const name = acc ? `${acc.usuario} (${acc.servidor})` : `ID: ${id}`; return `<li class="script-toggle-row"><span>${name}</span><button class="btn-danger btn-sm unlink-account-btn" data-account-id="${id}">Desvincular</button></li>`; }).join('') + '</ul>'; } editProxyModal.innerHTML = `<div class="modal-content glass-panel"><h2>Editar: ${proxy.address}</h2><input type="hidden" id="edit-proxy-id" value="${proxy.id}"><div class="form-group"><label>IP</label><input type="text" id="edit-proxy-address" value="${proxy.address}"></div><div class="form-group"><label>Porta</label><input type="text" id="edit-proxy-port" value="${proxy.port}"></div><div class="form-group"><label>Usuário</label><input type="text" id="edit-proxy-user" value="${proxy.user || ''}"></div><div class="form-group"><label>Senha</label><input type="password" id="edit-proxy-pass" value="${proxy.pass || ''}"></div><div class="form-section-title">Contas Vinculadas</div>${links}<div class="modal-buttons" style="margin-top: 20px;"><button id="save-proxy-edit-btn" class="btn-primary">Salvar</button><button id="cancel-proxy-edit-btn" class="btn-secondary">Cancelar</button></div></div>`; editProxyModal.style.display = 'flex';
    }

    // --- Listeners de Eventos Globais ---
    document.body.addEventListener('click', (event) => { /* ... (Password toggle mantido) ... */
        const toggleIcon = event.target.closest('.password-toggle-icon'); if (toggleIcon) { const targetId = toggleIcon.dataset.target; const passInput = document.getElementById(targetId); const icon = toggleIcon.querySelector('i'); if (passInput && icon) { if (passInput.type === 'password') { passInput.type = 'text'; icon.classList.replace('fa-eye', 'fa-eye-slash'); } else { passInput.type = 'password'; icon.classList.replace('fa-eye-slash', 'fa-eye'); } } } });
    bulkRegistrationForm?.addEventListener('submit', async (e) => { /* ... (mantido) ... */
        e.preventDefault(); const msgEl = document.getElementById('bulk-registration-message'); const txt = document.getElementById('bulk-accounts-input').value; msgEl.textContent = 'Processando...'; msgEl.style.visibility = 'visible'; const accs = txt.trim().split('\n').map(l => { const [s, u, p] = l.split(','); return { servidor: s?.trim(), usuario: u?.trim(), senha: p?.trim() }; }).filter(a => a.servidor && a.usuario && a.senha); if (accs.length === 0) { msgEl.textContent = 'Formato inválido. Use: servidor,usuario,senha'; return; } const res = await window.electronAPI.addMultipleAccounts({ accounts: accs, useProxy: document.getElementById('bulk-use-proxy-checkbox').checked }); msgEl.innerHTML = res.message.replace(/\n/g, '<br>'); if(res.success) { await loadAccountList(); document.getElementById('bulk-accounts-input').value = ''; } });
    document.addEventListener('keydown', (e) => { /* ... (F12 e Enter no modal mantido) ... */
        if (e.key === 'F12') window.electronAPI.toggleDevTools(); if (e.key === 'Enter' && document.getElementById('custom-modal-overlay')?.style.display === 'flex') document.getElementById('custom-modal-ok-btn')?.click(); });
    document.getElementById('minimize-btn')?.addEventListener('click', () => window.electronAPI.minimizeWindow());
    document.getElementById('maximize-btn')?.addEventListener('click', () => window.electronAPI.maximizeWindow());
    document.getElementById('close-btn')?.addEventListener('click', () => window.electronAPI.closeWindow());
    document.getElementById('custom-modal-ok-btn')?.addEventListener('click', () => { document.getElementById('custom-modal-overlay').style.display = 'none'; });
    loginForm?.addEventListener('submit', (e) => { e.preventDefault(); handleLogin(); });
    userRegisterForm?.addEventListener('submit', (e) => { e.preventDefault(); handleUserRegistration(); });
    logoutBtnApp?.addEventListener('click', () => toggleApplicationUI(false));
    painelContas?.addEventListener('click', (event) => { /* ... (Toggle servidor, botões de ação, sort captcha mantido) ... */
        const target = event.target; const serverRow = target.closest('.server-row'); const actionButton = target.closest('[data-action]'); const captchaSortBtn = target.closest('#sort-by-captcha-btn'); if (captchaSortBtn) { captchaSortDirection = captchaSortDirection === 'desc' ? 'asc' : 'desc'; displayedAccounts.sort((a, b) => { const aV = a.captchaActive ? 1 : 0; const bV = b.captchaActive ? 1 : 0; return captchaSortDirection === 'desc' ? bV - aV : aV - bV; }); renderAllServerTables(); return; } if (serverRow) { serverRow.classList.toggle('collapsed'); const isCollapsed = serverRow.classList.contains('collapsed'); document.querySelectorAll(`.account-row[data-server="${serverRow.dataset.server}"]`).forEach(row => { row.style.display = isCollapsed ? 'none' : '' }); } else if (actionButton) { event.preventDefault(); executarAcao(actionButton, actionButton.dataset.contaId, actionButton.dataset.action); } });
    painelContas?.addEventListener('change', (event) => { /* ... (Seleção de contas mantido) ... */
        const target = event.target; if (target.matches('.account-checkbox')) { if (target.checked) selectedAccounts.add(target.dataset.accountId); else selectedAccounts.delete(target.dataset.accountId); } else if (target.matches('#select-all-checkbox')) { const isChecked = target.checked; document.querySelectorAll('.account-checkbox').forEach(cb => { cb.checked = isChecked; if (isChecked) selectedAccounts.add(cb.dataset.accountId); else selectedAccounts.delete(cb.dataset.accountId); }); } });
    bulkDeleteBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        if (selectedAccounts.size === 0) return; if (await showConfirmModal(`Excluir ${selectedAccounts.size} conta(s)?`)) { const res = await window.electronAPI.removeMultipleAccounts(Array.from(selectedAccounts)); exibirMensagemModal(res.message); selectedAccounts.clear(); await loadAccountList(); } });
    bulkEditScriptsBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        if (selectedAccounts.size === 0) return exibirMensagemModal('Selecione contas.'); await setupBulkScriptsModal(); bulkScriptsModal.style.display = 'flex'; });
    cancelBulkScriptsBtn?.addEventListener('click', () => { bulkScriptsModal.style.display = 'none'; });
    saveBulkScriptsBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        const settings = {}; bulkScriptsList.querySelectorAll('.bulk-action-selector').forEach(sel => { const sId = sel.dataset.scriptId; const act = sel.value; if (act !== 'keep') { settings[sId] = { action: act }; const tplSel = bulkScriptsList.querySelector(`select[data-template-for="${sId}"]`); if (tplSel && tplSel.value !== 'none') settings[sId].template = tplSel.value; } }); if (Object.keys(settings).length === 0) return exibirMensagemModal('Nenhuma alteração selecionada.'); const res = await window.electronAPI.bulkEditAutomation(Array.from(selectedAccounts), settings); exibirMensagemModal(res.message); if (res.success) { bulkScriptsModal.style.display = 'none'; await loadAccountList(); } });
    
    filterInput?.addEventListener('input', filterAndRender); // Esta chamada é OK, não precisa de debounce
    
    toggleNicksBtn?.addEventListener('click', () => { /* ... (mantido) ... */
        nicksVisible = !nicksVisible; toggleNicksBtn.querySelector('i').className = nicksVisible ? 'fas fa-eye' : 'fas fa-eye-slash'; renderAllServerTables(); });
    
    tabsContainer?.addEventListener('click', (event) => { /* ... (Troca de abas mantido) ... */
        const tab = event.target.closest('.tab-button'); if (!tab) return; 
        document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active')); 
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active')); 
        tab.classList.add('active'); 
        document.getElementById(tab.dataset.tab).classList.add('active');
        
        if (tab.dataset.tab === 'configuracoes-tab') {
            loadAndDisplaySettings(); 
        }
    });

    authTabsContainer?.addEventListener('click', (event) => { /* ... (Troca abas auth mantido) ... */
        const tab = event.target.closest('.auth-tab'); if (!tab) return; document.querySelectorAll('.auth-tab').forEach(b => b.classList.remove('active')); document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active')); tab.classList.add('active'); document.getElementById(tab.dataset.targetPanel).classList.add('active'); });
    gameRegistrationForm?.addEventListener('submit', async (e) => { /* ... (mantido) ... */
        e.preventDefault(); const u = document.getElementById('register-game-usuario')?.value, p = document.getElementById('register-game-senha')?.value, s = document.getElementById('register-game-servidor')?.value; if (!u || !p || !s) return exibirMensagemModal("Preencha campos."); try { const useP = useProxyCheckbox?.checked; let res = useP ? await window.electronAPI.addAccount({ usuario: u, senha: p, servidor: s }) : await window.electronAPI.addAccountWithoutProxy({ usuario: u, senha: p, servidor: s }); exibirMensagemModal(res.message || res.error); if (res.success) { gameRegistrationForm.reset(); await loadAccountList(); } } catch (e) { exibirMensagemModal(`Erro fatal: ${e.message}`); } });
    openBulkRegisterModalBtn?.addEventListener('click', () => { if(bulkRegisterModalOverlay) bulkRegisterModalOverlay.style.display = 'flex'; });
    bulkRegisterModalCloseBtn?.addEventListener('click', () => { if(bulkRegisterModalOverlay) bulkRegisterModalOverlay.style.display = 'none'; });
    
    settingsForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
            // 1. Pega o nível de concorrência global
            const newGlobalConcurrency = document.getElementById('global-concurrency-level').value;
            const newServerSettings = {};
            
            const serverRows = document.querySelectorAll('#server-settings-list .script-toggle-row');
            
            // 2. Monta o objeto de configurações de cada servidor
            serverRows.forEach(row => {
                const toggle = row.querySelector('.server-enabled-toggle');
                const input = row.querySelector('.server-interval-input');
                
                if (toggle && input) {
                    const serverName = toggle.dataset.server;
                    const isEnabled = toggle.checked;
                    const interval = parseInt(input.value, 10);
                    
                    if (!serverName) return;

                    newServerSettings[serverName] = {
                        enabled: isEnabled,
                        monitorIntervalMinutes: (isNaN(interval) || interval < 1) ? 5 : interval // Padrão de 5 min se inválido
                    };
                }
            });

            // 3. Pega as configurações padrão atuais para não perdê-las
            const currentSettings = await window.electronAPI.getSettings();
            const defaults = currentSettings._defaultServerSettings;

            const settingsToSave = {
                globalConcurrencyLevel: parseInt(newGlobalConcurrency, 10) || 3,
                serverSettings: newServerSettings,
                _defaultServerSettings: defaults // Mantém o padrão que veio do main.js
            };

            // 4. Envia a nova estrutura para o main.js
            const res = await window.electronAPI.saveSettings(settingsToSave);
            exibirMensagemModal(res.success ? "Configurações salvas!" : res.message);

        } catch (error) {
            console.error('Erro ao salvar configurações:', error);
            exibirMensagemModal(`Erro fatal ao salvar: ${error.message}`);
        }
    });

    saveProxyBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        const txt = proxyInput?.value.trim(); if(!txt) return showProxyMessage('Nada para salvar.', 'error'); const arr = txt.split('\n').map(p => p.trim().split(':')); const res = await window.electronAPI.saveProxies(arr); showProxyMessage(res.message, res.success ? 'success' : 'error'); if(res.success) proxyInput.value = ''; listProxiesBtn.click(); });
    listProxiesBtn?.addEventListener('click', async () => { /* ... (mantido - código longo omitido) ... */
        const proxies = await window.electronAPI.listProxies(); if(!availableProxiesList) return; availableProxiesList.innerHTML = ''; if(proxies.length === 0) { availableProxiesList.innerHTML = '<li>Nenhuma proxy.</li>'; } else { proxies.forEach(p => { const li = document.createElement('li'); li.className = 'script-toggle-row'; const count = p.linkedAccountIds?.length || 0; const linked = count > 0; const statTxt = linked ? `Vinculada (${count})` : 'Livre'; const statColor = linked ? 'var(--warning-color)' : 'var(--success-color-text)'; let links = ''; if (linked) { const names = p.linkedAccountIds.map(id => { const acc = allAccounts.find(a => a.id === id); return acc ? acc.usuario : '?'; }).join(', '); links = `<small style="display: block; color: var(--text-secondary); margin-top: 4px;">Contas: ${names}</small>`; } li.innerHTML = `<div style="flex-grow: 1; display: flex; flex-direction: column; align-items: flex-start;"><span>${p.address}:${p.port} - <span style="font-weight: bold; color: ${statColor};">${statTxt}</span></span>${links}</div><div><button class="btn-icon" data-action="edit-proxy" data-proxy-id="${p.id}" title="Editar"><i class="fas fa-pencil-alt"></i></button><button class="btn-icon btn-danger" data-action="delete-proxy" data-proxy-id="${p.id}" title="Excluir"><i class="fas fa-trash"></i></button></div>`; availableProxiesList.appendChild(li); }); } updateProxyStatus(proxies);
    });
    availableProxiesList?.addEventListener('click', async (e) => { /* ... (mantido) ... */
        const btn = e.target.closest('button[data-action]'); if (!btn) return; const id = btn.dataset.proxyId; if (btn.dataset.action === 'edit-proxy') { const proxies = await window.electronAPI.listProxies(); const p = proxies.find(px => px.id == id); if(p) showEditProxyModal(p); } else if (btn.dataset.action === 'delete-proxy') { if (await showConfirmModal(`Excluir proxy?`)) { const res = await window.electronAPI.deleteProxyAndAccount(id); showProxyMessage(res.message, res.success ? 'success' : 'error'); listProxiesBtn.click(); } } });
    editProxyModal?.addEventListener('click', async (e) => { /* ... (mantido) ... */
        const unlinkBtn = e.target.closest('.unlink-account-btn'); const saveBtn = e.target.closest('#save-proxy-edit-btn'); const cancelBtn = e.target.closest('#cancel-proxy-edit-btn'); if (unlinkBtn) { const accId = unlinkBtn.dataset.accountId; const acc = allAccounts.find(a => a.id === accId); if (await showConfirmModal(`Desvincular "${acc.usuario}"?`)) { const res = await window.electronAPI.removeProxyFromAccount(accId); if (res.success) { exibirMensagemModal('Desvinculado!'); await loadAccountList(); listProxiesBtn.click(); const updId = document.getElementById('edit-proxy-id').value; const proxies = await window.electronAPI.listProxies(); const updP = proxies.find(p => p.id == updId); if (updP) showEditProxyModal(updP); else editProxyModal.style.display = 'none'; } else { exibirMensagemModal(`Erro: ${res ? res.message : '?'}`); } } } else if (saveBtn) { const data = { id: document.getElementById('edit-proxy-id').value, address: document.getElementById('edit-proxy-address').value, port: document.getElementById('edit-proxy-port').value, user: document.getElementById('edit-proxy-user').value, pass: document.getElementById('edit-proxy-pass').value, }; const res = await window.electronAPI.editProxy(data); showProxyMessage(res.message, res.success ? 'success' : 'error'); if (res.success) { editProxyModal.style.display = 'none'; listProxiesBtn.click(); await loadAccountList(); } } else if (cancelBtn) { editProxyModal.style.display = 'none'; } });
    document.getElementById('bulk-delete-proxies-btn')?.addEventListener('click', async () => { /* ... (mantido) ... */
        if (await showConfirmModal('EXCLUIR TODOS proxies? Contas vinculadas perderão o proxy.')) { const res = await window.electronAPI.deleteAllProxies(); showProxyMessage(res.message, res.success ? 'success' : 'error'); if (res.success) { listProxiesBtn.click(); await loadAccountList(); } } });
    if (closeBuildModalBtn) closeBuildModalBtn.addEventListener('click', () => { buildSequenceModal.style.display = 'none'; });
    if (saveBuildSequenceBtn) saveBuildSequenceBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        if (!currentBuildingAccount) return; const seq = Array.from(buildingSequenceList.children).map(li => li.dataset.buildingId); const res = await window.electronAPI.saveBuildSequence(currentBuildingAccount.id, seq); exibirMensagemModal(res.message); if (res.success) { const acc = allAccounts.find(c => c.id === currentBuildingAccount.id); if (acc) { if (!acc.automation['upadorAutomatico']) acc.automation['upadorAutomatico'] = { options: {} }; acc.automation['upadorAutomatico'].options.buildSequence = seq; } } buildSequenceModal.style.display = 'none'; });
    if (deleteTemplateBtn) deleteTemplateBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        const name = loadTemplateSelect.value; if (!name) return; if (await showConfirmModal(`Excluir modelo "${name}"?`)) { const res = await window.electronAPI.deleteBuildTemplate(name); exibirMensagemModal(res.message); if (res.success) await loadBuildTemplates(); } });
    loadTemplateSelect?.addEventListener('change', () => { /* ... (mantido) ... */
        const hasSel = loadTemplateSelect.value !== ''; if (loadSelectedTemplateBtn) loadSelectedTemplateBtn.disabled = !hasSel; if (deleteTemplateBtn) deleteTemplateBtn.disabled = !hasSel; });
    if (clearSequenceBtn) clearSequenceBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        if (await showConfirmModal('Limpar sequência atual?')) updateBuildingSequenceUI([]); });
    if (openImportModalBtn) openImportModalBtn.addEventListener('click', () => { if (importSequenceModal) importSequenceModal.style.display = 'flex'; });
    if (closeImportModalBtn) closeImportModalBtn.addEventListener('click', () => { if (importSequenceModal) importSequenceModal.style.display = 'none'; });
    if (saveImportedSequenceBtn) saveImportedSequenceBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        const name = document.getElementById('import-template-name').value.trim(); const txt = document.getElementById('import-sequence-text').value.trim(); if (!name) return exibirMensagemModal('Nomeie o modelo.'); if (!txt) return exibirMensagemModal('Cole a sequência.'); const res = await window.electronAPI.saveBuildTemplateFromText(name, txt); exibirMensagemModal(res.message); if (res.success) { await loadBuildTemplates(); document.getElementById('import-template-name').value = ''; document.getElementById('import-sequence-text').value = ''; if (importSequenceModal) importSequenceModal.style.display = 'none'; } });
    if (saveTemplateBtn) saveTemplateBtn.addEventListener('click', saveBuildTemplate);
    if (loadSelectedTemplateBtn) loadSelectedTemplateBtn.addEventListener('click', loadSelectedTemplate);
    if (loadDefaultTemplateBtn) loadDefaultTemplateBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        const tpls = await window.electronAPI.getBuildTemplates(); const defSeq = tpls['Padrão']; if (!defSeq) return exibirMensagemModal('Modelo "Padrão" não encontrado!'); updateBuildingSequenceUI(defSeq); exibirMensagemModal('Padrão carregado!'); });
    if (closeRecruitModalBtn) closeRecruitModalBtn.addEventListener('click', () => { recruitModalOverlay.style.display = 'none'; });
    if (saveRecruitSettingsBtn) saveRecruitSettingsBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        if (!currentRecruitAccount) return; const settings = { maxQueueSize: parseInt(document.getElementById('max-queue-size-input').value, 10) || 5 }; recruitOptionsList.querySelectorAll('.recruit-enabled').forEach(cb => { const uId = cb.dataset.unitId; const en = cb.checked; if (uId === 'knight') { settings[uId] = { enabled: en }; } else { const input = recruitOptionsList.querySelector(`#amount-${uId}`); const amt = input ? parseInt(input.value, 10) || 0 : 0; settings[uId] = { enabled: en, amount: amt }; } }); const res = await window.electronAPI.saveRecruitSettings(currentRecruitAccount.id, settings); exibirMensagemModal(res.message); if (res.success) { const acc = allAccounts.find(c => c.id === currentRecruitAccount.id); if (acc) { if (!acc.automation['ContinuosRecruting.user']) acc.automation['ContinuosRecruting.user'] = { options: {} }; acc.automation['ContinuosRecruting.user'].options = settings; } } recruitModalOverlay.style.display = 'none'; });
    if (saveRecruitTemplateBtn) saveRecruitTemplateBtn.addEventListener('click', saveRecruitTemplate);
    if (loadSelectedRecruitTemplateBtn) loadSelectedRecruitTemplateBtn.addEventListener('click', loadSelectedRecruitTemplate);
    if (deleteRecruitTemplateBtn) deleteRecruitTemplateBtn.addEventListener('click', async () => { /* ... (mantido) ... */
        const name = loadRecruitTemplateSelect.value; if (!name) return; if (await showConfirmModal(`Excluir modelo rec "${name}"?`)) { const res = await window.electronAPI.deleteRecruitTemplate(name); exibirMensagemModal(res.message); if (res.success) await loadRecruitTemplates(); } });
    loadRecruitTemplateSelect?.addEventListener('change', () => { /* ... (mantido) ... */
        const hasSel = loadRecruitTemplateSelect.value !== ''; if (loadSelectedRecruitTemplateBtn) loadSelectedRecruitTemplateBtn.disabled = !hasSel; if (deleteRecruitTemplateBtn) deleteRecruitTemplateBtn.disabled = !hasSel; });
    saveSellConfigBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        if (!currentSellConfigAccount) return; const acc = allAccounts.find(c => c.id === currentSellConfigAccount.id); if (!acc) return; const opts = { reservaRecursos: parseInt(document.getElementById('sell-reserve-input').value, 10), limiteTaxa: parseInt(document.getElementById('sell-rate-limit-input').value, 10) }; if (!acc.automation['vendaAutomatica']) acc.automation['vendaAutomatica'] = { enabled: false, options: {} }; acc.automation['vendaAutomatica'].options = opts; await window.electronAPI.updateAccount(acc.id, acc.usuario, '', acc.servidor, acc.automation); exibirMensagemModal('Venda salva!'); sellConfigModal.style.display = 'none'; currentSellConfigAccount = null; });
    cancelSellConfigBtn?.addEventListener('click', () => { /* ... (mantido) ... */
        sellConfigModal.style.display = 'none'; currentSellConfigAccount = null; });
    saveColetaConfigBtn?.addEventListener('click', async () => { /* ... (mantido) ... */
        if (!currentColetaConfigAccount) return; const enabled_troops = {}; coletaTroopConfigDiv.querySelectorAll('.script-toggle-row input[type="checkbox"]').forEach(cb => { enabled_troops[cb.dataset.troopId] = cb.checked; }); const newSettings = { enabled_troops, troops_to_keep: {} }; const res = await window.electronAPI.saveColetaSettings(currentColetaConfigAccount.id, newSettings); if (res.success) { exibirMensagemModal('Coleta salva!'); coletaConfigModal.style.display = 'none'; const acc = allAccounts.find(c => c.id === currentColetaConfigAccount.id); if (acc) { if (!acc.automation['coletaAutomatica']) acc.automation['coletaAutomatica'] = { options: {} }; acc.automation['coletaAutomatica'].options = newSettings; } } else { exibirMensagemModal(`Erro: ${res.message}`); } });
    cancelColetaConfigBtn?.addEventListener('click', () => { /* ... (mantido) ... */
        coletaConfigModal.style.display = 'none'; });

    // --- Listeners da API Electron ---
    if (window.electronAPI) {

        // =================================================================
        // [LISTENER ATUALIZADO]
        // =================================================================
        window.electronAPI.onAccountStatusUpdated((updatedAccount) => {
            const index = allAccounts.findIndex(c => c.id === updatedAccount.id); 
            if (index > -1) {
                Object.assign(allAccounts[index], updatedAccount); // Atualiza os dados na lista
            } else {
                allAccounts.push(updatedAccount); // Adiciona se for nova
            }
            
            // Se o painel estiver visível, chama a renderização "debounced"
            if (document.querySelector('.tab-button.active')?.dataset.tab === 'painel-tab') {
                debouncedFilterAndRender(); // <-- MUDANÇA AQUI
            }
        });

        window.electronAPI.getAppVersion().then(v => { document.getElementById('app-version-display').textContent = `v${v}`; });
        window.electronAPI.onExpiryWarning(({ user }) => { /* ... (mantido) ... */
            if (!user || user.accessPlan === 'vitalicio' || !user.expiryDate) return; const expiry = new Date(user.expiryDate), today = new Date(); const days = Math.ceil((expiry.getTime() - today.getTime()) / (1000*3600*24)); const WARN = 7; if (days <= WARN) { if (days > 0) { expiryWarningTitle.textContent = 'Aviso Assinatura'; expiryWarningMessage.textContent = `Expira em ${days} dia(s). Renove.`; expiryWarningModalContent.className = 'modal-content glass-panel expiring-soon'; } else { expiryWarningTitle.textContent = 'Assinatura Expirada'; expiryWarningMessage.textContent = 'Expirou. Renove seu plano.'; expiryWarningModalContent.className = 'modal-content glass-panel expired'; } if (expiryWarningModal) expiryWarningModal.style.display = 'flex'; } });
    }
    if (expiryWarningOkBtn) expiryWarningOkBtn.addEventListener('click', () => { if (expiryWarningModal) expiryWarningModal.style.display = 'none'; });
    availableBuildingsList?.addEventListener('click', (e) => { /* ... (Add building mantido) ... */
        const btn = e.target.closest('.add-building-btn'); if (btn) { const bId = btn.dataset.buildingId; const current = Array.from(buildingSequenceList.children).map(li => li.dataset.buildingId); const nextLvl = (current.filter(item => item.includes(`_${bId}_`)).length) + 1; const nId = `main_buildlink_${bId}_${nextLvl}`; const li = document.createElement('li'); li.className = 'building-item'; li.draggable = true; li.dataset.buildingId = nId; li.innerHTML = `<img src="${BUILDING_ICONS[bId]}" alt="${BUILDING_NAMES[bId]}" class="building-icon"><span>${BUILDING_NAMES[bId]} (Nível ${nextLvl})</span><button class="remove-building-btn btn-icon"><i class="fas fa-times-circle"></i></button>`; buildingSequenceList.appendChild(li); updateRemoveButtons(); } });
    if (buildingSequenceList) new Sortable(buildingSequenceList, { animation: 150, ghostClass: 'blue-background-class' });

    // --- Inicialização da UI ---
    toggleApplicationUI(false); // Esconde app, mostra login
    // await loadAccountList(); // <-- REMOVIDO DAQUI
    // await loadAndDisplaySettings(); // <-- REMOVIDO DAQUI (agora é chamado no handleLogin)

}); // Fim do DOMContentLoaded


// =================================================================
// [NOVO LISTENER ADICIONADO FORA DO DOMContentLoaded]
// Espera o sinal do main antes de carregar as contas na UI.
// =================================================================
window.electronAPI.onAccountsLoaded(() => {
    console.log('[Renderer] Sinal "accounts-loaded" recebido. Carregando lista de contas...');
    // Agora sim, chama a função para buscar e renderizar as contas
    loadAccountList();
});