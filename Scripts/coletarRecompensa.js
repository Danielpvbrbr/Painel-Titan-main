// PaineTitan/scripts/coletarRecompensa.js
(async function() {
    'use strict';
    console.log('[Coletor Recompensa]: Script iniciado.');

    const DELAY_AFTER_CLICK = 1500;
    const DELAY_BETWEEN_CLAIMS = 500;

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function isStorageWarningPresent() {
        const warningElement = document.querySelector('span.small.warn');
        if (warningElement && warningElement.textContent.includes('sem espaço de armazenamento')) {
            console.warn("[Coletor Recompensa]: Aviso: 'sem espaço de armazenamento' detectado. A coleta pode falhar.");
            return true;
        }
        return false;
    }

    async function claimAllAvailableRewards() {
        let claimedSomething = true;
        while (claimedSomething) {
            claimedSomething = false;
            if (isStorageWarningPresent()) {
                console.log("[Coletor Recompensa]: Armazém cheio. Parando a coleta de recompensas.");
                break;
            }

            // Ação 1: Prioriza o botão "Reivindicar Tudo"
            const claimAllButtons = document.querySelectorAll('a.reward-system-claim-all-button');
            console.log(`[Coletor Recompensa]: Encontrados ${claimAllButtons.length} botões 'Reivindicar Tudo'`);
            for (const btn of claimAllButtons) {
                if (!btn.classList.contains('btn-disabled') && !btn.disabled) {
                    console.log("[Coletor Recompensa]: Clicando em 'Reivindicar Tudo'...");
                    btn.click();
                    claimedSometh
                    ing = true;
                    await sleep(400);
                }
            }
            
            // Ação 2: Clica em todos os botões "Reivindicar" individuais se houver
            const singleClaimButtons = document.querySelectorAll('a.reward-system-claim-button');
            console.log(`[Coletor Recompensa]: Encontrados ${singleClaimButtons.length} botões individuais`);
            for (const btn of singleClaimButtons) {
                if (!btn.classList.contains('btn-disabled') && !btn.disabled) {
                    console.log("[Coletor Recompensa]: Clicando em botão individual...");
                    btn.click();
                    claimedSomething = true;
                    await sleep(300);
                }
            }

            if (claimedSomething) {
                await sleep(DELAY_BETWEEN_CLAIMS + Math.random() * 500);
            }
        }
        console.log("[Coletor Recompensa]: Nenhum botão de recompensa disponível.");
    }

    async function runRewardCollector() {
        const newQuestButton = document.getElementById('new_quest');
        if (newQuestButton) {
            console.log("[Coletor Recompensa]: Abrindo janela de missões.");
            newQuestButton.click();
            await sleep(DELAY_AFTER_CLICK);
        }

        const rewardTabLink = document.querySelector('a.tab-link[data-tab="reward-tab"]');
        if (rewardTabLink) {
            console.log("[Coletor Recompensa]: Navegando para a aba de Recompensas.");
            rewardTabLink.click();
            await sleep(DELAY_AFTER_CLICK);
            
    
            await claimAllAvailableRewards();

            const closeButton = document.querySelector('.popup_box_close');
            if (closeButton) {
                closeButton.click();
                console.log("[Coletor Recompensa]: Janela de recompensas fechada.");
            }
        } else {
            console.log("[Coletor Recompensa]: Janela de missões/recompensas não encontrada.");
        }
    }

    try {
        await runRewardCollector();
        console.log('[Coletor Recompensa]: Script finalizado.');
    } catch(error) {
        console.error('[Coletor Recompensa] Erro inesperado:', error);
        return { success: false, message: `Erro ao coletar recompensas: ${error.message}` };
    }
    
    return { success: true, message: 'Recompensas coletadas com sucesso' };
})();