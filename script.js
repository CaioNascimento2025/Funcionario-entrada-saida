const loginScreen = document.getElementById("login-screen");
const dashScreen = document.getElementById("dashboard-screen");
const loadingScreen = document.getElementById("loading-screen");

// Quando abre o site, APENAS VERIFICA
window.onload = async () => {
    const token = localStorage.getItem("meu_token");
    if (token) {
        mostrarLoading(true);
        await comunicarServidor(null, null, token, "verificar");
    }
};

// Quando clica no login, APENAS ENTRA NO PAINEL
async function entrarPainel() {
    const nome = document.getElementById("nome").value;
    const telefone = document.getElementById("telefone").value;

    if (!nome || !telefone) return alert("Preencha tudo!");

    mostrarLoading(true);
    await comunicarServidor(nome, telefone, null, "verificar");
}

// Quando clica no botão dentro do painel, AÍ SIM REGISTRA
async function baterPonto() {
    const token = localStorage.getItem("meu_token");
    mostrarLoading(true);
    await comunicarServidor(null, null, token, "registrar");
}

// Função centralizada para falar com o Node.js
async function comunicarServidor(nome, telefone, token, acao) {
    try {
        const res = await fetch("/ponto", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": token || ""
            },
            // Enviamos a "acao" para o servidor saber o que fazer
            body: JSON.stringify({ nome, telefone, acao }) 
        });

        const data = await res.json();

        if (res.ok) {
            if (data.token) localStorage.setItem("meu_token", data.token);
            exibirDashboard(data);
        } else {
            alert(data.mensagem);
            if (res.status === 401) limparSessao();
        }
    } catch (err) {
        alert("Erro de conexão com o servidor.");
    } finally {
        mostrarLoading(false);
    }
}

// Atualiza a tela baseada no que o servidor respondeu
function exibirDashboard(data) {
    loginScreen.classList.add("hidden");
    dashScreen.classList.remove("hidden");
    
    const primeiroNome = data.nome ? data.nome.split(' ')[0] : "Colaborador";
    document.getElementById("msg-boas-vindas").innerText = `Olá, ${primeiroNome}!`;
    
    const tipoPonto = document.getElementById("tipo-ponto");
    const iconStatus = document.getElementById("icon-status");
    const horaPonto = document.getElementById("hora-ponto");
    const btnAcao = document.getElementById("btn-acao");

    tipoPonto.innerText = data.estadoAtual;

    if (data.proximaAcao === "entrada") {
        iconStatus.innerText = "⏳";
        horaPonto.innerText = "Aguardando registro";
        btnAcao.innerText = "Registrar Entrada 🌅";
        btnAcao.style.display = "block"; // Mostra o botão
    } else if (data.proximaAcao === "saida") {
        iconStatus.innerText = "🏢";
        horaPonto.innerText = `Entrada às ${data.ultimaHora}`;
        btnAcao.innerText = "Registrar Saída 🌇";
        btnAcao.style.display = "block"; // Mostra o botão
    } else if (data.proximaAcao === "finalizado") {
        iconStatus.innerText = "✅";
        horaPonto.innerText = `Saída às ${data.ultimaHora}`;
        btnAcao.style.display = "none"; // Esconde o botão porque já acabou o dia!
        document.getElementById("msg-rodape").innerText = "Sua jornada está completa por hoje.";
    }
}

function mostrarLoading(show) {
    if (show) {
        loginScreen.classList.add("hidden");
        loadingScreen.classList.remove("hidden");
    } else {
        loadingScreen.classList.add("hidden");
    }
}

function limparSessao() {
    localStorage.removeItem("meu_token");
    location.reload();
}
