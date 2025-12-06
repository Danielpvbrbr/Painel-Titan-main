// recrutamento_template.js
(async function() {
    'use strict';

    var objetoTropas = [];

    // PLACEHOLDERS para as configurações do usuário
    var spear = __SPEAR_PLACEHOLDER__;
    var sword = __SWORD_PLACEHOLDER__;
    var axe = __AXE_PLACEHOLDER__;
    var archer = __ARCHER_PLACEHOLDER__;
    var spy = __SPY_PLACEHOLDER__;
    var light = __LIGHT_PLACEHOLDER__;
    var marcher = __MARCHER_PLACEHOLDER__;
    var heavy = __HEAVY_PLACEHOLDER__;
    var ram = __RAM_PLACEHOLDER__;
    var catapult = __CATAPULT_PLACEHOLDER__;
    
    var classEnum = Object.freeze({
        spear: ".unit_sprite_smaller.spear",
        sword: ".unit_sprite_smaller.sword",
        axe: ".unit_sprite_smaller.axe",
        archer: ".unit_sprite_smaller.archer",
        spy: ".unit_sprite_smaller.spy",
        light: ".unit_sprite_smaller.light",
        marcher: ".unit_sprite_smaller.marcher",
        heavy: ".unit_sprite_smaller.heavy",
        ram: ".unit_sprite_smaller.ram",
        catapult: ".unit_sprite_smaller.catapult",
    });

    function GerarObjeto() {
        objetoTropas = [{
            nomeUnidade: "spear",
            recrutar: spear,
            cssClassSelector: classEnum.spear,
        }, {
            nomeUnidade: "sword",
            recrutar: sword,
            cssClassSelector: classEnum.sword,
        }, {
            nomeUnidade: "axe",
            recrutar: axe,
            cssClassSelector: classEnum.axe,
        }, {
            nomeUnidade: "archer",
            recrutar: archer,
            cssClassSelector: classEnum.archer,
        }, {
            nomeUnidade: "spy",
            recrutar: spy,
            cssClassSelector: classEnum.spy,
        }, {
            nomeUnidade: "light",
            recrutar: light,
            cssClassSelector: classEnum.light,
        }, {
            nomeUnidade: "marcher",
            recrutar: marcher,
            cssClassSelector: classEnum.marcher,
        }, {
            nomeUnidade: "heavy",
            recrutar: heavy,
            cssClassSelector: classEnum.heavy,
        }, {
            nomeUnidade: "ram",
            recrutar: ram,
            cssClassSelector: classEnum.ram,
        }, {
            nomeUnidade: "catapult",
            recrutar: catapult,
            cssClassSelector: classEnum.catapult,
        }, ];
    }

    function validarPreencher(singleObject) {
        if (singleObject.recrutar) {
            const inputs = document.querySelector(`input[name=${singleObject.nomeUnidade}]`);
            if (inputs && !inputs.parentNode.hidden) {
                inputs.value = "1";
                console.log(`[ContinuousRecruting]: Preenchendo 1 para a unidade ${singleObject.nomeUnidade}`);
                return true;
            }
        }
        return false;
    }

    async function runRecruiting() {
        GerarObjeto();

        let shouldRecruit = false;
        objetoTropas.forEach((element) => {
            const isFilled = validarPreencher(element);
            if (isFilled) {
                shouldRecruit = true;
            }
        });

        if (shouldRecruit) {
            const recruitButton = document.querySelector('.btn-recruit');
            if (recruitButton) {
                console.log('[ContinuousRecruting]: Recrutando tropas.');
                recruitButton.click();
                await new Promise(resolve => setTimeout(resolve, 1000));
            } else {
                console.log('[ContinuousRecruting]: Botão de recrutar não encontrado.');
            }
        } else {
             console.log('[ContinuousRecruting]: Nenhuma unidade para recrutar.');
        }
    }

    await runRecruiting();
    window.onScriptDone();

})();