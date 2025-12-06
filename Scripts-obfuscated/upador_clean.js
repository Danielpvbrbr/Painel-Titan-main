// Arquivo: Scripts-obfuscated/upador_clean.js
// Agora o script tenta iniciar duas construções por vez, se a lista e os recursos permitirem.

(async function() {
    'use strict';

    const buildSequence = __BUILD_SEQUENCE__;

    async function runBuildSequence() {
        if (!buildSequence || buildSequence.length === 0) {
            console.log('[Upador Automático]: Nenhuma sequência de construção definida.');
            return;
        }

        let constructionsStarted = 0;
        for (const linkId of buildSequence) {
            if (constructionsStarted >= 2) {
                console.log('[Upador Automático]: Duas construções iniciadas, parando para o próximo ciclo.');
                break;
            }

            console.log(`[Upador Automático]: Tentando construir: ${linkId}`);
            
            const links = document.querySelectorAll(`a[id*="${linkId}"]`);
            let upgradeLink = null;
            
            for (const link of links) {
                if (!link.classList.contains('btn-disabled')) {
                    upgradeLink = link;
                    break;
                }
            }

            if (upgradeLink) {
                const requiredResourcesElement = upgradeLink.closest('tr').querySelector('td.res_color_red');
                
                if (requiredResourcesElement) {
                    console.log(`[Upador Automático]: Recursos insuficientes para ${linkId}.`);
                    continue;
                }
                
                console.log(`[Upador Automático]: Construindo: ${linkId}`);
                upgradeLink.click();
                constructionsStarted++;
                await new Promise(resolve => setTimeout(resolve, 2000));
            } else {
                 console.log(`[Upador Automático]: O link para ${linkId} não foi encontrado ou está desabilitado.`);
                 // Se o link não for encontrado ou estiver desabilitado, continua para o próximo
                 continue;
            }
        }

        if (constructionsStarted === 0) {
            console.log('[Upador Automático]: Nenhuma construção pôde ser iniciada (sem recursos, fila cheia ou lista vazia).');
        }
    }

    await runBuildSequence();

    if (window.onScriptDone) {
        window.onScriptDone();
    }
})();