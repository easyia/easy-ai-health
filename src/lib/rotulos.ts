import type { Enums } from "./supabase/database.types";

export type Tom = "sucesso" | "alerta" | "erro" | "info" | "neutro";
type Rotulo = { texto: string; tom: Tom };

export const RESULTADO: Record<Enums<"appointment_result">, Rotulo> = {
  pendente: { texto: "Pendente", tom: "neutro" },
  confirmado: { texto: "Confirmado", tom: "sucesso" },
  reagendar: { texto: "Reagendar", tom: "info" },
  cancelar: { texto: "Cancelado", tom: "alerta" },
  sem_contato: { texto: "Sem contato", tom: "neutro" },
};

export const CONTATO: Record<Enums<"contact_status">, Rotulo> = {
  pendente: { texto: "Não verificado", tom: "neutro" },
  validado: { texto: "Validado", tom: "sucesso" },
  desatualizado: { texto: "Desatualizado", tom: "alerta" },
  terceiro: { texto: "Contato de terceiro", tom: "alerta" },
  invalido: { texto: "Inválido", tom: "erro" },
  nao_atendeu: { texto: "Não atendeu", tom: "neutro" },
  recusa: { texto: "Recusou contato", tom: "erro" },
  revisao_manual: { texto: "Revisão manual", tom: "info" },
};

export const PENDENCIA: Record<Enums<"task_kind">, Rotulo> = {
  urgencia: { texto: "Urgência relatada", tom: "erro" },
  reagendamento: { texto: "Reagendamento", tom: "info" },
  terceiro: { texto: "Contato de terceiro", tom: "alerta" },
  demanda_clinica: { texto: "Demanda clínica", tom: "alerta" },
  revisao_manual: { texto: "Revisão manual", tom: "neutro" },
};

export const SITUACAO_PENDENCIA: Record<Enums<"task_status">, Rotulo> = {
  aberta: { texto: "Aberta", tom: "alerta" },
  em_andamento: { texto: "Em andamento", tom: "info" },
  resolvida: { texto: "Resolvida", tom: "sucesso" },
};

export const CAMPANHA: Record<Enums<"campaign_status">, Rotulo> = {
  rascunho: { texto: "Rascunho", tom: "neutro" },
  agendada: { texto: "Agendada", tom: "info" },
  em_andamento: { texto: "Em andamento", tom: "sucesso" },
  pausada: { texto: "Pausada", tom: "alerta" },
  concluida: { texto: "Concluída", tom: "neutro" },
  cancelada: { texto: "Cancelada", tom: "erro" },
};

export const TIPO_CAMPANHA: Record<Enums<"campaign_kind">, string> = {
  confirmacao: "Confirmação de consultas",
  higienizacao: "Atualização cadastral",
};

export const ATENDIMENTO: Record<Enums<"appointment_kind">, string> = {
  consulta: "Consulta",
  exame: "Exame",
  procedimento: "Procedimento",
};

export const PAPEL: Record<Enums<"user_role">, string> = {
  admin: "Administração",
  gestao: "Gestão",
  coordenacao: "Coordenação",
  recepcao: "Recepção",
  enfermagem: "Enfermagem",
};

export const DESTINATARIO: Record<Enums<"recipient_status">, Rotulo> = {
  na_fila: { texto: "Na fila de ligação", tom: "neutro" },
  em_ligacao: { texto: "Em ligação", tom: "info" },
  concluido: { texto: "Concluído", tom: "sucesso" },
  sem_contato: { texto: "Sem contato", tom: "neutro" },
  bloqueado: { texto: "Não ligar", tom: "erro" },
};
