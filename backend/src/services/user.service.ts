import prisma from '../config/prisma';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { generateTokens, JwtPayload } from '../utils/jwt';
import { createAuditLog } from './audit.service';

export interface CreateUserData {
  email: string;
  name: string;
  password?: string;
  roleIds: string[];
  departmentId?: string;
  source?: 'LOCAL' | 'ENTRA_ID';
  entraIdId?: string;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  roleIds?: string[];
  departmentId?: string | null;
  isActive?: boolean;
  avatarUrl?: string;
}

export async function createUser(data: CreateUserData, createdById: string) {
  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
  if (existingUser) throw new Error('E-mail já cadastrado');

  const passwordHash = data.password ? await hashPassword(data.password) : null;

  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      passwordHash,
      source: data.source || 'LOCAL',
      entraIdId: data.entraIdId,
      departmentId: data.departmentId,
      userRoles: {
        create: data.roleIds.map(roleId => ({ roleId })),
      },
    },
    include: {
      userRoles: { include: { role: true } },
      department: true,
    },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'User',
    entityId: user.id,
    newData: { email: user.email, name: user.name, roles: user.userRoles.map(ur => ur.role.name) },
    userId: createdById,
  });

  return user;
}

export async function updateUser(id: string, data: UpdateUserData, updatedById: string) {
  const currentUser = await prisma.user.findUnique({
    where: { id },
    include: { userRoles: { include: { role: true } }, department: true },
  });

  if (!currentUser) return null;

  const oldData: Record<string, any> = {};
  const newData: Record<string, any> = {};

  if (data.name !== undefined && data.name !== currentUser.name) {
    oldData.name = currentUser.name;
    newData.name = data.name;
  }
  if (data.email !== undefined && data.email !== currentUser.email) {
    oldData.email = currentUser.email;
    newData.email = data.email;
  }
  if (data.departmentId !== undefined && data.departmentId !== currentUser.departmentId) {
    oldData.departmentId = currentUser.departmentId;
    newData.departmentId = data.departmentId;
  }
  if (data.isActive !== undefined && data.isActive !== currentUser.isActive) {
    oldData.isActive = currentUser.isActive;
    newData.isActive = data.isActive;
  }
  if (data.avatarUrl !== undefined && data.avatarUrl !== currentUser.avatarUrl) {
    oldData.avatarUrl = currentUser.avatarUrl;
    newData.avatarUrl = data.avatarUrl;
  }

  const updateData: any = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.departmentId !== undefined) updateData.departmentId = data.departmentId;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;

  if (data.roleIds) {
    await prisma.userRole.deleteMany({ where: { userId: id } });
    await prisma.userRole.createMany({
      data: data.roleIds.map(roleId => ({ userId: id, roleId })),
    });
    oldData.roles = currentUser.userRoles.map(ur => ur.role.name);
    const roles = await prisma.role.findMany({ where: { id: { in: data.roleIds } } });
    newData.roles = roles.map(r => r.name);
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    include: {
      userRoles: { include: { role: true } },
      department: true,
    },
  });

  if (Object.keys(oldData).length > 0 || data.roleIds) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      oldData,
      newData,
      userId: updatedById,
    });
  }

  return user;
}

export async function getUsers(filters: {
  search?: string;
  roleId?: string;
  departmentId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}) {
  const { search, roleId, departmentId, isActive, page = 1, limit = 20 } = filters;

  const where: any = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }
  if (roleId) {
    where.userRoles = { some: { roleId } };
  }
  if (departmentId) {
    where.departmentId = departmentId;
  }
  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: {
        userRoles: { include: { role: true } },
        department: true,
      },
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      userRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
      department: true,
    },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    include: {
      userRoles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
      department: true,
    },
  });
}

export async function authenticateUser(email: string, password: string): Promise<{ user: any; tokens: any } | null> {
  const user = await getUserByEmail(email);
  if (!user || !user.passwordHash || !user.isActive) return null;

  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) return null;

  const roles = user.userRoles.map(ur => ur.role.name);
  const permissions = user.userRoles.flatMap(ur => ur.role.permissions.map(rp => rp.permission.name));

  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    roles,
    permissions,
  };

  const tokens = generateTokens(payload);

  await createAuditLog({
    action: 'LOGIN',
    entity: 'User',
    entityId: user.id,
    newData: { email: user.email },
    userId: user.id,
  });

  return { user: sanitizeUser(user), tokens };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.passwordHash) return false;

  const isValid = await verifyPassword(currentPassword, user.passwordHash);
  if (!isValid) return false;

  const newHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash } });

  await createAuditLog({
    action: 'UPDATE',
    entity: 'User',
    entityId: userId,
    newData: { passwordChanged: true },
    userId,
  });

  return true;
}

export async function deleteUser(id: string, deletedById: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return null;

  await prisma.user.delete({ where: { id } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'User',
    entityId: id,
    oldData: { email: user.email, name: user.name },
    userId: deletedById,
  });

  return true;
}

function sanitizeUser(user: any) {
  const { passwordHash, ...rest } = user;
  return rest;
}