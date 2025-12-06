// PaineTitan/scripts/RecrutarPaladino.js
(async function() {
    'use strict';

    const recruitOptions = __RECRUIT_OPTIONS__;

    if (!recruitOptions || !recruitOptions.knight || !recruitOptions.knight.enabled) {
        return { success: true, message: 'Recrutamento de paladino desabilitado.' };
    }

    async function recruitKnight() {
        const recruitButton = document.querySelector('a.knight_recruit_launch');

        if (!recruitButton) {
            const message = 'Paladino já está recrutado ou em treinamento.';
            console.log(`[RecrutarPaladino]: ${message}`);
            return { success: true, message: message };
        }

        console.log('[RecrutarPaladino]: Botão de recrutamento encontrado. Clicando...');
        recruitButton.click();

        await new Promise(resolve => setTimeout(resolve, 1000));

        const confirmButton = document.querySelector('a#knight_recruit_confirm');

        if (confirmButton) {
            console.log('[RecrutarPaladino]: Botão de confirmação encontrado. Clicando...');
            confirmButton.click();
            await new Promise(resolve => setTimeout(resolve, 1500));
            const message = 'Ordem para recrutar o paladino foi enviada com sucesso.';
            console.log(`[RecrutarPaladino]: ${message}`);
            return { success: true, message: message };
        } else {
            const message = 'Pop-up de confirmação para recrutar paladino não foi encontrado.';
            console.error(`[RecrutarPaladino]: ${message}`);
            return { success: false, message: message };
        }
    }

    try {
        return await recruitKnight();
    } catch (error) {
        console.error('[RecrutarPaladino] Erro inesperado:', error);
        return { success: false, message: `Erro no script de recrutar paladino: ${error.message}` };
    }
})();