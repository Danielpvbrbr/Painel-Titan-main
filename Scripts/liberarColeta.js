// PaineTitan/scripts/liberarColeta.js
(async function() {
    'use strict';
    console.log('[Liberar Coleta]: Script iniciado em modo exaustivo.');

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function parseResourceValue(element) {
        if (!element) return 0;
        return parseInt(element.textContent.replace(/\./g, ''), 10);
    }

    async function runUnlockerLoop() {
        let unlockedSomething = true;
        while (unlockedSomething) {
            unlockedSomething = false;

            const currentWood = parseResourceValue(document.getElementById('wood'));
            const currentStone = parseResourceValue(document.getElementById('stone'));
            const currentIron = parseResourceValue(document.getElementById('iron'));

            const options = [
                { name: 'Pequena Coleta', cost: { wood: 25, stone: 30, iron: 25 } },
                { name: 'Média Coleta', cost: { wood: 250, stone: 300, iron: 250 } },
                { name: 'Grande Coleta', cost: { wood: 1000, stone: 1200, iron: 1000 } },
                { name: 'Extrema Coleta', cost: { wood: 10000, stone: 12000, iron: 10000 } }
            ];

            const unlockButton = document.querySelector('.scavenge-option .unlock-button:not(.btn-disabled)');
            if (!unlockButton) {
                console.log('[Liberar Coleta]: Nenhum botão de desbloqueio disponível. Encerrando.');
                break; // Sai do loop
            }

            const optionTitleElement = unlockButton.closest('.scavenge-option').querySelector('.title');
            const optionTitle = optionTitleElement ? optionTitleElement.textContent.trim() : '';
            const nextOption = options.find(option => option.name === optionTitle);

            if (nextOption) {
                if (currentWood >= nextOption.cost.wood && currentStone >= nextOption.cost.stone && currentIron >= nextOption.cost.iron) {
                    console.log(`[Liberar Coleta]: Recursos suficientes para '${nextOption.name}'. Desbloqueando...`);
                    unlockButton.click();
                    await sleep(1200 + Math.random() * 400);

                    const confirmButton = document.querySelector('.popup_box_content a.btn-default:not(.btn-disabled)');
                    if (confirmButton) {
                        console.log(`[Liberar Coleta]: Confirmando desbloqueio.`);
                        confirmButton.click();
                        unlockedSomething = true; // Marca que uma ação foi feita para o loop continuar
                        await sleep(1500 + Math.random() * 500); // Espera a página recarregar
                    } else {
                        console.log(`[Liberar Coleta]: Botão de confirmação não encontrado.`);
                        const closeButton = document.querySelector('.popup_box_close');
                        if (closeButton) closeButton.click();
                        break;
                    }
                } else {
                    console.log(`[Liberar Coleta]: Recursos insuficientes para '${nextOption.name}'. Encerrando.`);
                    break;
                }
            } else {
                console.log(`[Liberar Coleta]: Opção de coleta '${optionTitle}' não reconhecida. Encerrando.`);
                break;
            }
        }
    }

    try {
        await runUnlockerLoop();
        console.log('[Liberar Coleta]: Nenhuma outra ação possível. Script finalizado.');
        return { success: true, message: 'Liberação de coleta executada com sucesso' };
    } catch(error) {
        console.error('[Liberar Coleta] Erro inesperado:', error);
        return { success: false, message: `Erro na liberação de coleta: ${error.message}` };
    }
})();