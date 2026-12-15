# Loft 777 — página de exemplo

Moda masculina multimarcas em Conceição-PB. Página de exemplo com coleção, sacola pelo WhatsApp, vitrine viva e painel do dono em `admin.html`.

O painel (admin separado, sem link na página pública; depois de entrar uma
vez, abre direto sem tela de login) traz o padrão adaptado da SL Presents:
**resumo da loja** (dashboard com peças cadastradas/ativas, estoque total,
alertas de estoque baixo/esgotado e postagens na vitrine), **cadastro de
peças e estoque** (`assets/js/estoque.js`: CRUD com busca e filtros por
categoria/status, tamanhos, estoque com alerta em 2 ou menos, preço
opcional sem inventar valor das peças reais, status ativa/esgotada/oculta
e foto por upload ou URL) e a vitrine viva. Peças cadastradas/alteradas no
painel refletem na coleção pública neste aparelho (localStorage
`loft-pecas-v1`): ativa aparece, oculta sai, esgotada fica sem botão de
compra. Login de demonstração entregue pessoalmente pelo Alisson (não fica
registrado neste repositório público).

Página criada por Alisson Lira.


## Loja completa (15/12/2026)
Recursos espelhando Nuvemshop/Shopify, sem mensalidade, em `assets/js/loja-plus.js` (identidade intacta):
cupom de primeira compra `LOFT10` (10%, código/desconto editáveis no painel em "Cupom, troca e entrega"; desconto calculado na sacola quando há preço, senão registrado e escrito na mensagem do WhatsApp), "complete o look" na sacola, recuperação de sacola salva no aparelho (continuar/lembrete WhatsApp), busca rápida, filtro por tamanho (além do de categoria já existente), favoritos, ordenação e selos de troca fácil/entrega editáveis no painel. Configuração e favoritos ficam no navegador do aparelho (demonstração).
