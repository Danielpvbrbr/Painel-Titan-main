# Changelog

## [2.1.0] - 2024-12-19

### Adicionado
- Melhorias na detecção de captcha com verificação em múltiplas páginas
- Ordenação aprimorada por captcha ativo no painel
- Logs de debug para troubleshooting de captcha
- Tooltips informativos para status de captcha

### Melhorado
- Detecção de captcha mais robusta usando `data-bot-protect="forced"`
- Verificação de captcha em páginas: overview, overview_villages e main
- Interface visual mais clara para status de captcha
- Performance na ordenação de contas

### Removido
- Sistema de logs detalhados (logHandler.js)
- Modal de histórico de atividades
- Botão de histórico das ações da conta

### Corrigido
- Erro de compilação relacionado ao logHandler
- Ordenação por captcha ativo agora funciona corretamente
- Detecção de captcha mais precisa

## [2.0.8] - Versão anterior
- Funcionalidades básicas do painel
- Sistema de automações
- Gerenciamento de proxies
