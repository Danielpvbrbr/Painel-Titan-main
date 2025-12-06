// PaineTitan/scripts/ContinuosRecruting.user.js (VERSÃO ATUALIZADA COM PARSER DE TEXTO)
(async function() {
    'use strict';
    console.log('[ContinuousRecruting]: Script de recrutamento iniciado.');

    const recruitOptions = __RECRUIT_OPTIONS__;

    if (!recruitOptions || Object.keys(recruitOptions).length === 0) {
        console.log('[ContinuousRecruting]: Nenhuma configuração de recrutamento válida foi fornecida.');
        return { success: false, message: 'Nenhuma configuração de recrutamento encontrada.' };
    }

    // =================================================================
    // [NOVA FUNÇÃO HELPER] Interpreta os timers do jogo
    // =================================================================
    /**
     * Converte um texto de timer do jogo (absoluto) em um timestamp.
     * @param {string} timeString - Ex: "hoje às 17:31:27" ou "amanhã às 08:00:00"
     * @returns {number|null} - Timestamp em milissegundos ou null.
     */
    function parseGameTime(timeString) {
        try {
            timeString = timeString.trim();
            // Formato: Absoluto (ex: "hoje às 19:44:33" ou "amanhã às 08:00:00")
            if (timeString.includes('às')) {
                const timeMatch = timeString.match(/(\d{1,2}:\d{2}:\d{2})/);
                if (!timeMatch) return null;

                const timeParts = timeMatch[1].split(':').map(Number);
                const targetTime = new Date();
                targetTime.setHours(timeParts[0], timeParts[1], timeParts[2], 0);

                if (timeString.includes('amanhã')) {
                    targetTime.setDate(targetTime.getDate() + 1);
                }
                
                const dateMatch = timeString.match(/em (\d{1,2})\.(\d{1,2})\./);
                if (dateMatch) {
                    targetTime.setDate(parseInt(dateMatch[1], 10));
                    targetTime.setMonth(parseInt(dateMatch[2], 10) - 1); // JS month é 0-indexed
                }

                return targetTime.getTime();
            }
            return null; // Formato não reconhecido
        } catch(e) {
            console.error('[Recrutamento] Erro ao parsear timer:', timeString, e);
            return null;
        }
    }
    // =================================================================

    function fillRecruitInput(unitName) {
        const unitSettings = recruitOptions[unitName];
        if (unitSettings && unitSettings.enabled && unitSettings.amount > 0) {
            const inputField = document.querySelector(`input[name=${unitName}]`);
            if (inputField && !inputField.closest('tr')?.classList.contains('hidden')) {
                inputField.value = unitSettings.amount;
                console.log(`[ContinuousRecruting]: Preenchendo ${unitSettings.amount} para ${unitName}.`);
                return true;
            }
        }
        return false;
    }

    /**
     * [FUNÇÃO ATUALIZADA] Encontra o timestamp de conclusão da última unidade na fila.
     */
    function getLatestQueueTime() {
        let latestTime = 0; // Use 0
        
        // [NOVA LÓGICA] Encontra o texto do timer dentro das células
        // 1. Pega a última célula da última linha da fila de espera
        // 2. Pega a última célula da linha "em treinamento" (lit)
        const timeCells = document.querySelectorAll(
            'tbody[id^="trainqueue_"] tr.sortable_row:last-child td:last-child, tr.lit td:last-child'
        );
        console.log(`[ContinuousRecruting] Encontrados ${timeCells.length} timers de recrutamento.`);

        timeCells.forEach(cell => {
            const timeString = cell.textContent; // ex: "hoje às 17:31:27"
            const timestamp = parseGameTime(timeString); // Usa o novo helper

            if (timestamp && timestamp > latestTime) {
                latestTime = timestamp;
            }
        });
        return latestTime > 0 ? latestTime : null;
    }

    async function runRecruiting() {
        const trainingNowCount = document.querySelectorAll('tr.lit').length;
        const waitingInQueueCount = document.querySelectorAll('tbody[id^="trainqueue_"] .sortable_row').length;
        const totalQueueSize = trainingNowCount + waitingInQueueCount;
        
        const maxQueueSize = recruitOptions.maxQueueSize > 0 ? recruitOptions.maxQueueSize : 5;
        console.log(`[ContinuousRecruting]: Fila: ${totalQueueSize}/${maxQueueSize}.`);

        let message = '';
        let recruited = false;

        if (totalQueueSize >= maxQueueSize) {
            message = `Fila de recrutamento cheia (${totalQueueSize}/${maxQueueSize}).`;
            console.log(`[ContinuousRecruting]: ${message}`);
        } else {
            let unitsToRecruit = [];
            for (const unitName in recruitOptions) {
                if (fillRecruitInput(unitName)) {
                    unitsToRecruit.push(`${recruitOptions[unitName].amount} ${unitName}`);
                }
            }

            if (unitsToRecruit.length > 0) {
                const recruitButton = document.querySelector('.btn-recruit');
                if (recruitButton && !recruitButton.classList.contains('btn-disabled')) {
                    console.log('[ContinuousRecruting]: Clicando no botão para recrutar tropas...');
                    recruitButton.click();
                    recruited = true;
                    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 500));
                    message = `Ordem de recrutamento enviada: ${unitsToRecruit.join(', ')}.`;
                } else {
                    message = recruitButton ? 'Recursos insuficientes.' : 'Botão de recrutar não encontrado.';
                    console.log(`[ContinuousRecruting]: ${message}`);
                }
            } else {
                message = 'Nenhuma unidade configurada ou disponível para recrutar nesta tela.';
                console.log(`[ContinuousRecruting]: ${message}`);
            }
        }

        // [LÓGICA DE TIMER ATUALIZADA]
        const completionTime = getLatestQueueTime();
        if (completionTime) {
            console.log(`[ContinuousRecruting]: Fila de recrutamento termina em: ${new Date(completionTime).toLocaleTimeString()}`);
        }

        return { 
            success: true, 
            message: message,
            completionTime: completionTime // Retorna o timer para o puppeteer_handler
        };
    }

    try {
        return await runRecruiting();
    } catch(error) {
        console.error('[ContinuousRecruting] Erro inesperado durante a execução:', error);
        return { success: false, message: `Erro no script de recrutamento: ${error.message}` };
    }
})();