import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...');

  await prisma.ticketMessage.deleteMany();
  await prisma.ticketAttachment.deleteMany();
  await prisma.ticketHistory.deleteMany();
  await prisma.ticketAssignment.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.user.deleteMany();
  await prisma.ticketSubcategory.deleteMany();
  await prisma.ticketCategory.deleteMany();
  await prisma.department.deleteMany();
  await prisma.systemSetting.deleteMany();

  console.log('🧹 Dados antigos removidos');

  const passwordHash = await hashPassword('123456');
  const testeHash = await hashPassword('teste');

  const deptTI = await prisma.department.create({
    data: { name: 'Tecnologia da Informação', description: 'Departamento de TI' },
  });
  const deptRH = await prisma.department.create({
    data: { name: 'Recursos Humanos', description: 'Departamento de RH' },
  });
  const deptFin = await prisma.department.create({
    data: { name: 'Financeiro', description: 'Departamento Financeiro' },
  });
  const deptAdm = await prisma.department.create({
    data: { name: 'Administrativo', description: 'Departamento Administrativo' },
  });

  console.log('🏢 Departamentos criados');

  const permissions = await Promise.all([
    prisma.permission.create({ data: { name: 'tickets:create', resource: 'tickets', action: 'create', description: 'Criar chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:read:own', resource: 'tickets', action: 'read:own', description: 'Visualizar próprios chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:read:all', resource: 'tickets', action: 'read:all', description: 'Visualizar todos os chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:update:own', resource: 'tickets', action: 'update:own', description: 'Atualizar próprios chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:update:all', resource: 'tickets', action: 'update:all', description: 'Atualizar qualquer chamado' } }),
    prisma.permission.create({ data: { name: 'tickets:delete', resource: 'tickets', action: 'delete', description: 'Excluir chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:assign', resource: 'tickets', action: 'assign', description: 'Atribuir chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:change-status', resource: 'tickets', action: 'change-status', description: 'Alterar status de chamados' } }),
    prisma.permission.create({ data: { name: 'tickets:internal-comment', resource: 'tickets', action: 'internal-comment', description: 'Adicionar comentários internos' } }),
    prisma.permission.create({ data: { name: 'users:create', resource: 'users', action: 'create', description: 'Criar usuários' } }),
    prisma.permission.create({ data: { name: 'users:read', resource: 'users', action: 'read', description: 'Visualizar usuários' } }),
    prisma.permission.create({ data: { name: 'users:update', resource: 'users', action: 'update', description: 'Atualizar usuários' } }),
    prisma.permission.create({ data: { name: 'users:delete', resource: 'users', action: 'delete', description: 'Excluir usuários' } }),
    prisma.permission.create({ data: { name: 'users:manage-roles', resource: 'users', action: 'manage-roles', description: 'Gerenciar roles de usuários' } }),
    prisma.permission.create({ data: { name: 'roles:create', resource: 'roles', action: 'create', description: 'Criar roles' } }),
    prisma.permission.create({ data: { name: 'roles:read', resource: 'roles', action: 'read', description: 'Visualizar roles' } }),
    prisma.permission.create({ data: { name: 'roles:update', resource: 'roles', action: 'update', description: 'Atualizar roles' } }),
    prisma.permission.create({ data: { name: 'roles:delete', resource: 'roles', action: 'delete', description: 'Excluir roles' } }),
    prisma.permission.create({ data: { name: 'permissions:manage', resource: 'permissions', action: 'manage', description: 'Gerenciar permissões' } }),
    prisma.permission.create({ data: { name: 'categories:create', resource: 'categories', action: 'create', description: 'Criar categorias' } }),
    prisma.permission.create({ data: { name: 'categories:read', resource: 'categories', action: 'read', description: 'Visualizar categorias' } }),
    prisma.permission.create({ data: { name: 'categories:update', resource: 'categories', action: 'update', description: 'Atualizar categorias' } }),
    prisma.permission.create({ data: { name: 'categories:delete', resource: 'categories', action: 'delete', description: 'Excluir categorias' } }),
    prisma.permission.create({ data: { name: 'departments:create', resource: 'departments', action: 'create', description: 'Criar departamentos' } }),
    prisma.permission.create({ data: { name: 'departments:read', resource: 'departments', action: 'read', description: 'Visualizar departamentos' } }),
    prisma.permission.create({ data: { name: 'departments:update', resource: 'departments', action: 'update', description: 'Atualizar departamentos' } }),
    prisma.permission.create({ data: { name: 'departments:delete', resource: 'departments', action: 'delete', description: 'Excluir departamentos' } }),
    prisma.permission.create({ data: { name: 'settings:read', resource: 'settings', action: 'read', description: 'Visualizar configurações' } }),
    prisma.permission.create({ data: { name: 'settings:update', resource: 'settings', action: 'update', description: 'Atualizar configurações' } }),
    prisma.permission.create({ data: { name: 'audit:read', resource: 'audit', action: 'read', description: 'Visualizar logs de auditoria' } }),
    prisma.permission.create({ data: { name: 'reports:read', resource: 'reports', action: 'read', description: 'Visualizar relatórios' } }),
  ]);

  const permissionMap = Object.fromEntries(permissions.map(p => [p.name, p.id]));

  const roleBasico = await prisma.role.create({
    data: {
      name: 'BASICO',
      description: 'Usuário básico - pode criar e acompanhar próprios chamados',
      permissions: {
        create: [
          { permissionId: permissionMap['tickets:create'] },
          { permissionId: permissionMap['tickets:read:own'] },
          { permissionId: permissionMap['tickets:update:own'] },
          { permissionId: permissionMap['categories:read'] },
          { permissionId: permissionMap['departments:read'] },
        ],
      },
    },
  });

  const roleSuporte = await prisma.role.create({
    data: {
      name: 'SUPORTE',
      description: 'Equipe de suporte - atende e gerencia chamados',
      permissions: {
        create: [
          { permissionId: permissionMap['tickets:read:all'] },
          { permissionId: permissionMap['tickets:update:all'] },
          { permissionId: permissionMap['tickets:assign'] },
          { permissionId: permissionMap['tickets:change-status'] },
          { permissionId: permissionMap['tickets:internal-comment'] },
          { permissionId: permissionMap['users:read'] },
          { permissionId: permissionMap['categories:read'] },
          { permissionId: permissionMap['departments:read'] },
          { permissionId: permissionMap['reports:read'] },
        ],
      },
    },
  });

  const roleAdmin = await prisma.role.create({
    data: {
      name: 'ADMINISTRADOR',
      description: 'Administrador - acesso total ao sistema',
      permissions: {
        create: permissions.map(p => ({ permissionId: p.id })),
      },
    },
  });

  console.log('🔐 Roles e permissões criadas');

  const admin = await prisma.user.create({
    data: {
      email: 'admin@igc.org.br',
      name: 'Administrador do Sistema',
      passwordHash,
      departmentId: deptTI.id,
      userRoles: { create: { roleId: roleAdmin.id } },
    },
  });

  const suporte = await prisma.user.create({
    data: {
      email: 'suporte@igc.org.br',
      name: 'João Silva - Suporte',
      passwordHash,
      departmentId: deptTI.id,
      userRoles: { create: { roleId: roleSuporte.id } },
    },
  });

  const usuario = await prisma.user.create({
    data: {
      email: 'teste@igc.org.br',
      name: 'Maria Santos - Colaboradora',
      passwordHash: testeHash,
      departmentId: deptRH.id,
      userRoles: { create: { roleId: roleBasico.id } },
    },
  });

  const usuario2 = await prisma.user.create({
    data: {
      email: 'carlos@igc.org.br',
      name: 'Carlos Oliveira - Financeiro',
      passwordHash: testeHash,
      departmentId: deptFin.id,
      userRoles: { create: { roleId: roleBasico.id } },
    },
  });

  console.log('👥 Usuários de teste criados');

  const catTI = await prisma.ticketCategory.create({
    data: { name: 'Tecnologia da Informação', description: 'Problemas e solicitações de TI' },
  });
  const catSistemas = await prisma.ticketCategory.create({
    data: { name: 'Sistemas e Aplicações', description: 'Erros, melhorias e acesso a sistemas' },
  });
  const catAcesso = await prisma.ticketCategory.create({
    data: { name: 'Acesso e Permissões', description: 'Solicitações de acesso, permissões e credenciais' },
  });
  const catEquip = await prisma.ticketCategory.create({
    data: { name: 'Equipamentos', description: 'Hardware, periféricos e dispositivos móveis' },
  });
  const catRede = await prisma.ticketCategory.create({
    data: { name: 'Rede e Internet', description: 'Conectividade, VPN, Wi-Fi e rede corporativa' },
  });
  const catInfra = await prisma.ticketCategory.create({
    data: { name: 'Infraestrutura', description: 'Servidores, datacenter, energia e climatização' },
  });
  const catAdm = await prisma.ticketCategory.create({
    data: { name: 'Administrativo', description: 'Processos administrativos, documentos e compras' },
  });
  const catOutros = await prisma.ticketCategory.create({
    data: { name: 'Outros', description: 'Demais solicitações não categorizadas' },
  });

  await prisma.ticketSubcategory.createMany({
    data: [
      { name: 'Hardware', description: 'Computadores, monitores, impressoras', categoryId: catTI.id },
      { name: 'Software', description: 'Sistemas operacionais, Office, antivírus', categoryId: catTI.id },
      { name: 'E-mail', description: 'Outlook, configuração, assinaturas', categoryId: catSistemas.id },
      { name: 'ERP', description: 'Sistema de gestão empresarial', categoryId: catSistemas.id },
      { name: 'CRM', description: 'Sistema de relacionamento com cliente', categoryId: catSistemas.id },
      { name: 'Intranet', description: 'Portal interno da empresa', categoryId: catSistemas.id },
      { name: 'VPN', description: 'Acesso remoto via VPN', categoryId: catAcesso.id },
      { name: 'Sistemas Externos', description: 'Portais governamentais, bancos', categoryId: catAcesso.id },
      { name: 'Permissões de Pastas', description: 'Acesso a compartilhamentos de rede', categoryId: catAcesso.id },
      { name: 'Notebook', description: 'Notebooks corporativos', categoryId: catEquip.id },
      { name: 'Desktop', description: 'Computadores de mesa', categoryId: catEquip.id },
      { name: 'Impressora', description: 'Impressoras e multifuncionais', categoryId: catEquip.id },
      { name: 'Celular Corporativo', description: 'Smartphones da empresa', categoryId: catEquip.id },
      { name: 'Wi-Fi', description: 'Rede sem fio corporativa', categoryId: catRede.id },
      { name: 'Internet', description: 'Link de internet, velocidade', categoryId: catRede.id },
      { name: 'Cabeamento', description: 'Rede estruturada, pontos de rede', categoryId: catInfra.id },
      { name: 'Servidores', description: 'Servidores físicos e virtuais', categoryId: catInfra.id },
      { name: 'Energia/No-break', description: 'Estabilizadores, geradores', categoryId: catInfra.id },
      { name: 'Compras', description: 'Solicitações de compra de materiais', categoryId: catAdm.id },
      { name: 'Contratos', description: 'Gestão de contratos e fornecedores', categoryId: catAdm.id },
    ],
  });

  console.log('📂 Categorias e subcategorias criadas');

  const { generateTicketNumber } = await import('../src/services/ticket.service');

  const ticket1 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Notebook não liga',
      description: 'Meu notebook Dell Latitude 5420 não está ligando. A luz do power acende mas a tela fica preta. Já tentei retirar a bateria e segurar power por 30 segundos.',
      categoryId: catTI.id,
      priority: 'ALTA',
      status: 'EM_ATENDIMENTO',
      requesterId: usuario.id,
      assigneeId: suporte.id,
      departmentId: deptRH.id,
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Acesso ao sistema ERP',
      description: 'Preciso de acesso ao módulo de compras do ERP. Minha função mudou e agora preciso aprovar pedidos de compra. Meu gestor já aprovou por e-mail.',
      categoryId: catAcesso.id,
      priority: 'NORMAL',
      status: 'ABERTO',
      requesterId: usuario2.id,
      departmentId: deptFin.id,
    },
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Erro ao emitir nota fiscal',
      description: 'Ao tentar emitir nota fiscal no sistema, aparece o erro: "CNPJ do emitente inválido". Verifiquei e o CNPJ está correto no cadastro da empresa.',
      categoryId: catSistemas.id,
      priority: 'URGENTE',
      status: 'EM_TRIAGEM',
      requesterId: usuario.id,
      departmentId: deptFin.id,
    },
  });

  const ticket4 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Wi-Fi instável no 3º andar',
      description: 'O sinal Wi-Fi no 3º andar está muito fraco e cai constantemente. Vários colegas relataram o mesmo problema. Prejudica videoconferências.',
      categoryId: catRede.id,
      priority: 'ALTA',
      status: 'AGUARDANDO_TERCEIROS',
      requesterId: usuario2.id,
      assigneeId: suporte.id,
      departmentId: deptAdm.id,
    },
  });

  const ticket5 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Solicitação de novo monitor',
      description: 'Gostaria de solicitar um monitor adicional de 27" para trabalho com planilhas extensas. O monitor atual é de 22" e dificulta a visualização.',
      categoryId: catEquip.id,
      priority: 'BAIXA',
      status: 'RESOLVIDO',
      requesterId: usuario.id,
      assigneeId: suporte.id,
      departmentId: deptRH.id,
      resolvedAt: new Date(Date.now() - 86400000),
      closedAt: new Date(Date.now() - 43200000),
    },
  });

  const ticket6 = await prisma.ticket.create({
    data: {
      number: await generateTicketNumber(),
      title: 'Impressora da recepção não imprime',
      description: 'A impressora HP LaserJet Pro M404 da recepção não está imprimindo. Aparece "Papel atolado" mas não há papel atolado. Já reiniciei o equipamento.',
      categoryId: catEquip.id,
      priority: 'NORMAL',
      status: 'FECHADO',
      requesterId: usuario2.id,
      assigneeId: suporte.id,
      departmentId: deptAdm.id,
      resolvedAt: new Date(Date.now() - 172800000),
      closedAt: new Date(Date.now() - 172800000),
    },
  });

  await prisma.ticketMessage.createMany({
    data: [
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket1.id, userId: usuario.id },
      { content: 'Olá, vou verificar seu notebook. Pode trazer na TI amanhã de manhã?', type: 'SUPORTE', ticketId: ticket1.id, userId: suporte.id },
      { content: 'Ok, levo amanhã às 9h. Obrigado!', type: 'SOLICITANTE', ticketId: ticket1.id, userId: usuario.id },
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket2.id, userId: usuario2.id },
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket3.id, userId: usuario.id },
      { content: 'Urgente! Precisamos emitir notas para o fechamento do mês.', type: 'SOLICITANTE', ticketId: ticket3.id, userId: usuario.id },
      { content: 'Já encaminhei para a equipe de sistemas. Prioridade máxima.', type: 'SUPORTE', ticketId: ticket3.id, userId: suporte.id },
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket4.id, userId: usuario2.id },
      { content: 'Provedor de internet informou que há instabilidade na região. Previsão de normalização em 2h.', type: 'INTERNO', ticketId: ticket4.id, userId: suporte.id },
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket5.id, userId: usuario.id },
      { content: 'Monitor solicitado. Temos em estoque um Dell 27". Entregarei amanhã.', type: 'SUPORTE', ticketId: ticket5.id, userId: suporte.id },
      { content: 'Monitor instalado e funcionando perfeitamente. Obrigado!', type: 'SOLICITANTE', ticketId: ticket5.id, userId: usuario.id },
      { content: 'Chamado aberto automaticamente.', type: 'SISTEMA', ticketId: ticket6.id, userId: usuario2.id },
      { content: 'Era apenas poeira no sensor de papel. Limpei e testei - funcionando normal.', type: 'SUPORTE', ticketId: ticket6.id, userId: suporte.id },
      { content: 'Confirmo que está funcionando. Pode fechar.', type: 'SOLICITANTE', ticketId: ticket6.id, userId: usuario2.id },
    ],
  });

  await prisma.ticketHistory.createMany({
    data: [
      { field: 'status', oldValue: 'ABERTO', newValue: 'EM_ATENDIMENTO', ticketId: ticket1.id, userId: suporte.id },
      { field: 'assigneeId', oldValue: null, newValue: suporte.id, ticketId: ticket1.id, userId: suporte.id },
      { field: 'status', oldValue: 'ABERTO', newValue: 'EM_TRIAGEM', ticketId: ticket3.id, userId: suporte.id },
      { field: 'status', oldValue: 'ABERTO', newValue: 'AGUARDANDO_TERCEIROS', ticketId: ticket4.id, userId: suporte.id },
      { field: 'assigneeId', oldValue: null, newValue: suporte.id, ticketId: ticket4.id, userId: suporte.id },
      { field: 'status', oldValue: 'ABERTO', newValue: 'EM_ATENDIMENTO', ticketId: ticket5.id, userId: suporte.id },
      { field: 'assigneeId', oldValue: null, newValue: suporte.id, ticketId: ticket5.id, userId: suporte.id },
      { field: 'status', oldValue: 'EM_ATENDIMENTO', newValue: 'RESOLVIDO', ticketId: ticket5.id, userId: suporte.id },
      { field: 'status', oldValue: 'RESOLVIDO', newValue: 'FECHADO', ticketId: ticket5.id, userId: usuario.id },
      { field: 'status', oldValue: 'ABERTO', newValue: 'EM_ATENDIMENTO', ticketId: ticket6.id, userId: suporte.id },
      { field: 'assigneeId', oldValue: null, newValue: suporte.id, ticketId: ticket6.id, userId: suporte.id },
      { field: 'status', oldValue: 'EM_ATENDIMENTO', newValue: 'RESOLVIDO', ticketId: ticket6.id, userId: suporte.id },
      { field: 'status', oldValue: 'RESOLVIDO', newValue: 'FECHADO', ticketId: ticket6.id, userId: suporte.id },
    ],
  });

  await prisma.ticketAssignment.createMany({
    data: [
      { ticketId: ticket1.id, assigneeId: suporte.id, assignedById: suporte.id },
      { ticketId: ticket4.id, assigneeId: suporte.id, assignedById: suporte.id },
      { ticketId: ticket5.id, assigneeId: suporte.id, assignedById: suporte.id },
      { ticketId: ticket6.id, assigneeId: suporte.id, assignedById: suporte.id },
    ],
  });

  console.log('🎫 Chamados de demonstração criados');

  const defaultSettings = {
    systemName: 'IGC HelpDesk',
    systemLogo: '',
    defaultTheme: 'light',
    ticketAutoAssign: false,
    emailNotifications: true,
    teamsNotifications: false,
    maxAttachmentSize: 10485760,
    allowedAttachmentTypes: 'image/jpeg,image/png,image/gif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain',
    sessionTimeout: 86400,
    passwordMinLength: 8,
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    const type = typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'string';
    await prisma.systemSetting.create({
      data: { key, value: type === 'string' ? value : JSON.stringify(value), type },
    });
  }

  console.log('⚙️ Configurações padrão criadas');

  console.log('✅ Seed concluído com sucesso!');
  console.log('');
  console.log('📋 Credenciais de teste:');
  console.log('   Admin:     admin@igc.org.br / 123456');
  console.log('   Suporte:   suporte@igc.org.br / 123456');
  console.log('   Usuário:   teste@igc.org.br / teste');
  console.log('   Usuário 2: carlos@igc.org.br / teste');
}

main()
  .catch(e => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });