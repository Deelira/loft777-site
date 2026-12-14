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
