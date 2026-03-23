from openpyxl import load_workbook
import os

# Nome dos arquivos
excel_file = "trabalho.xlsx"
csv_file = "dados.csv"

# Carrega o Excel
wb = load_workbook(excel_file)
planilha = wb.active

# Criamos listas para busca, mas precisamos saber em qual LINHA cada um está
nomes = [nome.value for nome in planilha["A"] if nome.row > 1]
telefones = [str(telefone.value) for telefone in planilha["B"] if telefone.row > 1]

if not os.path.exists(csv_file):
    print("Arquivo CSV não encontrado!")
else:
    with open(csv_file, "r", encoding="utf-8") as arquivo:
        for linha_texto in arquivo:
            # Ignora linhas vazias ou o cabeçalho do CSV se existir
            if not linha_texto.strip() or linha_texto.startswith("Nome"):
                continue
                
            colunas = linha_texto.strip().split(",")
            nome_csv = colunas[0]
            telefone_csv = colunas[1]
            # data_csv = colunas[2] # Não usado no append direto, mas está na lista
            horario_csv = colunas[3]
            tipo_csv = colunas[4]

            # 1. Se NÃO está no Excel, adiciona uma nova linha (Entrada)
            if nome_csv not in nomes:
                planilha.append(colunas)
                # IMPORTANTE: Atualiza a lista para o próximo loop não duplicar
                nomes.append(nome_csv)
                telefones.append(telefone_csv)
                print(f"Adicionado: {nome_csv}")

            # 2. Se JÁ ESTÁ no Excel e o tipo é 'saida', atualiza colunas F e G
            elif tipo_csv.lower() == "saida":
                try:
                    indice = nomes.index(nome_csv)
                    # Ajuste do índice: +2 (1 para compensar o 0-index e 1 pelo cabeçalho)
                    linha_excel = indice + 2
                    
                    # Coluna F (6) e G (7)
                    planilha.cell(row=linha_excel, column=6).value = horario_csv
                    planilha.cell(row=linha_excel, column=7).value = tipo_csv
                    print(f"Saída registrada: {nome_csv}")
                except ValueError:
                    pass

    wb.save(excel_file)
    print("Processo concluído com sucesso!")
