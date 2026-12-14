/* ============================================================
   Peças e estoque — padrão de admin adaptado da SL Presents
   (dashboard com métricas, CRUD com busca, controle de estoque
   e status), aplicado às lojas de roupa.

   Como funciona nesta demonstração:
   - As peças ficam no navegador (localStorage), na chave da
     loja (window.ESTOQUE_CONFIG.chave). A página pública lê a
     mesma chave: peça nova ativa aparece na coleção, peça
     oculta some, esgotada aparece sem botão de compra e preço
     preenchido é mostrado. Tudo neste aparelho, sem servidor.
   - Na primeira abertura, o cadastro já vem com as peças que
     estão na coleção da página (sem preço e sem estoque
     inventados: ficam "a informar" até a loja preencher).
   - Foto por upload é reduzida no navegador e salva como
     data URL; também aceita endereço (URL) de imagem.

   Para virar produção: trocar carregarPecas/salvarPecas por
   API + banco e login real no servidor, só da loja.
   ============================================================ */
(function () {
  "use strict";
  var cfg = window.ESTOQUE_CONFIG || {};
  var CHAVE = cfg.chave || "pecas-estoque-v1";
  var CHAVE_EXCLUIDAS = CHAVE + "-excluidas";
  var LIMITE_BAIXO = 2;

  function $(id) { return document.getElementById(id); }
  function escapar(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lerJSON(chave, padrao) {
    try { var v = JSON.parse(localStorage.getItem(chave)); return v == null ? padrao : v; }
    catch (e) { return padrao; }
  }
  function gravarJSON(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch (e) { return false; }
  }
  function toast(msg) {
    if (window.DHOMEM && window.DHOMEM.toast) { window.DHOMEM.toast(msg); return; }
    var t = $("estToast");
    if (!t) { t = document.createElement("div"); t.id = "estToast"; t.className = "est-toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._timer); t._timer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------- dados ---------- */
  function normalizar(p) {
    return {
      id: String(p.id),
      nome: p.nome || "",
      categoria: p.categoria || "",
      marca: p.marca || "",
      tamanhos: Array.isArray(p.tamanhos) ? p.tamanhos : [],
      estoque: (p.estoque === null || p.estoque === undefined || p.estoque === "") ? null : Math.max(0, parseInt(p.estoque, 10) || 0),
      preco: (p.preco === null || p.preco === undefined || p.preco === "") ? null : Number(p.preco),
      status: ["ativo", "esgotado", "oculto"].indexOf(p.status) >= 0 ? p.status : "ativo",
      foto: p.foto || "",
      fotoId: p.fotoId || "",
      img: p.img || "",
      daColecao: !!p.daColecao
    };
  }
  function carregarPecas() {
    var salvas = lerJSON(CHAVE, null);
    if (!Array.isArray(salvas)) {
      salvas = (cfg.seed || []).map(normalizar);
      gravarJSON(CHAVE, salvas);
    }
    return salvas.map(normalizar);
  }
  function salvarPecas(pecas) { return gravarJSON(CHAVE, pecas.map(normalizar)); }
  function carregarExcluidas() { var v = lerJSON(CHAVE_EXCLUIDAS, []); return Array.isArray(v) ? v.map(String) : []; }

  function statusEfetivo(p) {
    if (p.status === "oculto") return "oculto";
    if (p.status === "esgotado" || p.estoque === 0) return "esgotado";
    return "ativo";
  }
  function fotoDe(p) {
    if (p.foto) return p.foto;
    if (typeof cfg.fotoDePeca === "function") { try { return cfg.fotoDePeca(p) || ""; } catch (e) { return ""; } }
    return "";
  }
  function formatarPreco(v) {
    return "R$ " + Number(v).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function contarPostagens() {
    var posts = lerJSON(cfg.chavePosts || "", []);
    var n = Array.isArray(posts) ? posts.length : 0;
    if (cfg.postsModo === "soma-exemplos") return n + (cfg.postsExemplo || 0);
    return n || (cfg.postsExemplo || 0);
  }

  /* ---------- dashboard ---------- */
  function desenharDashboard(pecas) {
    var box = $("estDashboard");
    if (!box) return;
    var ativas = pecas.filter(function (p) { return statusEfetivo(p) === "ativo"; }).length;
    var estoqueTotal = pecas.reduce(function (s, p) { return s + (p.estoque || 0); }, 0);
    var semEstoqueInfo = pecas.filter(function (p) { return p.estoque === null; }).length;
    var baixas = pecas.filter(function (p) { return p.estoque !== null && p.estoque > 0 && p.estoque <= LIMITE_BAIXO && p.status !== "oculto"; });
    var esgotadas = pecas.filter(function (p) { return statusEfetivo(p) === "esgotado"; });
    var cartoes = [
      { rotulo: "Peças cadastradas", valor: pecas.length, nota: "no seu cadastro" },
      { rotulo: "Peças ativas", valor: ativas, nota: "aparecendo na coleção" },
      { rotulo: "Estoque total", valor: estoqueTotal, nota: semEstoqueInfo ? semEstoqueInfo + (semEstoqueInfo === 1 ? " peça sem estoque informado" : " peças sem estoque informado") : "unidades somadas" },
      { rotulo: "Estoque baixo", valor: baixas.length, nota: "com " + LIMITE_BAIXO + " ou menos", alerta: baixas.length > 0 },
      { rotulo: "Esgotadas", valor: esgotadas.length, nota: "sem venda na página", alerta: esgotadas.length > 0 },
      { rotulo: "Postagens na vitrine", valor: contarPostagens(), nota: "novidades publicadas" }
    ];
    box.innerHTML = cartoes.map(function (c) {
      return '<div class="est-metrica' + (c.alerta ? " est-metrica-alerta" : "") + '">' +
        '<span class="est-metrica-valor">' + c.valor + "</span>" +
        '<span class="est-metrica-rotulo">' + c.rotulo + "</span>" +
        '<span class="est-metrica-nota">' + escapar(c.nota) + "</span></div>";
    }).join("");

    var alertas = $("estAlertas");
    if (alertas) {
      var itens = esgotadas.map(function (p) { return { p: p, tipo: "esgotada" }; })
        .concat(baixas.map(function (p) { return { p: p, tipo: "baixa" }; }));
      alertas.hidden = !itens.length;
      alertas.innerHTML = itens.length
        ? "<strong>Atenção ao estoque:</strong> " + itens.map(function (i) {
            return escapar(i.p.nome) + (i.tipo === "esgotada" ? " (esgotada)" : " (só " + i.p.estoque + ")");
          }).join(" · ")
        : "";
    }
  }
  window.atualizarDashboardEstoque = function () { desenharDashboard(carregarPecas()); };

  /* ---------- lista com busca e filtros ---------- */
  function categoriasDe(pecas) {
    var vistas = {};
    (cfg.categorias || []).concat(pecas.map(function (p) { return p.categoria; })).forEach(function (c) {
      if (c) vistas[c] = true;
    });
    return Object.keys(vistas);
  }
  function preencherCategorias(pecas) {
    var filtro = $("estFiltroCategoria"), lista = $("estCategorias");
    var atual = filtro ? filtro.value : "";
    var cats = categoriasDe(pecas);
    if (filtro) {
      filtro.innerHTML = '<option value="">Todas as categorias</option>' + cats.map(function (c) {
        return '<option value="' + escapar(c) + '"' + (c === atual ? " selected" : "") + ">" + escapar(c) + "</option>";
      }).join("");
    }
    if (lista) lista.innerHTML = cats.map(function (c) { return '<option value="' + escapar(c) + '">'; }).join("");
  }

  var ROTULO_STATUS = { ativo: "Ativa", esgotado: "Esgotada", oculto: "Oculta" };

  function desenharLista(pecas) {
    var box = $("estLista");
    if (!box) return;
    var busca = ($("estBusca").value || "").trim().toLowerCase();
    var fCat = $("estFiltroCategoria").value;
    var fStatus = $("estFiltroStatus").value;
    var visiveis = pecas.filter(function (p) {
      var texto = (p.nome + " " + p.categoria + " " + p.marca).toLowerCase();
      return (!busca || texto.indexOf(busca) >= 0) &&
        (!fCat || p.categoria === fCat) &&
        (!fStatus || statusEfetivo(p) === fStatus);
    });
    $("estContagem").textContent = visiveis.length === pecas.length
      ? pecas.length + (pecas.length === 1 ? " peça cadastrada" : " peças cadastradas")
      : "Mostrando " + visiveis.length + " de " + pecas.length + " peças";

    if (!visiveis.length) {
      box.innerHTML = '<p class="est-vazia">Nenhuma peça encontrada. Ajuste a busca ou cadastre uma peça nova no formulário.</p>';
      return;
    }
    box.innerHTML = visiveis.map(function (p) {
      var st = statusEfetivo(p);
      var foto = fotoDe(p);
      var estoqueTxt = p.estoque === null ? "Estoque a informar"
        : p.estoque === 0 ? "Sem estoque"
        : p.estoque + (p.estoque === 1 ? " unidade" : " unidades");
      var selos = '<span class="est-selo est-selo-' + st + '">' + ROTULO_STATUS[st] + "</span>";
      if (p.estoque !== null && p.estoque > 0 && p.estoque <= LIMITE_BAIXO && st !== "oculto") {
        selos += '<span class="est-selo est-selo-baixo">Estoque baixo</span>';
      }
      return '<article class="est-item' + (st === "oculto" ? " est-item-oculto" : "") + '" data-id="' + escapar(p.id) + '">' +
        (foto ? '<img class="est-thumb" src="' + escapar(foto) + '" alt="">'
              : '<span class="est-thumb est-thumb-vazia" aria-hidden="true">' + escapar((p.nome || "?").charAt(0)) + "</span>") +
        '<div class="est-item-info">' +
          "<strong>" + escapar(p.nome) + "</strong>" +
          '<span class="est-item-meta">' + escapar([p.marca, p.categoria].filter(Boolean).join(" · ")) +
            (p.tamanhos.length ? " · Tam. " + escapar(p.tamanhos.join(", ")) : "") + "</span>" +
          '<span class="est-item-meta">' + estoqueTxt +
            (p.preco !== null && !isNaN(p.preco) ? " · " + formatarPreco(p.preco) : " · preço a informar") + "</span>" +
          '<span class="est-selos">' + selos + "</span>" +
        "</div>" +
        '<div class="est-item-acoes">' +
          '<span class="est-stepper" aria-label="Ajustar estoque de ' + escapar(p.nome) + '">' +
            '<button type="button" data-menos="' + escapar(p.id) + '" aria-label="Diminuir estoque">−</button>' +
            "<span>" + (p.estoque === null ? "—" : p.estoque) + "</span>" +
            '<button type="button" data-mais="' + escapar(p.id) + '" aria-label="Aumentar estoque">+</button>' +
          "</span>" +
          '<button type="button" class="est-btn-mini" data-editar="' + escapar(p.id) + '">Editar</button>' +
          '<button type="button" class="est-btn-mini est-btn-excluir" data-excluir="' + escapar(p.id) + '">Excluir</button>' +
        "</div></article>";
    }).join("");

    box.querySelectorAll("[data-mais],[data-menos]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-mais") || btn.getAttribute("data-menos");
        var delta = btn.hasAttribute("data-mais") ? 1 : -1;
        var todas = carregarPecas();
        todas.forEach(function (p) {
          if (p.id === id) {
            p.estoque = Math.max(0, (p.estoque || 0) + delta);
            if (p.estoque > 0 && p.status === "esgotado") p.status = "ativo";
          }
        });
        salvarPecas(todas); redesenhar();
      });
    });
    box.querySelectorAll("[data-editar]").forEach(function (btn) {
      btn.addEventListener("click", function () { iniciarEdicao(btn.getAttribute("data-editar")); });
    });
    box.querySelectorAll("[data-excluir]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-excluir");
        var todas = carregarPecas();
        var alvo = todas.filter(function (p) { return p.id === id; })[0];
        if (!alvo) return;
        if (!window.confirm('Excluir "' + alvo.nome + '" do cadastro? Ela também sai da coleção da página.')) return;
        salvarPecas(todas.filter(function (p) { return p.id !== id; }));
        if (alvo.daColecao) {
          var excluidas = carregarExcluidas();
          if (excluidas.indexOf(id) < 0) { excluidas.push(id); gravarJSON(CHAVE_EXCLUIDAS, excluidas); }
        }
        if (editandoId === id) cancelarEdicao();
        redesenhar();
        toast("Peça excluída do cadastro.");
      });
    });
  }

  function redesenhar() {
    var pecas = carregarPecas();
    desenharDashboard(pecas);
    preencherCategorias(pecas);
    desenharLista(pecas);
  }

  /* ---------- formulário (cadastrar / editar) ---------- */
  var editandoId = null;
  var fotoUpload = "";

  function mostrarPrevia(src) {
    var previa = $("estPrevia");
    if (src) { previa.src = src; previa.hidden = false; }
    else { previa.removeAttribute("src"); previa.hidden = true; }
  }
  function limparFormulario() {
    editandoId = null; fotoUpload = "";
    ["estNome", "estCategoria", "estMarca", "estTamanhos", "estEstoque", "estPreco", "estFotoUrl"].forEach(function (id) { $(id).value = ""; });
    $("estStatus").value = "ativo";
    $("estFoto").value = "";
    $("estErro").hidden = true;
    $("estSalvar").textContent = "Cadastrar peça";
    $("estCancelar").hidden = true;
    $("estFormTitulo").textContent = "Cadastrar peça nova";
    mostrarPrevia("");
  }
  function cancelarEdicao() { limparFormulario(); }
  function iniciarEdicao(id) {
    var p = carregarPecas().filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    editandoId = id; fotoUpload = "";
    $("estNome").value = p.nome;
    $("estCategoria").value = p.categoria;
    $("estMarca").value = p.marca;
    $("estTamanhos").value = p.tamanhos.join(", ");
    $("estEstoque").value = p.estoque === null ? "" : p.estoque;
    $("estPreco").value = p.preco === null || isNaN(p.preco) ? "" : String(p.preco).replace(".", ",");
    $("estStatus").value = p.status;
    $("estFotoUrl").value = p.foto && p.foto.indexOf("data:") !== 0 ? p.foto : "";
    $("estFoto").value = "";
    $("estErro").hidden = true;
    $("estSalvar").textContent = "Salvar alterações";
    $("estCancelar").hidden = false;
    $("estFormTitulo").textContent = "Editar peça";
    mostrarPrevia(fotoDe(p));
    $("estForm").scrollIntoView({ behavior: "smooth", block: "start" });
    $("estNome").focus({ preventScroll: true });
  }
  function erroForm(msg) {
    var e = $("estErro"); e.textContent = msg; e.hidden = false;
  }
  function lerPreco(texto) {
    var t = String(texto || "").trim().replace(/^R\$\s*/i, "");
    if (!t) return null;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    var v = Number(t);
    return isNaN(v) || v < 0 ? NaN : Math.round(v * 100) / 100;
  }
  function reduzirFoto(arquivo, pronto) {
    var url = URL.createObjectURL(arquivo);
    var img = new Image();
    img.onload = function () {
      var max = 900;
      var escala = Math.min(1, max / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      pronto(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = function () { URL.revokeObjectURL(url); pronto(null); };
    img.src = url;
  }

  function ligarFormulario() {
    if (!$("estForm")) return;
    $("estFoto").addEventListener("change", function () {
      var arquivo = this.files && this.files[0];
      if (!arquivo) return;
      if (!/^image\//.test(arquivo.type)) { erroForm("Esse arquivo não é uma foto. Escolha uma imagem da peça."); return; }
      reduzirFoto(arquivo, function (dataUrl) {
        if (!dataUrl) { erroForm("Não consegui ler essa foto. Tente outra imagem."); return; }
        fotoUpload = dataUrl;
        $("estFotoUrl").value = "";
        mostrarPrevia(dataUrl);
      });
    });
    $("estFotoUrl").addEventListener("input", function () {
      if (this.value.trim()) { fotoUpload = ""; mostrarPrevia(this.value.trim()); }
    });
    $("estCancelar").addEventListener("click", cancelarEdicao);
    ["estBusca", "estFiltroCategoria", "estFiltroStatus"].forEach(function (id) {
      $(id).addEventListener("input", function () { desenharLista(carregarPecas()); });
      $(id).addEventListener("change", function () { desenharLista(carregarPecas()); });
    });

    $("estForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var nome = $("estNome").value.trim();
      var categoria = $("estCategoria").value.trim();
      if (!nome || !categoria) { erroForm("Preencha o nome e a categoria da peça."); return; }
      var estoqueTxt = $("estEstoque").value.trim();
      var estoque = estoqueTxt === "" ? null : parseInt(estoqueTxt, 10);
      if (estoque !== null && (isNaN(estoque) || estoque < 0)) { erroForm("O estoque precisa ser um número de unidades (0 ou mais), ou ficar em branco."); return; }
      var preco = lerPreco($("estPreco").value);
      if (isNaN(preco)) { erroForm("Confira o preço: use só números, por exemplo 129,90 — ou deixe em branco."); return; }
      var fotoUrl = $("estFotoUrl").value.trim();
      if (fotoUrl && !/^https?:\/\//i.test(fotoUrl)) { erroForm("O endereço da foto precisa começar com http:// ou https://."); return; }

      var pecas = carregarPecas();
      var dados = {
        nome: nome,
        categoria: categoria,
        marca: $("estMarca").value.trim(),
        tamanhos: $("estTamanhos").value.split(",").map(function (t) { return t.trim(); }).filter(Boolean),
        estoque: estoque,
        preco: preco,
        status: $("estStatus").value
      };
      if (editandoId) {
        var achou = false;
        pecas = pecas.map(function (p) {
          if (p.id !== editandoId) return p;
          achou = true;
          var nova = normalizar(Object.assign({}, p, dados));
          if (fotoUpload) nova.foto = fotoUpload;
          else if (fotoUrl) nova.foto = fotoUrl;
          return nova;
        });
        if (!achou) { erroForm("Essa peça não está mais no cadastro."); return; }
      } else {
        dados.id = "peca-" + Date.now();
        dados.foto = fotoUpload || fotoUrl;
        dados.daColecao = false;
        pecas.unshift(normalizar(dados));
      }
      if (!salvarPecas(pecas)) {
        erroForm("O aparelho ficou sem espaço pra salvar (a foto pode ser grande). Exclua uma postagem ou peça antiga e tente de novo.");
        return;
      }
      var eraEdicao = !!editandoId;
      limparFormulario();
      redesenhar();
      toast(eraEdicao ? "Peça atualizada. Já vale na coleção da página." : "Peça cadastrada. Se estiver ativa, já aparece na coleção.");
    });
  }

  ligarFormulario();
  redesenhar();
})();
