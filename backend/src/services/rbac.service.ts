import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';

const DEFAULT_PERMISSIONS = [
  // Tickets
  { name: 'tickets:create', resource: 'tickets', action: 'create', description: 'Criar chamados' },
  { name: 'tickets:read:own', resource: 'tickets', action: 'read:own', description: 'Visualizar próprios chamados' },
  { name: 'tickets:read:all', resource: 'tickets', action: 'read:all', description: 'Visualizar todos os chamados' },
  { name: 'tickets:update:own', resource: 'tickets', action: 'update:own', description: 'Atualizar próprios chamados' },
  { name: 'tickets:update:all', resource: 'tickets', action: 'update:all', description: 'Atualizar qualquer chamado' },
  { name: 'tickets:delete', resource: 'tickets', action: 'delete', description: 'Excluir chamados' },
  { name: 'tickets:assign', resource: 'tickets', action: 'assign', description: 'Atribuir chamados' },
  { name: 'tickets:change-status', resource: 'tickets', action: 'change-status', description: 'Alterar status de chamados' },
  { name: 'tickets:internal-comment', resource: 'tickets', action: 'internal-comment', description: 'Adicionar comentários internos' },

  // Users
  { name: 'users:create', resource: 'users', action: 'create', description: 'Criar usuários' },
  { name: 'users:read', resource: 'users', action: 'read', description: 'Visualizar usuários' },
  { name: 'users:update', resource: 'users', action: 'update', description: 'Atualizar usuários' },
  { name: 'users:delete', resource: 'users', action: 'delete', description: 'Excluir usuários' },
  { name: 'users:manage-roles', resource: 'users', action: 'manage-roles', description: 'Gerenciar roles de usuários' },

  // Roles & Permissions
  { name: 'roles:create', resource: 'roles', action: 'create', description: 'Criar roles' },
  { name: 'roles:read', resource: 'roles', action: 'read', description: 'Visualizar roles' },
  { name: 'roles:update', resource: 'roles', action: 'update', description: 'Atualizar roles' },
  { name: 'roles:delete', resource: 'roles', action: 'delete', description: 'Excluir roles' },
  { name: 'permissions:manage', resource: 'permissions', action: 'manage', description: 'Gerenciar permissões' },

  // Categories
  { name: 'categories:create', resource: 'categories', action: 'create', description: 'Criar categorias' },
  { name: 'categories:read', resource: 'categories', action: 'read', description: 'Visualizar categorias' },
  { name: 'categories:update', resource: 'categories', action: 'update', description: 'Atualizar categorias' },
  { name: 'categories:delete', resource: 'categories', action: 'delete', description: 'Excluir categorias' },

  // Departments
  { name: 'departments:create', resource: 'departments', action: 'create', description: 'Criar departamentos' },
  { name: 'departments:read', resource: 'departments', action: 'read', description: 'Visualizar departamentos' },
  { name: 'departments:update', resource: 'departments', action: 'update', description: 'Atualizar departamentos' },
  { name: 'departments:delete', resource: 'departments', action: 'delete', description: 'Excluir departamentos' },

  // Settings
  { name: 'settings:read', resource: 'settings', action: 'read', description: 'Visualizar configurações' },
  { name: 'settings:update', resource: 'settings', action: 'update', description: 'Atualizar configurações' },

  // Audit
  { name: 'audit:read', resource: 'audit', action: 'read', description: 'Visualizar logs de auditoria' },

  // Reports
  { name: 'reports:read', resource: 'reports', action: 'read', description: 'Visualizar relatórios' },
];

const DEFAULT_ROLES = [
  {
    name: 'BASICO',
    description: 'Usuário básico - pode criar e acompanhar próprios chamados',
    permissions: [
      'tickets:create',
      'tickets:read:own',
      'tickets:update:own',
      'categories:read',
      'departments:read',
    ],
  },
  {
    name: 'SUPORTE',
    description: 'Equipe de suporte - atende e gerencia chamados',
    permissions: [
      'tickets:read:all',
      'tickets:update:all',
      'tickets:assign',
      'tickets:change-status',
      'tickets:internal-comment',
      'users:read',
      'categories:read',
      'departments:read',
      'reports:read',
    ],
  },
  {
    name: 'ADMINISTRADOR',
    description: 'Administrador - acesso total ao sistema',
    permissions: DEFAULT_PERMISSIONS.map(p => p.name),
  },
];

export async function initializeRbac() {
  for (const perm of DEFAULT_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    });
  }

  for (const role of DEFAULT_ROLES) {
    const existingRole = await prisma.role.findUnique({ where: { name: role.name as any } });
    const roleRecord = existingRole || await prisma.role.create({
        data: { name: role.name as any, description: role.description },
      });

    const permissions = await prisma.permission.findMany({
      where: { name: { in: role.permissions } },
    });

    await Promise.all(permissions.map(permission => prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: roleRecord.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: { roleId: roleRecord.id, permissionId: permission.id },
    })));
  }
}

export async function getRoles() {
  return prisma.role.findMany({
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { userRoles: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function getRoleById(id: string) {
  return prisma.role.findUnique({
    where: { id },
    include: { permissions: { include: { permission: true } } },
  });
}

export async function createRole(data: { name: string; description?: string; permissionIds: string[] }, userId: string) {
  const role = await prisma.role.create({
    data: {
      name: data.name as any,
      description: data.description,
      permissions: { create: data.permissionIds.map(permissionId => ({ permissionId })) },
    },
    include: { permissions: { include: { permission: true } } },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'Role',
    entityId: role.id,
    newData: { name: role.name, description: role.description, permissions: role.permissions.map(rp => rp.permission.name) },
    userId,
  });

  return role;
}

export async function updateRole(id: string, data: { name?: string; description?: string; permissionIds?: string[] }, userId: string) {
  const current = await prisma.role.findUnique({
    where: { id },
    include: { permissions: { include: { permission: true } } },
  });
  if (!current) return null;

  const oldData: Record<string, any> = {};
  const newData: Record<string, any> = {};

  if (data.name !== undefined && data.name !== current.name) {
    oldData.name = current.name;
    newData.name = data.name;
  }
  if (data.description !== undefined && data.description !== current.description) {
    oldData.description = current.description;
    newData.description = data.description;
  }

  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name as any;
  if (data.description !== undefined) updateData.description = data.description;

  if (data.permissionIds) {
    await prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await prisma.rolePermission.createMany({
      data: data.permissionIds.map(permissionId => ({ roleId: id, permissionId })),
    });
    oldData.permissions = current.permissions.map(rp => rp.permission.name);
    const perms = await prisma.permission.findMany({ where: { id: { in: data.permissionIds } } });
    newData.permissions = perms.map(p => p.name);
  }

  const role = await prisma.role.update({
    where: { id },
    data: updateData,
    include: { permissions: { include: { permission: true } } },
  });

  if (Object.keys(oldData).length > 0 || data.permissionIds) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'Role',
      entityId: id,
      oldData,
      newData,
      userId,
    });
  }

  return role;
}

export async function deleteRole(id: string, userId: string) {
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return null;

  const userCount = await prisma.userRole.count({ where: { roleId: id } });
  if (userCount > 0) {
    throw new Error('Não é possível excluir role com usuários associados');
  }

  await prisma.role.delete({ where: { id } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'Role',
    entityId: id,
    oldData: { name: role.name },
    userId,
  });

  return true;
}

export async function getPermissions() {
  return prisma.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }] });
}

export async function getUserPermissions(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { userRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  });

  if (!user) return [];

  return user.userRoles.flatMap(ur => ur.role.permissions.map(rp => rp.permission.name));
}

export function hasPermission(userPermissions: string[], requiredPermission: string): boolean {
  return userPermissions.includes(requiredPermission);
}

export function hasAnyPermission(userPermissions: string[], requiredPermissions: string[]): boolean {
  return requiredPermissions.some(p => userPermissions.includes(p));
}

export function hasAllPermissions(userPermissions: string[], requiredPermissions: string[]): boolean {
  return requiredPermissions.every(p => userPermissions.includes(p));
}