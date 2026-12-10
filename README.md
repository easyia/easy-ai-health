# easy health.

Painel da Secretaria Municipal de Saúde para o piloto de ligações automáticas na atenção primária:
**confirmação de consultas** e **atualização cadastral** (higienização do telefone) na mesma ligação.
A UBS envia a planilha da agenda, o painel cria a campanha com horário, tentativas e limite de custo,
e devolve uma planilha com o resultado de cada pessoa. O que a ligação não resolve vira pendência para a equipe.

PRD do piloto, protótipo no Figma e decisões ficam no projeto da Easy AI.

## Stack

- Next.js 16 (App Router, Server Actions) + TypeScript + Tailwind 4
- Supabase (Postgres, Auth e RLS por município e UBS), projeto `easy-health` em São Paulo
- Telefonia (ElevenLabs Agents + Twilio): próximo PR

## Rodar localmente

```bash
cp .env.example .env.local   # URL e chave publicável do Supabase
npm install
npm run dev                  # http://localhost:3000
```

No Supabase, em **Authentication → URL Configuration**, deixe `http://localhost:3000` (ou a URL da Vercel)
como Site URL e inclua `<url>/auth/confirmar` em Redirect URLs para o link de acesso por e-mail funcionar.

## Acesso

Ninguém se cadastra sozinho. A Secretaria pede o convite e alguém da Easy AI insere uma linha em
`public.invites` (e-mail, município, UBS e perfil). No primeiro acesso por link de e-mail, o banco cria o
perfil a partir do convite; e-mails sem convite são recusados. Perfis:

| Perfil | Vê | Pode |
| --- | --- | --- |
| Gestão | todas as UBS do município | tudo, inclusive auditoria |
| Coordenação | a própria UBS | importar planilha, criar e pausar campanhas |
| Recepção / Enfermagem | a própria UBS | liberar vaga, assumir e resolver pendências |

## Planilha

Modelo em [`public/modelo-agendamentos.csv`](public/modelo-agendamentos.csv). Aceita CSV (inclusive o do
Excel em português, com ponto e vírgula) e `.xlsx`, até 5 MB e 5.000 linhas. Cada linha recusada volta com
o motivo e o número da linha. Telefones viram E.164; celular antigo sem o nono dígito ganha o 9.

Colunas de entrada: `id_municipio, nome_completo, data_nascimento, telefone_1, telefone_2, cns, ubs,
data_consulta, hora_consulta, tipo_atendimento, especialidade`.
A devolução acrescenta: `resultado_agendamento, status_contato, telefone_que_funcionou, tentativas,
ultima_tentativa, precisa_de_pessoa, observacao`.

## Testes

```bash
npm run lint
npm run typecheck
npm test          # planilha: leitura, validação e exportação
npm run test:db   # RLS e funções do banco num PostgreSQL temporário (precisa do PostgreSQL 15+)
```

## Estrutura

- `supabase/migrations`: tabelas, RLS, funções (`importar_agendamentos`, `criar_campanha`, `liberar_vaga`,
  `atualizar_pendencia`) e visões dos indicadores e da exportação
- `supabase/seed.sql`: Município Demonstração com UBS Centro e UBS Vila Nova, só dados fictícios
- `src/lib/planilha`: leitura e validação da planilha da UBS e CSV de devolução
- `src/app/(painel)`: Painel, Campanhas, Cidadãos, Agendamentos, Pendências, Relatórios e Configurações

## LGPD

A prefeitura é a controladora e a Easy AI, a operadora. Não gravamos áudio: guardamos só o resultado e um
resumo curto sem dado clínico. Cada pessoa da equipe só vê a própria UBS, toda ação relevante vai para
`audit_logs`, e quem recusa contato nunca entra numa campanha.
