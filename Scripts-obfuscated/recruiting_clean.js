// Arquivo: Scripts-obfuscated/recruiting_clean.js
// Script de recrutamento contínuo dinâmico.

(async function() {
    'use strict';
    
    // As opções de recrutamento serão injetadas aqui pelo puppeteer_handler.js
    const recruitOptions = __RECRUIT_OPTIONS__;
    const queueLimit = recruitOptions.queueLimit || 2; 

    const Min_Tempo_Espera = 1000;
    const Max_Tempo_Espera = 2000;

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    function aleatorio(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    async function runRecruiting() {
        console.log('[Recrutamento Contínuo]: Iniciando ciclo de recrutamento.');
        
        const recruitQueue = document.querySelectorAll('#trainqueue_wrap_barracks .trainqueue-unit-item');
        
        if (recruitQueue.length >= queueLimit) {
            console.log(`[Recrutamento Contínuo]: A fila de recrutamento já tem ${recruitQueue.length} itens. Limite de ${queueLimit} atingido. Aguardando.`);
            return;
        }

        for (const unit in recruitOptions) {
            const config = recruitOptions[unit];

            if (config.enabled && config.amount > 0) {
                console.log(`[Recrutamento Contínuo]: Verificando a unidade: ${unit}.`);

                const inputElement = document.querySelector(`input[name='${unit}']`);
                const recruitButton = document.querySelector('.btn-recruit');

                if (inputElement && recruitButton) {
                    if (!inputElement.hasAttribute('disabled') && !inputElement.classList.contains('hidden')) {
                        inputElement.value = config.amount;
                        console.log(`[Recrutamento Contínuo]: Recrutando ${config.amount} de ${unit}.`);
                        
                        recruitButton.click();
                        await sleep(aleatorio(Min_Tempo_Espera, Max_Tempo_Espera));
                        
                        const updatedQueue = document.querySelectorAll('#trainqueue_wrap_barracks .trainqueue-unit-item');
                        if (updatedQueue.length >= queueLimit) {
                            console.log('[Recrutamento Contínuo]: Limite de fila atingido após recrutamento. Finalizando ciclo.');
                            break; 
                        }
                    } else {
                        console.log(`[Recrutamento Contínuo]: O campo de entrada para ${unit} está desabilitado ou oculto. Pulando.`);
                    }
                } else {
                    console.log(`[Recrutamento Contínuo]: Elementos de recrutamento para ${unit} não encontrados. Verifique a tela. Pulando.`);
                }
            }
        }
        
        console.log('[Recrutamento Contínuo]: Ciclo de recrutamento concluído.');
    }

    await runRecruiting();
    
    if (window.onScriptDone) {
        window.onScriptDone();
    }
})();