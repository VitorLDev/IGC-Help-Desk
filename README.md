# IGC HelpDesk - Sistema de Gerenciamento de Chamados

Sistema completo de helpdesk para o Instituto de Gestão e Cidadania, com autenticação, controle de acesso baseado em roles (RBAC), gerenciamento de chamados, painéis administrativos e interface moderna responsiva.

## 🚀 Tecnologias

### Backend
- **Node.js + Express + TypeScript**
- **Prisma ORM** com PostgreSQL
- **JWT** para autenticação stateless
- **bcryptjs** para hash de senhas
- **Zod** para validação
- **Express Validator** para validação de rotas

### Frontend
- **React 18 + TypeScript + Vite**
- **Tailwind CSS** para estilização
- **React Router v6** para roteamento
- **React Hook Form** + **Zod** para formulários
- **Chart.js** + **react-chartjs-2** para gráficos
- **Headless UI** para componentes acessíveis
- **Heroicons** para ícones
- **date-fns** para formatação de datas
- **Axios** para requisições HTTP
- **React Hot Toast** para notificações

## 📋 Funcionalidades

### Autenticação e Autorização
- ✅ Login com usuários locais (desenvolvimento)
- ✅ Login Microsoft Entra ID com OAuth 2.0 / OpenID Connect e provisionamento no primeiro acesso
- ✅ JWT com access token + refresh token (httpOnly cookies)
- ✅ RBAC com 3 roles: **Básico**, **Suporte**, **Administrador**
- ✅ Permissões granulares por recurso/ação
- ✅ Proteção de rotas no frontend e backend

### Gestão de Chamados
- ✅ Criação, edição, exclusão de chamados
- ✅ Categorias e subcategorias hierárquicas
- ✅ Prioridades: Baixa, Normal, Alta, Urgente
- ✅ Status: Aberto, Em Triagem, Em Atendimento, Aguardando Usuário, Aguardando Terceiros, Resolvido, Fechado, Reaberto
- ✅ Atribuição de responsável
- ✅ Mensagens (solicitante, suporte, interno, sistema)
- ✅ Histórico completo de alterações
- ✅ Upload e download autenticados de anexos com limite e validação de tipo
- ✅ SLA de resposta e resolução, pausas, monitoramento e alertas
- ✅ Dashboard executivo com métricas de SLA, MTTA/MTTR e satisfação
- ✅ Notificações por Microsoft Graph e Teams via outbox com retry
- ✅ Pesquisa de satisfação com nota, NPS e comentário
- ✅ Filtros avançados, busca, ordenação, paginação

### Dashboards por Role
- **Básico**: Seus chamados, estatísticas pessoais, ações rápidas
- **Suporte**: Todos os chamados, métricas de equipe, gráficos por status/prioridade/categoria/tempo
- **Administrador**: Visão geral do sistema, usuários, relatórios completos

### Painel Administrativo
- ✅ Usuários (CRUD, roles, departamentos)
- ✅ Categorias e Subcategorias
- ✅ Departamentos
- ✅ Roles e Permissões (RBAC)
- ✅ Configurações do Sistema
- ✅ Logs de Auditoria

### Interface
- ✅ Tema Claro/Escuro com persistência
- ✅ Responsivo (desktop, tablet, mobile)
- ✅ Sidebar colapsável
- ✅ Breadcrumbs
- ✅ Notificações em tempo real (estrutura)
- ✅ Componentes acessíveis (ARIA)
- ✅ Animações suaves

## 🛠️ Instalação e Execução

### Pré-requisitos
- Node.js 18+
- npm ou yarn

### Backend
```bash
cd backend
npm install
cp .env.example .env  # Configure as variáveis se necessário
npm run prisma:generate
npm run prisma:deploy
npm run db:seed
npm run dev
```
Servidor inicia em `http://localhost:3001`

O banco principal é PostgreSQL. `prisma:deploy` aplica as migrations; o seed contém somente dados de demonstração e não deve ser executado em produção. A migration PostgreSQL é um baseline para banco novo; não há ETL automático para copiar os dados existentes de SQLite.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Aplicação inicia em `http://localhost:5173`

## 👤 Dados de Desenvolvimento

O comando `npm run db:seed` cria usuários e dados de demonstração para uso local. Não execute esse seed em produção; configure usuários e senhas próprias antes de disponibilizar o sistema.

## 📁 Estrutura do Projeto

```
IGC HelpDesk/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Schema do banco de dados
│   │   └── seed.ts            # Dados iniciais
│   ├── src/
│   │   ├── config/            # Configurações (env, prisma)
│   │   ├── controllers/       # Controladores das rotas
│   │   ├── middleware/        # Middlewares (auth, validation, error)
│   │   ├── routes/            # Definição das rotas
│   │   ├── services/          # Lógica de negócio
│   │   ├── utils/             # Utilitários (crypto, jwt)
│   │   └── index.ts           # Entry point
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/        # Sidebar, Header, MainLayout
│   │   │   └── ui/            # Componentes reutilizáveis
│   │   ├── context/           # AuthContext, ThemeContext
│   │   ├── pages/             # Páginas da aplicação
│   │   │   └── admin/         # Páginas administrativas
│   │   ├── services/          # API client (axios)
│   │   ├── types/             # Tipos TypeScript
│   │   ├── utils/             # Formatters, helpers
│   │   ├── App.tsx            # Rotas principais
│   │   ├── main.tsx           # Entry point
│   │   └── index.css          # Estilos globais (Tailwind)
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
└── README.md
```

## 🔐 Configuração Microsoft Entra ID e notificações

1. Registre a aplicação no Azure Portal
2. Configure a Redirect URI como `https://seu-dominio.com/api/auth/entra/callback`
3. Configure `ENTRA_ID_CLIENT_ID`, `ENTRA_ID_CLIENT_SECRET`, `ENTRA_ID_TENANT_ID` e `ENTRA_ID_REDIRECT_URI` no ambiente do backend.
4. Para e-mail, conceda à aplicação a permissão de aplicação `Mail.Send` no Microsoft Graph e aprovação administrativa. Configure:
```env
MICROSOFT_GRAPH_SENDER=helpdesk@seu-dominio.com
```
5. Para publicar notificações em um canal Teams, configure `TEAMS_WEBHOOK_URL` com um webhook HTTPS autorizado. As notificações são processadas em segundo plano; falhas são registradas e reprocessadas com intervalo crescente.
6. Mantenha `DEMO_MODE=false` em produção.

## 🐘 Execução com Docker Compose

Configure no arquivo `.env` da raiz `POSTGRES_PASSWORD` (senha literal definida no container), `DATABASE_URL` (mesma senha codificada para URL, usando o host `db`), `JWT_SECRET` (mínimo de 32 caracteres) e `FRONTEND_URL` com a origem pública do frontend. Exemplo: `DATABASE_URL=postgresql://helpdesk:minha%40senha@db:5432/igc_helpdesk?schema=public`. Configure também as variáveis Entra/Graph/Teams quando necessárias e execute `docker compose up --build -d`. O backend aplica as migrations na inicialização.

O volume `postgres_data` persiste o banco e `backend_uploads` persiste os anexos; configure backup externo desses volumes antes de produção.

## 📝 Scripts Disponíveis

### Backend
```bash
npm run dev          # Desenvolvimento com hot reload
npm run build        # Compilar TypeScript
npm run start        # Produção
npm run prisma:studio # Interface visual do banco
npm run db:seed      # Popular banco com dados de teste
```

### Frontend
```bash
npm run dev          # Desenvolvimento
npm run build        # Build de produção
npm run preview      # Preview do build
npm run lint         # ESLint
```

## 🔒 Segurança

- Senhas hasheadas com bcrypt (12 rounds)
- JWT com expiração curta (24h) + refresh token (7d)
- Tokens em cookies httpOnly + secure + sameSite
- Validação de entrada no frontend e backend
- Proteção contra SQL Injection (Prisma)
- Headers de segurança (CORS configurado)
- Logs de auditoria para ações sensíveis
- Verificação de permissões no backend (não apenas UI)

## 🎨 Personalização

### Cores (Tailwind)
Edite `frontend/tailwind.config.js` para alterar a paleta de cores.

### Configurações do Sistema
Acesse `/admin/settings` como administrador para configurar:
- Nome do sistema, logo
- Tema padrão
- Notificações
- Limites de upload
- Timeouts de sessão

## 📄 Licença

Proprietário - Instituto de Gestão e Cidadania