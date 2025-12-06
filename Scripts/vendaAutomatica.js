// PaineTitan/scripts/vendaAutomatica.js (VERSÃO ADAPTADA E INTEGRADA AO PAINEL)
(async function() {
    'use strict';

    try {
        // 1. RECEBE AS CONFIGURAÇÕES DIRETAMENTE DO PAINEL (puppeteer_handler.js)
        const injectedConfig = __VENDA_CONFIG__;

        const defaultConfig = {
            enabled: false,
            // O formato que vem do painel é { wood: valor, stone: valor, iron: valor }
            reservas: { wood: 10000, stone: 10000, iron: 10000 },
            limiteTaxa: 200
        };
        
        const finalConfig = { ...defaultConfig, ...injectedConfig };

        if (!finalConfig.enabled) {
            return { success: false, message: 'Venda automática desabilitada.' };
        }

        // Função auxiliar para aguardar um elemento aparecer na tela
        async function waitForElement(selector, timeout = 5000) {
            return new Promise((resolve, reject) => {
                const intervalTime = 100;
                let elapsedTime = 0;
                const interval = setInterval(() => {
                    const element = document.querySelector(selector);
                    if (element && element.offsetParent !== null) { // Garante que está visível
                        clearInterval(interval);
                        resolve(element);
                    }
                    elapsedTime += intervalTime;
                    if (elapsedTime >= timeout) {
                        clearInterval(interval);
                        reject(new Error(`Elemento "${selector}" não encontrado ou não visível após ${timeout}ms`));
                    }
                }, intervalTime);
            });
        }

        // Função que coleta as informações dos recursos da página
        const resInfo = (res) => {
            const getRate = (resource) => {
                const rateElement = document.querySelector(`#premium_exchange_rate_${resource} .premium-exchange-sep:first-of-type`);
                if (!rateElement || !rateElement.innerText) return 9999; // Retorna um valor alto se não encontrar
                const match = rateElement.innerText.match(/\d+/);
                return match ? parseInt(match[0], 10) : 9999;
            };

            return {
                name: res,
                price: getRate(res),
                max: parseInt(document.getElementById("premium_exchange_capacity_" + res).innerHTML.replace(/\./g, '')),
                stock: parseInt(document.getElementById("premium_exchange_stock_" + res).innerHTML.replace(/\./g, '')),
                inVillage: parseInt(document.getElementById(res).innerText.replace(/\./g, ''))
            };
        };
        
        // Função que executa a venda de um recurso específico
        async function executarVenda(recurso, quantidade) {
            document.querySelector(`input[name="sell_${recurso}"]`).value = Math.floor(quantidade);
            document.querySelector('#premium_exchange_form input[type="submit"]').click();

            // Aguarda e clica no botão de confirmação do pop-up
            const botaoConfirmar = await waitForElement('.btn-confirm-yes');
            botaoConfirmar.click();

            // Aguarda a mensagem de sucesso
            await waitForElement('#premium_exchange_form .success', 5000);
        }

        const merchAvail = parseInt(document.getElementById("market_merchant_available_count").innerText, 10);
        if (merchAvail === 0) {
            return { success: true, message: "Nenhum mercador disponível." };
        }

        const allRes = [resInfo("wood"), resInfo("stone"), resInfo("iron")];
        
        for (const recurso of allRes) {
            // 2. USA AS CONFIGURAÇÕES RECEBIDAS DO PAINEL
            const reservaParaRecurso = finalConfig.reservas[recurso.name];
            const taxaMaxima = finalConfig.limiteTaxa;

            const temExcedente = recurso.inVillage > reservaParaRecurso;
            const mercadoTemEspaco = recurso.stock < recurso.max;
            const taxaEhBoa = recurso.price <= taxaMaxima;
            
            if (temExcedente && mercadoTemEspaco && taxaEhBoa) {
                const excedente = recurso.inVillage - reservaParaRecurso;
                const espacoNoMercado = recurso.max - recurso.stock;
                const capacidadeMercadores = merchAvail * 1000;
                let quantidadeParaVender = Math.min(excedente, espacoNoMercado, capacidadeMercadores);

                if (quantidadeParaVender >= 1000) {
                    await executarVenda(recurso.name, quantidadeParaVender);
                    // Retorna sucesso após a primeira venda para não tentar vender tudo de uma vez
                    return { success: true, message: `Ordem de venda para ${Math.floor(quantidadeParaVender)} de ${recurso.name} confirmada.` };
                }
            }
        }
        
        return { success: true, message: "Nenhuma oportunidade de venda encontrada." };

    } catch (error) {
        console.error("[Venda Automática] Erro:", error);
        return { success: false, message: `Erro no script de venda: ${error.message}` };
    }
})();