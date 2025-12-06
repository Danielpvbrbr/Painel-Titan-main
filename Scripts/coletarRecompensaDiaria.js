// Este é o script que será injetado na página pelo Puppeteer.
// Note que removemos os 'alert()' e agora ele retorna uma mensagem de sucesso.
(async () => {
    const config = {
        screenIdentifier: 'screen=info_player&mode=daily_bonus',
        // CORREÇÃO: Alterado de '#daily_bonus_content' para '.rewards_grid' para encontrar a tabela correta.
        rewardsContainerSelector: '.rewards_grid',
        openButtonSelector: '.reward .actions a.btn.btn-default',
        elementWaitTimeout: 15000,
        clickDelay: 1200
    };

    const waitForElement = (selector) => {
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            const interval = setInterval(() => {
                const element = document.querySelector(selector);
                if (element) {
                    clearInterval(interval);
                    resolve(element);
                } else if (Date.now() - startTime > config.elementWaitTimeout) {
                    clearInterval(interval);
                    reject(new Error(`Timeout: O conteúdo da página de bônus não carregou a tempo.`));
                }
            }, 300);
        });
    };

    try {
        await waitForElement(config.rewardsContainerSelector);
        
        const initialRewards = document.querySelectorAll(config.openButtonSelector);
        if (initialRewards.length === 0) {
            return { success: true, message: 'Nenhuma recompensa diária disponível para coletar.' };
        }

        let collectedCount = 0;
        while (true) {
            // Usamos querySelector para pegar sempre o próximo botão disponível na tela
            const nextButton = document.querySelector(config.openButtonSelector);
            if (!nextButton) {
                break; // Sai do loop se não houver mais botões "Abrir"
            }
            
            collectedCount++;
            nextButton.click(); // Clica no botão
            
            // Espera um pouco para a interface atualizar (animação, requisição, etc.)
            await new Promise(resolve => setTimeout(resolve, config.clickDelay));
        }

        if (collectedCount > 0) {
            return { success: true, message: `Sucesso! ${collectedCount} recompensas diárias foram coletadas.` };
        } else {
            // Este caso pode acontecer se os botões existirem mas não forem clicáveis por algum motivo
            return { success: true, message: 'Nenhuma recompensa foi efetivamente coletada.' };
        }
    } catch (err) {
        return { success: false, message: `Erro ao coletar recompensa: ${err.message}` };
    }
})();