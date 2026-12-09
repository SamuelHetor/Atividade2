// Adote um Amigo - script.js
// Usa a Dog CEO API (https://dog.ceo/api) para fotos e raças.

const URL_RACAS = "https://dog.ceo/api/breeds/list/all";
const URL_QUALQUER = "https://dog.ceo/api/breeds/image/random/6";
const TEMPO_LIMITE_MS = 8000;

const NOMES = ["Thor", "Mel", "Bob", "Luna", "Rex", "Amora", "Fred", "Nina", "Toby", "Safira", "Pipoca", "Bela"];
const PORTES = ["Pequeno", "Médio", "Grande"];

// Elementos da página (contrato com o HTML)
const filtroRaca = document.getElementById("filtro-raca");
const botaoBuscar = document.getElementById("botao-buscar");
const status = document.getElementById("status");
const listaCaes = document.getElementById("lista-caes");
const modeloCartao = document.getElementById("modelo-cartao");
const formulario = document.getElementById("formulario");
const caoEscolhido = document.getElementById("cao-escolhido");
const nomeAdotante = document.getElementById("nome-adotante");
const confirmacao = document.getElementById("confirmacao");

// ---------- Funções auxiliares ----------

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function mostrarStatus(texto) {
  status.textContent = texto;
}

// "https://images.dog.ceo/breeds/hound-afghan/n02088094_1003.jpg" -> "hound-afghan"
function extrairRaca(urlFoto) {
  const partes = urlFoto.split("/breeds/")[1].split("/");
  return partes[0];
}

// "hound-afghan" -> "Afghan Hound"; "pug" -> "Pug"
function formatarRaca(slug) {
  const [raca, sub] = slug.split("-");
  const nome = sub ? `${sub} ${raca}` : raca;
  return nome
    .split(" ")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

// ---------- JS 1: fetch com tempo limite e verificação de status ----------

async function buscarJSON(url) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);

  try {
    const resposta = await fetch(url, { signal: controle.signal });
    if (!resposta.ok) {
      throw new Error(`Erro HTTP ${resposta.status}`);
    }
    const dados = await resposta.json();
    if (dados.status !== "success") {
      throw new Error("A API não retornou sucesso.");
    }
    return dados;
  } catch (erro) {
    if (erro.name === "AbortError") {
      throw new Error("A busca demorou demais.");
    }
    throw erro;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- JS 2: buscar fotos de cães ----------

async function buscarCaes(raca) {
  const url = raca
    ? `https://dog.ceo/api/breed/${raca.replace("-", "/")}/images/random/6`
    : URL_QUALQUER;
  const dados = await buscarJSON(url);
  return dados.message; // lista de URLs de fotos
}

// ---------- JS 3: preencher o filtro de raças ----------

async function carregarRacas() {
  try {
    const dados = await buscarJSON(URL_RACAS);
    const racas = dados.message; // { pug: [], hound: ["afghan", ...], ... }

    for (const raca of Object.keys(racas)) {
      const subs = racas[raca];
      if (subs.length === 0) {
        adicionarOpcao(raca);
      } else {
        for (const sub of subs) {
          adicionarOpcao(`${raca}-${sub}`);
        }
      }
    }
  } catch (erro) {
    mostrarStatus("Não foi possível carregar a lista de raças. Você ainda pode buscar cães de qualquer raça.");
    console.error(erro);
  }
}

function adicionarOpcao(slug) {
  const opcao = document.createElement("option");
  opcao.value = slug;
  opcao.textContent = formatarRaca(slug);
  filtroRaca.appendChild(opcao);
}

// ---------- JS 4: montar cartões a partir do template ----------

function criarCartao(urlFoto) {
  const copia = modeloCartao.content.cloneNode(true);
  const raca = formatarRaca(extrairRaca(urlFoto));
  const nome = sortear(NOMES);
  const idade = Math.floor(Math.random() * 14) + 1;
  const porte = sortear(PORTES);

  const foto = copia.querySelector(".cartao-foto");
  foto.src = urlFoto;
  foto.alt = `Foto de ${nome}, cão da raça ${raca}`;

  copia.querySelector(".cartao-nome").textContent = nome;
  copia.querySelector(".cartao-raca").textContent = `Raça: ${raca}`;
  copia.querySelector(".cartao-idade").textContent = `Idade: ${idade} ${idade === 1 ? "ano" : "anos"}`;
  copia.querySelector(".cartao-porte").textContent = `Porte: ${porte}`;

  copia.querySelector(".botao-adotar").addEventListener("click", () => {
    caoEscolhido.value = `${nome} (${raca})`;
    confirmacao.textContent = "";
    document.getElementById("adocao").scrollIntoView({ behavior: "smooth" });
    nomeAdotante.focus({ preventScroll: true });
  });

  return copia;
}

// ---------- JS 5: buscar, exibir e tratar falhas ----------

async function atualizarLista() {
  botaoBuscar.disabled = true;
  mostrarStatus("Carregando cães...");

  try {
    const fotos = await buscarCaes(filtroRaca.value);
    listaCaes.replaceChildren(); // limpa a lista antiga
    for (const foto of fotos) {
      listaCaes.appendChild(criarCartao(foto));
    }
    mostrarStatus("");
  } catch (erro) {
    console.error(erro);
    mostrarStatus("Não foi possível buscar os cães agora. Verifique sua conexão e tente de novo.");
  } finally {
    botaoBuscar.disabled = false; // o botão sempre volta a funcionar
  }
}

botaoBuscar.addEventListener("click", atualizarLista);

// ---------- JS 6: pedido de adoção ----------

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault(); // não recarrega a página

  if (!caoEscolhido.value) {
    confirmacao.textContent = "Escolha um cão clicando em \"Quero adotar\" em um dos cartões.";
    return;
  }

  confirmacao.textContent = `Obrigado, ${nomeAdotante.value.trim()}! Recebemos seu pedido para adotar ${caoEscolhido.value}. Entraremos em contato em breve.`;
  formulario.reset();
});

// ---------- Início ----------

carregarRacas();
atualizarLista();
