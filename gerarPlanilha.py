from openpyxl import Workbook
wb = Workbook()
planilha = wb.active
planilha.append(["Nome","Telefone","data","Horario_Entrada","Tipo_entrada","Horario_Saida","Tipo_Saida"])
wb.save("trabalho.xlsx")
