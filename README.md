# FlowTCC

Sistema web para gestão de TCC: acompanhamento de orientandos, entregas com histórico de versões, prazos, reuniões e avisos.

> Projeto em construção.

## Estrutura

```
Projeto-Gabriela-TCC/
├── apps/
│   ├── web/        Front-end (Next.js + React + Tailwind)
│   └── api/        Back-end (NestJS + Prisma + PostgreSQL)
├── packages/
│   └── shared/     Tipos e constantes usados por web e api
├── package.json
└── pnpm-workspace.yaml
```

## Requisitos para rodar

- Git
- Node.js 20 ou mais novo
- pnpm (`npm install -g pnpm`)
- Docker Desktop (banco de dados)

## Como rodar

```
git clone https://github.com/bernardosubtil/Projeto-Gabriela-TCC.git
cd Projeto-Gabriela-TCC
pnpm install
```

O `pnpm install` já gera o client do Prisma. Na primeira vez, suba o banco e prepare a API:

```
docker compose up -d
cp apps/api/.env.example apps/api/.env
pnpm --filter api db:migrate
pnpm --filter api db:seed:demo
```

O seed de demonstração cria quatro perfis (coordenação, orientador, aluna e avaliadora), todos com a senha `Senha@1234`.

Front-end: `pnpm dev:web` (http://localhost:3000)
Back-end: `pnpm dev:api` (http://localhost:3001)

Os arquivos enviados pelos alunos ficam em `apps/api/uploads/` (pasta definida por `UPLOAD_DIR` no `.env`, fora do Git).

## Versão publicada

- Front-end: https://flowtcc.vercel.app
- API: https://flowtcc-api.vercel.app
- Banco: PostgreSQL no Supabase (São Paulo); os arquivos das entregas ficam no Supabase Storage

Os dois apps ficam em projetos separados na Vercel (raiz `apps/web` e `apps/api`). A API sobe como uma função única: `pnpm --filter api build:vercel` compila o Nest e gera o pacote em `apps/api/.vercel/output`. Como a Vercel limita o corpo da requisição a 4,5 MB, o projeto limita cada arquivo a 4 MB para reservar espaço ao envelope multipart.

## O que já funciona

| Requisito                     | Quem usa                         | O que faz                                                                                                                                           |
| ----------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF01 Login e cadastro         | Todos / Coordenação              | Login com JWT e telas protegidas por papel; a coordenação cadastra e lista alunos, orientadores, avaliadores e coordenadores na tela Usuários       |
| RF02 Cadastro do TCC          | Aluno                            | Título, resumo, área e escolha do orientador entre os que têm vaga                                                                                  |
| RF04 Entregas e versões       | Aluno / Orientador               | Envio de PDF ou DOCX (até 4 MB) por capítulo, histórico de versões, download, aprovação ou pedido de correção com comentário                        |
| RF06 Agenda e atas de reunião | Aluno / Orientador               | Marca reuniões (data, horário, duração, online ou presencial), cancela as que não aconteceram e registra a ata de cada uma; a outra parte é avisada |
| RF08 Histórico do TCC         | Aluno / Orientador / Coordenação | Linha do tempo com orientações, entregas, avaliações, prazos cumpridos e reuniões; orientadores anteriores continuam consultando, só para leitura   |
| RF10 Contato do aluno         | Aluno / Orientador               | Telefone/WhatsApp do aluno no cadastro; o aluno atualiza no painel e o orientador vê e-mail e WhatsApp de cada orientando                           |
| RF11 Troca de orientador      | Coordenação                      | Troca o orientador do TCC com motivo; o histórico de orientação fica registrado                                                                     |
| Prazos e marcos               | Orientador / Coordenação         | Marcos por aluno (qualificação, entrega parcial, defesa), prazos gerais do curso, calendário e situação (em dia, próximo, atrasado, cumprido)       |
| Etapas do TCC                 | Aluno / Orientador               | O TCC é dividido em etapas (pesquisas, capítulos, TCC completo); cada etapa muda de situação conforme as versões são enviadas e avaliadas          |
| Disponibilidade do orientador | Orientador / Aluno               | O orientador monta a grade semanal de horários e bloqueia datas; o aluno só consegue marcar reunião dentro dela                                     |
| Banca                         | Aluno / Coordenação / Avaliador  | Com o TCC completo aprovado, o aluno ou a coordenação aciona a banca; cada avaliador registra o resultado e as entregas ficam bloqueadas no período |
| Avisos                        | Todos                            | Avisos automáticos de prazos, entregas e trocas de orientador; comunicados da coordenação                                                           |
| RF09 Avisos por e-mail        | Todos                            | Cada aviso do painel também chega por e-mail (Gmail SMTP, em cópia oculta, com link para a tela); liga com `SMTP_USER` e `SMTP_PASS`               |

## Como contribuir

- Não faça push direto na `main`. Crie uma branch por tarefa, por exemplo `feat/rf04-upload-versao`.
- Abra um Pull Request e peça a revisão de pelo menos uma pessoa.
- Só faça o merge depois da aprovação.
- Mensagens de commit no padrão: `feat:`, `fix:`, `docs:`, `chore:`.
- Nunca suba senhas ou o arquivo `.env`.

## Requisitos do sistema

Os requisitos funcionais (RF01 a RF13) e não funcionais (RNF01 a RNF08) estão nas issues do repositório.
