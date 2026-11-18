import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';

export async function getDepartments(includeInactive = false) {
  return prisma.department.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: {
      _count: { select: { users: true, tickets: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function getDepartmentById(id: string) {
  return prisma.department.findUnique({
    where: { id },
    include: { users: { select: { id: true, name: true, email: true } } },
  });
}

export async function createDepartment(data: { name: string; description?: string }, userId: string) {
  const department = await prisma.department.create({ data });

  await createAuditLog({
    action: 'CREATE',
    entity: 'Department',
    entityId: department.id,
    newData: { name: department.name, description: department.description },
    userId,
  });

  return department;
}

export async function updateDepartment(id: string, data: { name?: string; description?: string; isActive?: boolean }, userId: string) {
  const current = await prisma.department.findUnique({ where: { id } });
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
  if (data.isActive !== undefined && data.isActive !== current.isActive) {
    oldData.isActive = current.isActive;
    newData.isActive = data.isActive;
  }

  const department = await prisma.department.update({ where: { id }, data });

  if (Object.keys(oldData).length > 0) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'Department',
      entityId: id,
      oldData,
      newData,
      userId,
    });
  }

  return department;
}

export async function deleteDepartment(id: string, userId: string) {
  const department = await prisma.department.findUnique({ where: { id } });
  if (!department) return null;

  const userCount = await prisma.user.count({ where: { departmentId: id } });
  const ticketCount = await prisma.ticket.count({ where: { departmentId: id } });

  if (userCount > 0 || ticketCount > 0) {
    throw new Error('Não é possível excluir departamento com usuários ou chamados associados');
  }

  await prisma.department.delete({ where: { id } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'Department',
    entityId: id,
    oldData: { name: department.name },
    userId,
  });

  return true;
}