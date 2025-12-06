// PaineTitan/scripts/coletaAutomatica.js (VERSÃO ATUALIZADA COM PARSER DE TEXTO)
(async function () {
    'use strict';

    const config = __COLETA_CONFIG__;

    const defaultConfig = {
        enabled: false,
        enabled_troops: {
            spear: true, sword: true, axe: true, archer: true,
            light: false, marcher: false, heavy: false, knight: false
        }
    };
    const finalConfig = { ...defaultConfig, ...config };

    if (!finalConfig.enabled) {
        return { success: false, message: 'Coleta automática desabilitada.' };
    }

    const scavangesWeight = [15, 6, 3, 2];
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // =================================================================
    // [NOVA FUNÇÃO HELPER] Interpreta os timers do jogo
    // =================================================================
    /**
     * Converte um texto de timer do jogo (contagem regressiva) em um timestamp.
     * @param {string} timeString - Ex: "0:33:43" ou "33:43"
     * @returns {number|null} - Timestamp em milissegundos ou null.
     */
    function parseGameTime(timeString) {
        try {
            timeString = timeString.trim();
            // Formato: Countdown (ex: "0:33:43" ou "33:43")
            if (timeString.includes(':') && !timeString.includes('às')) {
                const parts = timeString.split(':').map(Number);
                let seconds = 0, minutes = 0, hours = 0;

                if (parts.length === 2) { // M:S
                    minutes = parts[0];
                    seconds = parts[1];
                } else if (parts.length === 3) { // H:M:S
                    hours = parts[0];
                    minutes = parts[1];
                    seconds = parts[2];
                } else {
                    return null; // Formato desconhecido
                }
                
                const totalMilliseconds = (hours * 3600 + minutes * 60 + seconds) * 1000;
                // Adiciona uma pequena margem de 1s para garantir
                return Date.now() + totalMilliseconds + 1000; 
            }
            return null; // Formato não reconhecido
        } catch(e) {
            console.error('[Coleta] Erro ao parsear timer:', timeString, e);
            return null;
        }
    }
    // =================================================================

    function getBlockedScavanges() { return document.querySelectorAll(".unlock-button").length; };
    function getAvailableScavanges() { return document.querySelectorAll(".free_send_button"); };
    function getScavangeWeight() {
        const b = getBlockedScavanges();
        let w = scavangesWeight.slice(0, 4 - b);
        return w.reduce((a, b) => a + b, 0);
    };
    function getAvailableTroops() {
        let r = [];
        document.querySelectorAll(".units-entry-all").forEach(t => {
            const u = t.getAttribute("data-unit");
            if (finalConfig.enabled_troops[u]) {
                const a = parseInt(t.innerText.replace(/[.()]/g, ''));
                if (a > 0) r.push({ unit: u, quantity: a });
            }
        });
        return r;
    };
    function calculateScavangeTroops(sW, t) {
        const tW = getScavangeWeight();
        const r = [];
        for (const tr of t) {
            const ts = Math.floor((tr.quantity * sW) / tW);
            if (ts > 0) r.push({ unit: tr.unit, quantityToSend: ts });
        }
        return r;
    };
    function sendScavange(w, t, e) {
        const ts = calculateScavangeTroops(w, t);
        if (ts.length === 0) return;
        ts.forEach(tr => {
            const i = document.querySelector(`input.unitsInput[name=${tr.unit}]`);
            if (i) {
                i.value = tr.quantityToSend.toString();
                i.dispatchEvent(new Event('change', { 'bubbles': true }));
            }
        });
        e.click();
    };

    /**
     * [FUNÇÃO ATUALIZADA] Encontra o timestamp de conclusão da última coleta.
     */
    function getLatestScavengeTime() {
        let latestTime = 0; // Use 0, não null, para Math.max
        
        // [NOVA LÓGICA] Usa o seletor fornecido: span.return-countdown
        const countdowns = document.querySelectorAll('span.return-countdown');
        console.log(`[Coleta Automática] Encontrados ${countdowns.length} timers de coleta.`);

        countdowns.forEach(span => {
            const timeString = span.textContent; // ex: "0:33:43"
            const timestamp = parseGameTime(timeString); // Usa o novo helper
            
            if (timestamp && timestamp > latestTime) {
                latestTime = timestamp;
            }
        });
        return latestTime > 0 ? latestTime : null;
    }

    try {
        const troops = getAvailableTroops();
        let message = '';
        let sentTroops = false;

        if (troops.length === 0) {
            message = "Nenhuma tropa configurada ou disponível para coleta.";
        } else {
            const availableScavanges = getAvailableScavanges();
            const scavangesUnlocked = 4 - getBlockedScavanges();

            if (availableScavanges.length >= scavangesUnlocked) {
                message = `Iniciando coleta proporcional em ${availableScavanges.length} grupo(s).`;
                console.log(`[Coleta Automática] ${message}`);
                for (let i = 0; i < availableScavanges.length; i++) {
                    setTimeout(() => sendScavange(scavangesWeight[i], troops, availableScavanges[i]), 300 + (500 * i));
                }
                sentTroops = true;
            } else {
                message = `Aguardando todos os ${scavangesUnlocked} grupos de coleta estarem livres.`;
                console.log(`[Coleta Automática] ${message}`);
            }
        }
        
        if (sentTroops) {
            await sleep(2000); // Espera a UI atualizar antes de ler o timer
        }

        // [LÓGICA DE TIMER ATUALIZADA]
        const completionTime = getLatestScavengeTime();
        if (completionTime) {
            console.log(`[Coleta Automática]: Próxima coleta retorna em: ${new Date(completionTime).toLocaleTimeString()}`);
        }
        
        return { 
            success: true, 
            message: message,
            completionTime: completionTime // Retorna o timer para o puppeteer_handler
        };

    } catch (error) {
        console.error('[Coleta Automática] Erro inesperado:', error);
        return { success: false, message: `Erro no script de coleta: ${error.message}` };
    }
})();