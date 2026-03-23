from openpyxl import load_workbook

# 1. Carrega o arquivo que já existe (NÃO use Workbook() aqui)
wb = load_workbook("funcionarios.xlsx")
planilha = wb.active 

# 2. Adiciona os dados (Eles vão para as próximas linhas vazias)

#ex planilha.append(["caio","12345678"]

# 3. Pega os nomes (Coluna A)
nomes = [celula.value for celula in planilha["A"] if celula.row > 1]


# 5. Salva as alterações no mesmo arquivo
wb.save("funcionarios.xlsx")
