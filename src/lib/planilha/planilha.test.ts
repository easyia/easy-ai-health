import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nomeDaColuna } from "./colunas";
import { gerarCsv, telefoneNacional, type LinhaExportacao } from "./exportar";
import { lerPlanilha } from "./ler";
import {
  cnsValido,
  normalizarData,
  normalizarHora,
  normalizarTelefone,
  normalizarTipo,
} from "./normalizar";
import { PlanilhaInvalida, validarPlanilha } from "./validar";

const HOJE = "2026-12-10";
const CABECALHO = [
  "id_municipio", "nome_completo", "data_nascimento", "telefone_1", "telefone_2", "cns",
  "ubs", "data_consulta", "hora_consulta", "tipo_atendimento", "especialidade",
];

describe("telefone", () => {
  it.each([
    ["(89) 99999-1234", "+5589999991234"],
    ["+55 89 99999-1234", "+5589999991234"],
    ["089999991234", "+5589999991234"],
    [89999991234, "+5589999991234"],
    ["(86) 3221-4455", "+558632214455"],
    ["5586999887766", "+5586999887766"],
  ])("normaliza %s", (entrada, esperado) => {
    expect(normalizarTelefone(entrada)?.e164).toBe(esperado);
  });

  it("acrescenta o nono dígito em celular antigo", () => {
    expect(normalizarTelefone("89 9999-1234")).toEqual({ e164: "+5589999991234", ajustado: true });
  });

  it.each(["", "1234", "(20) 99999-1234", "(89) 99999-9999", "(89) 1234-5678", "(89) 89999-1234"])(
    "recusa %s",
    (entrada) => {
      expect(normalizarTelefone(entrada)).toBeNull();
    },
  );
});

describe("datas e horas", () => {
  it.each([
    ["04/03/1958", "1958-03-04"],
    ["4-3-58", "1958-03-04"],
    ["1958-03-04", "1958-03-04"],
    [new Date(Date.UTC(1958, 2, 4)), "1958-03-04"],
    [21248, "1958-03-04"],
  ])("data %s", (entrada, esperado) => {
    expect(normalizarData(entrada)).toBe(esperado);
  });

  it("recusa data impossível", () => {
    expect(normalizarData("31/02/2026")).toBeNull();
    expect(normalizarData("amanhã")).toBeNull();
  });

  it.each([
    ["8:30", "08:30"],
    ["08h30", "08:30"],
    ["14h", "14:00"],
    ["07:45:00", "07:45"],
    [0.5, "12:00"],
    [new Date(Date.UTC(1899, 11, 30, 9, 15)), "09:15"],
  ])("hora %s", (entrada, esperado) => {
    expect(normalizarHora(entrada)).toBe(esperado);
  });

  it("recusa hora inválida", () => {
    expect(normalizarHora("25:00")).toBeNull();
    expect(normalizarHora("manhã")).toBeNull();
  });
});

describe("outros campos", () => {
  it("valida CNS", () => {
    expect(cnsValido("752601815908302")).toBe(true);
    expect(cnsValido("752601815908303")).toBe(false);
    expect(cnsValido("352601815908302")).toBe(false);
  });

  it("normaliza tipo de atendimento", () => {
    expect(normalizarTipo("Consulta médica")).toBe("consulta");
    expect(normalizarTipo("EXAME")).toBe("exame");
    expect(normalizarTipo("Procedimento")).toBe("procedimento");
    expect(normalizarTipo("vacina")).toBeNull();
  });

  it("reconhece nomes de coluna comuns", () => {
    expect(nomeDaColuna("Nome Completo")).toBe("nome_completo");
    expect(nomeDaColuna("Data de Nascimento")).toBe("data_nascimento");
    expect(nomeDaColuna("Celular")).toBe("telefone_1");
    expect(nomeDaColuna("Horário")).toBe("hora_consulta");
    expect(nomeDaColuna("observação")).toBeNull();
  });
});

describe("validarPlanilha", () => {
  const linha = (mudancas: Partial<Record<string, string>> = {}) =>
    CABECALHO.map((c) => mudancas[c] ?? {
      id_municipio: "A-1",
      nome_completo: "Maria da Silva",
      data_nascimento: "04/03/1958",
      telefone_1: "(89) 99999-1234",
      telefone_2: "",
      cns: "",
      ubs: "UBS Centro",
      data_consulta: "15/12/2026",
      hora_consulta: "08:30",
      tipo_atendimento: "consulta",
      especialidade: "Clínica geral",
    }[c]!);

  it("aceita linha válida e monta o horário local", () => {
    const r = validarPlanilha([CABECALHO, linha()], { ubs: "UBS Centro", hoje: HOJE });
    expect(r.rejeitadas).toEqual([]);
    expect(r.validas).toEqual([
      {
        id_municipio: "A-1",
        nome_completo: "Maria da Silva",
        data_nascimento: "1958-03-04",
        telefone_1: "+5589999991234",
        telefone_2: "",
        cns: "",
        data_hora: "2026-12-15T08:30:00",
        tipo_atendimento: "consulta",
        especialidade: "Clínica geral",
      },
    ]);
  });

  it("explica por que recusou cada linha, com o número da planilha", () => {
    const r = validarPlanilha(
      [
        CABECALHO,
        linha({ telefone_1: "123", data_consulta: "31/02/2026" }),
        linha({ id_municipio: "A-2", ubs: "UBS Vila Nova" }),
        linha({ id_municipio: "A-3", data_nascimento: "01/01/2030" }),
      ],
      { ubs: "UBS Centro", hoje: HOJE },
    );
    expect(r.validas).toHaveLength(0);
    expect(r.rejeitadas).toEqual([
      { linha: 2, mensagens: ["telefone_1 inválido", "data_consulta inválida"] },
      { linha: 3, mensagens: ['ubs "UBS Vila Nova" diferente da UBS escolhida (UBS Centro)'] },
      { linha: 4, mensagens: ["data_nascimento no futuro"] },
    ]);
  });

  it("recusa linha repetida e ignora linhas em branco", () => {
    const r = validarPlanilha(
      [CABECALHO, linha(), CABECALHO.map(() => ""), linha()],
      { ubs: "Centro", hoje: HOJE },
    );
    expect(r.validas).toHaveLength(1);
    expect(r.rejeitadas).toEqual([{ linha: 4, mensagens: ["repete a linha 2 (mesma pessoa e horário)"] }]);
  });

  it("descarta CNS e telefone 2 inválidos com aviso, sem recusar a linha", () => {
    const r = validarPlanilha(
      [CABECALHO, linha({ cns: "123", telefone_2: "abc" })],
      { ubs: "UBS Centro", hoje: HOJE },
    );
    expect(r.validas[0].cns).toBe("");
    expect(r.validas[0].telefone_2).toBe("");
    expect(r.avisos).toEqual([{ linha: 2, mensagens: ["telefone_2 inválido: ignorado", "cns inválido: ignorado"] }]);
  });

  it("recusa a planilha sem colunas obrigatórias", () => {
    expect(() =>
      validarPlanilha([["nome_completo", "telefone_1"], ["Maria", "89999991234"]], { ubs: "x", hoje: HOJE }),
    ).toThrow(/id_municipio, data_nascimento, data_consulta, hora_consulta, tipo_atendimento/);
    expect(() => validarPlanilha([], { ubs: "x", hoje: HOJE })).toThrow(PlanilhaInvalida);
  });
});

describe("lerPlanilha", () => {
  it("lê CSV do Excel em português (ponto e vírgula e Windows-1252)", async () => {
    const texto = `${CABECALHO.join(";")}\r\nA-1;José Araújo;04/03/1958;(89) 99999-1234;;;UBS Centro;15/12/2026;08:30;consulta;\r\n`;
    const bytes = Uint8Array.from(texto, (c) => (c === "é" ? 0xe9 : c === "ú" ? 0xfa : c.charCodeAt(0)));
    const tabela = await lerPlanilha("agenda.csv", bytes);
    const r = validarPlanilha(tabela, { ubs: "UBS Centro", hoje: HOJE });
    expect(r.validas[0].nome_completo).toBe("José Araújo");
  });

  it("lê XLSX com datas, horas e telefone numérico", async () => {
    const bytes = readFileSync(new URL("./__fixtures__/agendamentos.xlsx", import.meta.url));
    const tabela = await lerPlanilha("agenda.xlsx", new Uint8Array(bytes));
    const r = validarPlanilha(tabela, { ubs: "UBS Centro", hoje: HOJE });
    expect(r.validas.map((v) => [v.id_municipio, v.telefone_1, v.telefone_2, v.cns, v.data_hora])).toEqual([
      ["A-100", "+5589999991234", "", "752601815908302", "2026-12-15T08:30:00"],
      ["A-101", "+558934221100", "+5589998887766", "", "2026-12-16T14:00:00"],
    ]);
    expect(r.rejeitadas).toEqual([{ linha: 4, mensagens: ["telefone_1 inválido"] }]);
  });

  it("recusa formatos não aceitos", async () => {
    await expect(lerPlanilha("agenda.xls", Uint8Array.from([0xd0, 0xcf, 0x11]))).rejects.toThrow(/\.xls antigos/);
    await expect(lerPlanilha("agenda.pdf", Uint8Array.from([1, 2, 3]))).rejects.toThrow(/\.csv ou \.xlsx/);
    await expect(lerPlanilha("agenda.csv", new Uint8Array())).rejects.toThrow(/vazio/);
  });
});

describe("exportação", () => {
  const base: LinhaExportacao = {
    id_municipio: "A-1",
    nome_completo: "=HYPERLINK(\"x\")",
    data_nascimento: "1958-03-04",
    telefone_1: "+5589999991234",
    telefone_2: null,
    cns: null,
    ubs: "UBS Centro",
    horario_local: "2026-12-15T08:30:00",
    tipo_atendimento: "consulta",
    especialidade: null,
    resultado_agendamento: "confirmado",
    status_contato: "validado",
    telefone_que_funcionou: "+5589999991234",
    tentativas: 1,
    ultima_tentativa_local: "2026-12-12T10:05:00",
    precisa_de_pessoa: false,
    observacao: "Confirmou; disse \"obrigada\"",
  };

  it("formata telefone no padrão nacional", () => {
    expect(telefoneNacional("+558632214455")).toBe("(86) 3221-4455");
  });

  it("gera CSV para o Excel com as colunas do contrato e sem fórmulas", () => {
    const csv = gerarCsv([base]);
    const [cabecalho, linha] = csv.replace(/^﻿/, "").split("\r\n");
    expect(csv.startsWith("﻿")).toBe(true);
    expect(cabecalho.split(";")).toHaveLength(18);
    expect(linha).toBe(
      [
        "A-1", "\"'=HYPERLINK(\"\"x\"\")\"", "04/03/1958", "(89) 99999-1234", "", "", "UBS Centro",
        "15/12/2026", "08:30", "consulta", "", "confirmado", "validado", "(89) 99999-1234", "1",
        "12/12/2026 10:05", "nao", "\"Confirmou; disse \"\"obrigada\"\"\"",
      ].join(";"),
    );
  });
});
