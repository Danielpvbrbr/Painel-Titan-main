// PaineTitan/scripts/upadorAutomatico.js (VERSÃO ATUALIZADA COM PARSER DE TEXTO)
(async function() {
    'use strict';
    console.log("[Upador]: Script iniciado.");

    const buildSequence = __BUILD_SEQUENCE__;

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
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
            console.error('[Upador] Erro ao parsear timer:', timeString, e);
            return null;
        }
    }
    // =================================================================

    /**
     * [FUNÇÃO ATUALIZADA] Encontra o timestamp de conclusão da última construção na fila.
     */
    function getLatestBuildTime() {
        let latestTime = 0;
        
        // [NOVA LÓGICA] Encontra o último item na fila da PÁGINA DE CONSTRUÇÃO (screen=main)
        // A tabela tem id 'build_queue' e as linhas são 'build_queue_entry'
        const buildRows = document.querySelectorAll('#build_queue tr.build_queue_entry');
        if(buildRows.length === 0) {
            return null;
        }

        // Pega a última linha da fila
        const lastBuildEntry = buildRows[buildRows.length - 1]; 
        
        if (lastBuildEntry) {
            // O timer de conclusão geralmente está na última célula (<td>) da linha
            const timeCell = lastBuildEntry.querySelector('td:last-child');
            if (timeCell) {
                const timeString = timeCell.textContent; // ex: "hoje às 19:44:33"
                const timestamp = parseGameTime(timeString);
                
                if (timestamp && timestamp > latestTime) {
                    latestTime = timestamp;
                }
            }
        }
        return latestTime > 0 ? latestTime : null;
    }


    async function runBuildLogic() {
        console.log("[Upador]: Verificando dependências...");
        
        if (typeof BuildingMain === 'undefined' || !BuildingMain.buildings) {
            console.log("[Upador]: Erro crítico: Objeto 'BuildingMain.buildings' não encontrado.");
            return { success: false, message: 'BuildingMain não encontrado' };
        }

        if (!buildSequence || buildSequence.length === 0) {
            console.log('[Upador]: Nenhuma sequência de construção definida.');
            return { success: false, message: 'Nenhuma sequência de construção definida' };
        }
        
        console.log(`[Upador]: Sequência de construção carregada com ${buildSequence.length} itens.`);

        let constructionsStarted = 0;
        const maxConstructionsPerCycle = 2;

        for (const linkId of buildSequence) {
            if (constructionsStarted >= maxConstructionsPerCycle) {
                console.log(`[Upador]: Limite de ${maxConstructionsPerCycle} construções por ciclo atingido.`);
                break;
            }

            const buildQueue = document.querySelectorAll('#build_queue .build_queue_entry');
            const maxQueueSize = window.game_data.player.premium ? 5 : 2;

            if (buildQueue.length >= maxQueueSize) {
                console.log(`[Upador]: Fila de construção cheia (${buildQueue.length}/${maxQueueSize}).`);
                break;
            }
            
            const match = linkId.match(/_buildlink_(\w+)_(\d+)/);
            if (!match) continue;

            const [buildingName, targetLevel] = [match[1], parseInt(match[2], 10)];
            const buildingData = BuildingMain.buildings[buildingName];
            if (!buildingData) continue;

            if (buildingData.level >= targetLevel || buildingData.level_next != targetLevel || buildingData.error) {
                continue;
            }

            const buildLink = document.getElementById(linkId);
            if (buildLink) {
                console.log(`[Upador]: CONSTRUINDO '${buildingName}' para o nível ${targetLevel}.`);
                buildLink.click();
                constructionsStarted++;
                await sleep(1500 + Math.random() * 500); // Espera a UI atualizar
            }
        }

        if (constructionsStarted === 0) {
            console.log('[Upador]: Nenhuma construção nova foi iniciada neste ciclo.');
        }

        // Espera final para garantir que a UI se estabilize antes de ler o timer
        await sleep(1000);

        // [LÓGICA DE TIMER ATUALIZADA]
        const completionTime = getLatestBuildTime();
        if (completionTime) {
            console.log(`[Upador]: Fila de construção termina em: ${new Date(completionTime).toLocaleTimeString()}`);
        }
        
        return { 
            success: true, 
            message: `Upador executado. Construções iniciadas: ${constructionsStarted}`,
            completionTime: completionTime // Retorna o timer para o puppeteer_handler
        };
    }

    try {
        const result = await runBuildLogic();
        console.log('[Upador]: Script finalizado.');
        return result || { success: true, message: 'Upador automático executado com sucesso' };
    } catch (error) {
        console.error('[Upador] Erro inesperado durante a execução:', error);
        return { success: false, message: `Erro no upador automático: ${error.message}` };
    }
})();