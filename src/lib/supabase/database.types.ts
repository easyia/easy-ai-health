// Gerado a partir do banco (Supabase: generate_typescript_types). Não edite à mão.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          citizen_id: string
          health_unit_id: string
          id: string
          import_id: string | null
          kind: Database["public"]["Enums"]["appointment_kind"]
          municipality_id: string
          result: Database["public"]["Enums"]["appointment_result"]
          scheduled_at: string
          slot_released_at: string | null
          specialty: string | null
          updated_at: string
        }
        Insert: {
          citizen_id: string
          health_unit_id: string
          id?: string
          import_id?: string | null
          kind: Database["public"]["Enums"]["appointment_kind"]
          municipality_id: string
          result?: Database["public"]["Enums"]["appointment_result"]
          scheduled_at: string
          slot_released_at?: string | null
          specialty?: string | null
          updated_at?: string
        }
        Update: {
          citizen_id?: string
          health_unit_id?: string
          id?: string
          import_id?: string | null
          kind?: Database["public"]["Enums"]["appointment_kind"]
          municipality_id?: string
          result?: Database["public"]["Enums"]["appointment_result"]
          scheduled_at?: string
          slot_released_at?: string | null
          specialty?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_citizen_id_fkey"
            columns: ["citizen_id"]
            isOneToOne: false
            referencedRelation: "citizens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: number
          municipality_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: never
          municipality_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: never
          municipality_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      call_attempts: {
        Row: {
          conversation_id: string | null
          cost_cents: number
          duration_seconds: number | null
          ended_at: string | null
          health_unit_id: string
          id: string
          municipality_id: string
          phone: string
          recipient_id: string
          started_at: string
          status: Database["public"]["Enums"]["call_status"]
        }
        Insert: {
          conversation_id?: string | null
          cost_cents?: number
          duration_seconds?: number | null
          ended_at?: string | null
          health_unit_id: string
          id?: string
          municipality_id: string
          phone: string
          recipient_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["call_status"]
        }
        Update: {
          conversation_id?: string | null
          cost_cents?: number
          duration_seconds?: number | null
          ended_at?: string | null
          health_unit_id?: string
          id?: string
          municipality_id?: string
          phone?: string
          recipient_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["call_status"]
        }
        Relationships: [
          {
            foreignKeyName: "call_attempts_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_attempts_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_attempts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "campaign_recipients"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_recipients: {
        Row: {
          appointment_id: string | null
          attempts: number
          campaign_id: string
          citizen_id: string
          health_unit_id: string
          id: string
          municipality_id: string
          next_attempt_at: string | null
          status: Database["public"]["Enums"]["recipient_status"]
        }
        Insert: {
          appointment_id?: string | null
          attempts?: number
          campaign_id: string
          citizen_id: string
          health_unit_id: string
          id?: string
          municipality_id: string
          next_attempt_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
        }
        Update: {
          appointment_id?: string | null
          attempts?: number
          campaign_id?: string
          citizen_id?: string
          health_unit_id?: string
          id?: string
          municipality_id?: string
          next_attempt_at?: string | null
          status?: Database["public"]["Enums"]["recipient_status"]
        }
        Relationships: [
          {
            foreignKeyName: "campaign_recipients_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_citizen_id_fkey"
            columns: ["citizen_id"]
            isOneToOne: false
            referencedRelation: "citizens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_recipients_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          agent_id: string | null
          cost_limit_cents: number
          created_at: string
          created_by: string | null
          health_unit_id: string
          id: string
          import_id: string | null
          kind: Database["public"]["Enums"]["campaign_kind"]
          max_attempts: number
          max_concurrent: number
          municipality_id: string
          name: string
          retry_interval_minutes: number
          starts_at: string | null
          status: Database["public"]["Enums"]["campaign_status"]
          use_secondary_phone: boolean
          weekdays: number[]
          window_end: string
          window_start: string
        }
        Insert: {
          agent_id?: string | null
          cost_limit_cents: number
          created_at?: string
          created_by?: string | null
          health_unit_id: string
          id?: string
          import_id?: string | null
          kind: Database["public"]["Enums"]["campaign_kind"]
          max_attempts?: number
          max_concurrent?: number
          municipality_id: string
          name: string
          retry_interval_minutes?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          use_secondary_phone?: boolean
          weekdays?: number[]
          window_end?: string
          window_start?: string
        }
        Update: {
          agent_id?: string | null
          cost_limit_cents?: number
          created_at?: string
          created_by?: string | null
          health_unit_id?: string
          id?: string
          import_id?: string | null
          kind?: Database["public"]["Enums"]["campaign_kind"]
          max_attempts?: number
          max_concurrent?: number
          municipality_id?: string
          name?: string
          retry_interval_minutes?: number
          starts_at?: string | null
          status?: Database["public"]["Enums"]["campaign_status"]
          use_secondary_phone?: boolean
          weekdays?: number[]
          window_end?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaigns_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      citizen_contacts: {
        Row: {
          citizen_id: string
          health_unit_id: string
          id: string
          municipality_id: string
          phone: string
          position: number
          reported_phone: string | null
          status: Database["public"]["Enums"]["contact_status"]
          updated_at: string
        }
        Insert: {
          citizen_id: string
          health_unit_id: string
          id?: string
          municipality_id: string
          phone: string
          position?: number
          reported_phone?: string | null
          status?: Database["public"]["Enums"]["contact_status"]
          updated_at?: string
        }
        Update: {
          citizen_id?: string
          health_unit_id?: string
          id?: string
          municipality_id?: string
          phone?: string
          position?: number
          reported_phone?: string | null
          status?: Database["public"]["Enums"]["contact_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "citizen_contacts_citizen_id_fkey"
            columns: ["citizen_id"]
            isOneToOne: false
            referencedRelation: "citizens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_contacts_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizen_contacts_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      citizens: {
        Row: {
          birth_date: string
          cns: string | null
          created_at: string
          external_id: string
          full_name: string
          health_unit_id: string
          id: string
          municipality_id: string
          updated_at: string
        }
        Insert: {
          birth_date: string
          cns?: string | null
          created_at?: string
          external_id: string
          full_name: string
          health_unit_id: string
          id?: string
          municipality_id: string
          updated_at?: string
        }
        Update: {
          birth_date?: string
          cns?: string | null
          created_at?: string
          external_id?: string
          full_name?: string
          health_unit_id?: string
          id?: string
          municipality_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "citizens_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "citizens_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_preferences: {
        Row: {
          citizen_id: string
          health_unit_id: string
          municipality_id: string
          opted_out_at: string
          reason: string | null
        }
        Insert: {
          citizen_id: string
          health_unit_id: string
          municipality_id: string
          opted_out_at?: string
          reason?: string | null
        }
        Update: {
          citizen_id?: string
          health_unit_id?: string
          municipality_id?: string
          opted_out_at?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_preferences_citizen_id_fkey"
            columns: ["citizen_id"]
            isOneToOne: true
            referencedRelation: "citizens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_preferences_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_preferences_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_tasks: {
        Row: {
          appointment_id: string | null
          assigned_to: string | null
          campaign_id: string | null
          citizen_id: string
          created_at: string
          health_unit_id: string
          id: string
          kind: Database["public"]["Enums"]["task_kind"]
          municipality_id: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          summary: string
        }
        Insert: {
          appointment_id?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          citizen_id: string
          created_at?: string
          health_unit_id: string
          id?: string
          kind: Database["public"]["Enums"]["task_kind"]
          municipality_id: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          summary: string
        }
        Update: {
          appointment_id?: string | null
          assigned_to?: string | null
          campaign_id?: string | null
          citizen_id?: string
          created_at?: string
          health_unit_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["task_kind"]
          municipality_id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_tasks_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_citizen_id_fkey"
            columns: ["citizen_id"]
            isOneToOne: false
            referencedRelation: "citizens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_up_tasks_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      health_units: {
        Row: {
          code: string | null
          created_at: string
          id: string
          municipality_id: string
          name: string
        }
        Insert: {
          code?: string | null
          created_at?: string
          id?: string
          municipality_id: string
          name: string
        }
        Update: {
          code?: string | null
          created_at?: string
          id?: string
          municipality_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_units_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      imports: {
        Row: {
          created_at: string
          created_by: string | null
          file_name: string
          health_unit_id: string
          id: string
          municipality_id: string
          rejected_count: number
          row_count: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          file_name: string
          health_unit_id: string
          id?: string
          municipality_id: string
          rejected_count?: number
          row_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_name?: string
          health_unit_id?: string
          id?: string
          municipality_id?: string
          rejected_count?: number
          row_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "imports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imports_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "imports_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      interaction_results: {
        Row: {
          appointment_result: Database["public"]["Enums"]["appointment_result"] | null
          call_attempt_id: string
          contact_status: Database["public"]["Enums"]["contact_status"] | null
          created_at: string
          health_unit_id: string
          id: string
          municipality_id: string
          needs_human: boolean
          summary: string | null
        }
        Insert: {
          appointment_result?: Database["public"]["Enums"]["appointment_result"] | null
          call_attempt_id: string
          contact_status?: Database["public"]["Enums"]["contact_status"] | null
          created_at?: string
          health_unit_id: string
          id?: string
          municipality_id: string
          needs_human?: boolean
          summary?: string | null
        }
        Update: {
          appointment_result?: Database["public"]["Enums"]["appointment_result"] | null
          call_attempt_id?: string
          contact_status?: Database["public"]["Enums"]["contact_status"] | null
          created_at?: string
          health_unit_id?: string
          id?: string
          municipality_id?: string
          needs_human?: boolean
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interaction_results_call_attempt_id_fkey"
            columns: ["call_attempt_id"]
            isOneToOne: true
            referencedRelation: "call_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interaction_results_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interaction_results_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          email: string
          full_name: string
          health_unit_id: string | null
          municipality_id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          health_unit_id?: string | null
          municipality_id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          health_unit_id?: string | null
          municipality_id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "invites_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      municipalities: {
        Row: {
          created_at: string
          id: string
          name: string
          state: string
          timezone: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          state: string
          timezone?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          state?: string
          timezone?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          health_unit_id: string | null
          id: string
          municipality_id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          full_name: string
          health_unit_id?: string | null
          id: string
          municipality_id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          full_name?: string
          health_unit_id?: string | null
          id?: string
          municipality_id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_health_unit_id_fkey"
            columns: ["health_unit_id"]
            isOneToOne: false
            referencedRelation: "health_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      calls_per_day: {
        Row: {
          answered: number | null
          calls: number | null
          cost_cents: number | null
          day: string | null
          health_unit_id: string | null
          municipality_id: string | null
        }
        Relationships: []
      }
      campaign_export: {
        Row: {
          campaign_id: string | null
          cns: string | null
          data_nascimento: string | null
          especialidade: string | null
          health_unit_id: string | null
          horario_local: string | null
          id_municipio: string | null
          municipality_id: string | null
          nome_completo: string | null
          observacao: string | null
          precisa_de_pessoa: boolean | null
          resultado_agendamento: Database["public"]["Enums"]["appointment_result"] | null
          situacao_na_campanha: Database["public"]["Enums"]["recipient_status"] | null
          status_contato: Database["public"]["Enums"]["contact_status"] | null
          telefone_1: string | null
          telefone_2: string | null
          telefone_que_funcionou: string | null
          tentativas: number | null
          tipo_atendimento: Database["public"]["Enums"]["appointment_kind"] | null
          ubs: string | null
          ultima_tentativa_local: string | null
        }
        Relationships: []
      }
      campaign_overview: {
        Row: {
          cost_cents: number | null
          cost_limit_cents: number | null
          created_at: string | null
          finished: number | null
          health_unit_id: string | null
          health_unit_name: string | null
          id: string | null
          kind: Database["public"]["Enums"]["campaign_kind"] | null
          municipality_id: string | null
          name: string | null
          recipients: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["campaign_status"] | null
        }
        Relationships: []
      }
    }
    Functions: {
      atualizar_pendencia: {
        Args: { p_acao: string; p_task_id: string }
        Returns: undefined
      }
      can_manage: {
        Args: { p_health_unit: string; p_municipality: string }
        Returns: boolean
      }
      can_see: {
        Args: { p_health_unit: string; p_municipality: string }
        Returns: boolean
      }
      criar_campanha: {
        Args: {
          p_cost_limit_cents: number
          p_import_id: string
          p_kind: Database["public"]["Enums"]["campaign_kind"]
          p_max_attempts: number
          p_max_concurrent: number
          p_name: string
          p_retry_interval_minutes: number
          p_starts_at: string
          p_use_secondary_phone: boolean
          p_weekdays: number[]
          p_window_end: string
          p_window_start: string
        }
        Returns: string
      }
      current_municipality_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      importar_agendamentos: {
        Args: {
          p_file_name: string
          p_health_unit_id: string
          p_rejected?: number
          p_rows: Json
        }
        Returns: Json
      }
      liberar_vaga: { Args: { p_appointment_id: string }; Returns: undefined }
    }
    Enums: {
      appointment_kind: "consulta" | "exame" | "procedimento"
      appointment_result: "pendente" | "confirmado" | "reagendar" | "cancelar" | "sem_contato"
      call_status: "iniciada" | "atendida" | "nao_atendeu" | "ocupado" | "falhou"
      campaign_kind: "confirmacao" | "higienizacao"
      campaign_status:
        | "rascunho"
        | "agendada"
        | "em_andamento"
        | "pausada"
        | "concluida"
        | "cancelada"
      contact_status:
        | "pendente"
        | "validado"
        | "desatualizado"
        | "terceiro"
        | "invalido"
        | "nao_atendeu"
        | "recusa"
        | "revisao_manual"
      recipient_status: "na_fila" | "em_ligacao" | "concluido" | "sem_contato" | "bloqueado"
      task_kind: "urgencia" | "reagendamento" | "terceiro" | "demanda_clinica" | "revisao_manual"
      task_status: "aberta" | "em_andamento" | "resolvida"
      user_role: "admin" | "gestao" | "coordenacao" | "recepcao" | "enfermagem"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof (PublicSchema["Tables"] & PublicSchema["Views"])> =
  (PublicSchema["Tables"] & PublicSchema["Views"])[T] extends { Row: infer R } ? R : never

export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]
