// upador_template.js
(async function() {
    'use strict';
    //*************************** CONFIGURAÇÃO INJETADA ***************************//
    const Min_Tempo_Espera = 1200;
    const Max_Tempo_Espera = 2500;
    const MAX_CONSTRUCOES_EXECUTADAS = 2;
    const Sequencia_Construcao = __SEQUENCIA_PLACEHOLDER__;
    //*************************** /CONFIGURAÇÃO INJETADA ***************************//

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    function aleatorio(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    async function checkAndCompleteQuest() {
        const questButton = document.querySelector('a.btn-confirm-yes, .quest-popup .btn-confirm-yes');
        if (questButton && questButton.offsetParent !== null) {
            console.log("[Titan Script] Recompensa de missão encontrada. Coletando...");
            questButton.click();
            await sleep(aleatorio(Min_Tempo_Espera, Max_Tempo_Espera));
            return true;
        }
        return false;
    }
    function getProximoEdificioParaConstruir() {
        for (let i = 0; i < Sequencia_Construcao.length; i++) {
            const edificioId = Sequencia_Construcao[i];
            const edificioElement = document.getElementById(edificioId);
            if (edificioElement && !edificioElement.classList.contains('btn-disabled')) {
                console.log(`[Titan Script] Próximo edifício válido encontrado na sequência: ${edificioId}`);
                return edificioElement;
            }
        }
        console.log("[Titan Script] Nenhum edifício disponível para construção na sequência (ou recursos insuficientes).");
        return null;
    }
    async function executarConstrucao() {
        console.log("[Titan Script] Iniciando ciclo de construção...");
        let construcoesEnfileiradas = 0;
        while (construcoesEnfileiradas < MAX_CONSTRUCOES_EXECUTADAS) {
            if (await checkAndCompleteQuest()) {
                await sleep(aleatorio(Min_Tempo_Espera, Max_Tempo_Espera));
                continue;
            }
            const filaConstrucao = document.querySelectorAll('#build_queue .build_queue_entry');
            const maxFila = window.game_data.player.premium ? 5 : 2;
            if (filaConstrucao.length >= maxFila) {
                console.log(`[Titan Script] Fila de construção cheia (${filaConstrucao.length}/${maxFila}). Parando ciclo.`);
                break;
            }
            const proximoEdificio = getProximoEdificioParaConstruir();
            if (proximoEdificio) {
                console.log(`[Titan Script] Clicando para construir: ${proximoEdificio.id}`);
                proximoEdificio.click();
                construcoesEnfileiradas++;
                await sleep(aleatorio(Min_Tempo_Espera + 1000, Max_Tempo_Espera + 1000));
            } else {
                console.log("[Titan Script] Nenhum edifício para construir. Parando ciclo.");
                break;
            }
        }
        console.log("[Titan Script] Ciclo de construção finalizado.");
    }
    await executarConstrucao();
    window.onScriptDone();
})();