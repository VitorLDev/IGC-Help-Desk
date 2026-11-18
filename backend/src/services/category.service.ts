import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';

export async function getCategories(includeInactive = false) {
  return prisma.ticketCategory.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: {
      subcategories: { where: includeInactive ? {} : { isActive: true }, orderBy: { name: 'asc' } },
      _count: { select: { tickets: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function getCategoryById(id: string) {
  return prisma.ticketCategory.findUnique({
    where: { id },
    include: { subcategories: true },
  });
}

export async function createCategory(data: { name: string; description?: string }, userId: string) {
  const category = await prisma.ticketCategory.create({
    data: { name: data.name, description: data.description },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'TicketCategory',
    entityId: category.id,
    newData: { name: category.name, description: category.description },
    userId,
  });

  return category;
}

export async function updateCategory(id: string, data: { name?: string; description?: string; isActive?: boolean }, userId: string) {
  const current = await prisma.ticketCategory.findUnique({ where: { id } });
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

  const category = await prisma.ticketCategory.update({
    where: { id },
    data,
  });

  if (Object.keys(oldData).length > 0) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'TicketCategory',
      entityId: id,
      oldData,
      newData,
      userId,
    });
  }

  return category;
}

export async function deleteCategory(id: string, userId: string) {
  const category = await prisma.ticketCategory.findUnique({ where: { id } });
  if (!category) return null;

  const ticketCount = await prisma.ticket.count({ where: { categoryId: id } });
  if (ticketCount > 0) {
    throw new Error('Não é possível excluir categoria com chamados associados');
  }

  await prisma.ticketCategory.delete({ where: { id } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'TicketCategory',
    entityId: id,
    oldData: { name: category.name },
    userId,
  });

  return true;
}

export async function getSubcategories(categoryId: string, includeInactive = false) {
  return prisma.ticketSubcategory.findMany({
    where: { categoryId, ...(includeInactive ? {} : { isActive: true }) },
    orderBy: { name: 'asc' },
  });
}

export async function createSubcategory(categoryId: string, data: { name: string; description?: string }, userId: string) {
  const subcategory = await prisma.ticketSubcategory.create({
    data: { ...data, categoryId },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'TicketSubcategory',
    entityId: subcategory.id,
    newData: { name: subcategory.name, categoryId },
    userId,
  });

  return subcategory;
}

export async function updateSubcategory(id: string, data: { name?: string; description?: string; isActive?: boolean }, userId: string) {
  const current = await prisma.ticketSubcategory.findUnique({ where: { id } });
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

  const subcategory = await prisma.ticketSubcategory.update({
    where: { id },
    data,
  });

  if (Object.keys(oldData).length > 0) {
    await createAuditLog({
      action: 'UPDATE',
      entity: 'TicketSubcategory',
      entityId: id,
      oldData,
      newData,
      userId,
    });
  }

  return subcategory;
}

export async function deleteSubcategory(id: string, userId: string) {
  const subcategory = await prisma.ticketSubcategory.findUnique({ where: { id } });
  if (!subcategory) return null;

  const ticketCount = await prisma.ticket.count({ where: { subcategoryId: id } });
  if (ticketCount > 0) {
    throw new Error('Não é possível excluir subcategoria com chamados associados');
  }

  await prisma.ticketSubcategory.delete({ where: { id } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'TicketSubcategory',
    entityId: id,
    oldData: { name: subcategory.name },
    userId,
  });

  return true;
}