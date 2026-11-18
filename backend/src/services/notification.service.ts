import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';

export type NotificationType =
  | 'TICKET_CREATED'
  | 'TICKET_ASSIGNED'
  | 'TICKET_STATUS_CHANGED'
  | 'TICKET_MESSAGE_ADDED'
  | 'TICKET_RESOLVED'
  | 'TICKET_REOPENED'
  | 'TICKET_INFO_REQUESTED';

export interface CreateNotificationData {
  type: NotificationType;
  title: string;
  message: string;
  userId: string;
  ticketId?: string;
}

export async function createNotification(data: CreateNotificationData) {
  const notification = await prisma.notification.create({
    data: {
      type: data.type,
      title: data.title,
      message: data.message,
      userId: data.userId,
      ticketId: data.ticketId,
    },
  });

  await createAuditLog({
    action: 'CREATE',
    entity: 'Notification',
    entityId: notification.id,
    newData: { type: data.type, title: data.title, userId: data.userId },
    userId: data.userId,
  });

  return notification;
}

export async function createNotificationsForUsers(
  userIds: string[],
  data: Omit<CreateNotificationData, 'userId'>
) {
  const notifications = await Promise.all(
    userIds.map((userId) => createNotification({ ...data, userId }))
  );
  return notifications;
}

export async function getUserNotifications(userId: string, filters: {
  isRead?: boolean;
  page?: number;
  limit?: number;
}) {
  const { isRead, page = 1, limit = 20 } = filters;

  const where: any = { userId };
  if (isRead !== undefined) where.isRead = isRead;

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      include: {
        ticket: {
          select: { id: true, number: true, title: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function markAsRead(notificationId: string, userId: string) {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });

  if (!notification) return null;

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true, readAt: new Date() },
  });

  await createAuditLog({
    action: 'UPDATE',
    entity: 'Notification',
    entityId: notificationId,
    oldData: { isRead: false },
    newData: { isRead: true },
    userId,
  });

  return updated;
}

export async function markAllAsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

  await createAuditLog({
    action: 'UPDATE',
    entity: 'Notification',
    newData: { isRead: true, scope: 'all' },
    userId,
  });
}