const express = require("express");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const path = require("path");
const ExcelJS = require('exceljs');
require("dotenv").config()
const app = express();
//vai definir sua chave secreta aqui
const SECRET = process.env.JWT_SECRET;
const CSV_FILE = "dados.csv";

app.use(express.json());
app.use(express.static(__dirname));

const getHoje = () => new Date().toLocaleDateString('pt-BR');
const getHora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

app.post("/ponto", async (req, res) => {
    let nomeReq = req.body.nome || "";
    let telefoneReq = req.body.telefone || "";
    let acao = req.body.acao || "verificar"; // Pega a ação enviada pelo script.js
    const token = req.headers["authorization"];

    let usuarioIdentificado = null;

    // 1. Identificação do Usuário
    if (token) {
        try {
            const decodificado = jwt.verify(token, SECRET);
            usuarioIdentificado = { nome: decodificado.nome, telefone: decodificado.telefone };
        } catch (e) {
            return res.status(401).json({ mensagem: "Sessão expirada. Logue novamente." });
        }
    } else {
        const nomeLimpo = String(nomeReq).replace(/[^a-zA-ZÀ-ÿ\s]/g, "").trim();
        const telefoneLimpo = String(telefoneReq).replace(/\D/g, "");

        if (!nomeLimpo || !telefoneLimpo) return res.status(400).json({ mensagem: "Dados inválidos." });

        try {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile("funcionarios.xlsx");
            const planilha = workbook.worksheets[0];
            let autorizado = false;

            planilha.eachRow((row, rowNumber) => {
                if (rowNumber > 1) { 
                    let nExcel = String(row.getCell(1).value).trim().toLowerCase();
                    let tExcel = String(row.getCell(2).value).replace(/\D/g, "");
                    if (tExcel === telefoneLimpo && nExcel === nomeLimpo.toLowerCase()) {
                        autorizado = true;
                    }
                }
            });

            if (!autorizado) return res.status(403).json({ mensagem: "Funcionário não encontrado no cadastro." });
            usuarioIdentificado = { nome: nomeLimpo, telefone: telefoneLimpo };
        } catch (err) {
            return res.status(500).json({ mensagem: "Erro ao ler banco de dados Excel." });
        }
    }

    // 2. Leitura do CSV para saber o status atual
    try {
        if (!fs.existsSync(CSV_FILE)) fs.writeFileSync(CSV_FILE, "Nome,Telefone,Data,Hora,Tipo\n");

        const logs = fs.readFileSync(CSV_FILE, "utf-8").split("\n").filter(linha => linha.trim() !== "");
        const hoje = getHoje();

        const registrosHoje = logs.filter(linha => {
            const col = linha.split(",");
            return col[1] === usuarioIdentificado.telefone && col[2] === hoje;
        });

        let proximaAcao = "entrada";
        let estadoAtual = "Nenhum registro hoje";
        let ultimaHora = "--:--";

        if (registrosHoje.length === 1) {
            proximaAcao = "saida";
            estadoAtual = "Trabalhando";
            ultimaHora = registrosHoje[0].split(",")[3]; // Pega a hora da entrada
        } else if (registrosHoje.length >= 2) {
            proximaAcao = "finalizado";
            estadoAtual = "Jornada Concluída";
            ultimaHora = registrosHoje[1].split(",")[3]; // Pega a hora da saída
        }

        const novoToken = jwt.sign(usuarioIdentificado, SECRET, { expiresIn: '12h' });

        // SE A AÇÃO FOR APENAS VERIFICAR (Entrou no site ou logou agora)
        if (acao === "verificar") {
            return res.json({
                nome: usuarioIdentificado.nome,
                estadoAtual,
                proximaAcao,
                ultimaHora,
                token: novoToken
            });
        }

        // SE A AÇÃO FOR REGISTRAR (Clicou no botão bater ponto)
        if (proximaAcao === "finalizado") {
            return res.status(400).json({ mensagem: "Você já completou sua jornada hoje!" });
        }

        const horaAtual = getHora();
        const novaLinha = `${usuarioIdentificado.nome},${usuarioIdentificado.telefone},${hoje},${horaAtual},${proximaAcao}\n`;
        fs.appendFileSync(CSV_FILE, novaLinha);

        // Responde com o novo status atualizado
        res.json({
            nome: usuarioIdentificado.nome,
            estadoAtual: proximaAcao === "entrada" ? "Trabalhando" : "Jornada Concluída",
            proximaAcao: proximaAcao === "entrada" ? "saida" : "finalizado",
            ultimaHora: horaAtual,
            token: novoToken
        });

    } catch (err) {
        res.status(500).json({ mensagem: "Erro interno ao processar." });
    }
});
//vai colocar sua porta padrão 3000
app.listen(process.env.PORT, () => console.log("Servidor rodando localhost:${process.env.PORT}"));
