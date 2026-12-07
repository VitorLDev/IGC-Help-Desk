import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { config } from '../config';

type SlaInstanceWithTicket = Prisma.TicketSlaInstanceGetPayload<{
  include: {
    ticket: {
      select: {
        id: true;
        number: true;
        title: true;
        requesterId: true;
        assigneeId: true;
      };
    };
  };
}>;

const defaultTargets = [
  { priority: 'BAIXA', responseMinutes: 2880, resolutionMinutes: 7200 },
  { priority: 'NORMAL', responseMinutes: 1440, resolutionMinutes: 4320 },
  { priority: 'ALTA', responseMinutes: 480, resolutionMinutes: 1440 },
  { priority: 'URGENTE', responseMinutes: 120, resolutionMinutes: 240 },
];

export async function initializeDefaultSlaPolicy() {
  const policy = await prisma.slaPolicy.upsert({
    where: { name: 'IGC - SLA Padrão' },
    update: {},
    create: {
      name: 'IGC - SLA Padrão',
      isActive: true,
      pauseStatuses: ['AGUARDANDO_USUARIO', 'AGUARDANDO_TERCEIROS'],
    },
  });

  await prisma.$transaction(defaultTargets.map(target =>
    prisma.slaTarget.upsert({
      where: { policyId_priority: { policyId: policy.id, priority: target.priority } },
      update: {},
      create: { policyId: policy.id, ...target },
    })
  ));
}

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

export async function createTicketSla(
  tx: Prisma.TransactionClient,
  ticketId: string,
  priority: string,
  createdAt: Date
) {
  const policy = await tx.slaPolicy.findFirst({
    where: { isActive: true },
    include: { targets: { where: { priority } } },
    orderBy: { createdAt: 'asc' },
  });
  const target = policy?.targets[0];
  if (!policy || !target) {
    throw new Error(`Nenhuma meta de SLA ativa para a prioridade ${priority}`);
  }

  return tx.ticketSlaInstance.create({
    data: {
      ticketId,
      policyId: policy.id,
      targetId: target.id,
      responseGoalMinutes: target.responseMinutes,
      resolutionGoalMinutes: target.resolutionMinutes,
      responseDueAt: addMinutes(createdAt, target.responseMinutes),
      resolutionDueAt: addMinutes(createdAt, target.resolutionMinutes),
      events: { create: { type: 'STARTED', occurredAt: createdAt } },
    },
  });
}

export async function applyTicketSlaUpdate(
  tx: Prisma.TransactionClient,
  ticketId: string,
  previousStatus: string,
  nextStatus: string | undefined,
  previousPriority: string,
  nextPriority: string | undefined,
  createdAt: Date,
  now: Date
) {
  const instance = await tx.ticketSlaInstance.findUnique({
    where: { ticketId },
    include: { policy: true, ticket: { select: { id: true, number: true, title: true, requesterId: true, assigneeId: true } } },
  });
  if (!instance) return;

  const updates: Prisma.TicketSlaInstanceUncheckedUpdateInput = {};
  const pauseStatuses = instance.policy.pauseStatuses;
  const shouldPause = Boolean(nextStatus && pauseStatuses.includes(nextStatus));
  let responseDueAt = instance.responseDueAt;
  let resolutionDueAt = instance.resolutionDueAt;
  let totalPausedSeconds = instance.pausedSeconds;

  if (nextStatus && nextStatus !== previousStatus) {
    if (shouldPause && !instance.pausedAt) {
      updates.pausedAt = now;
      await tx.slaEvent.create({ data: { instanceId: instance.id, type: 'PAUSED', occurredAt: now } });
    } else if (!shouldPause && instance.pausedAt) {
      const pausedSeconds = Math.max(0, Math.floor((now.getTime() - instance.pausedAt.getTime()) / 1000));
      totalPausedSeconds += pausedSeconds;
      updates.pausedAt = null;
      updates.pausedSeconds = { increment: pausedSeconds };
      if (!instance.firstResponseAt) {
        responseDueAt = addMinutes(responseDueAt, pausedSeconds / 60);
        updates.responseDueAt = responseDueAt;
      }
      if (!instance.resolvedAt) {
        resolutionDueAt = addMinutes(resolutionDueAt, pausedSeconds / 60);
        updates.resolutionDueAt = resolutionDueAt;
      }
      await tx.slaEvent.create({
        data: { instanceId: instance.id, type: 'RESUMED', occurredAt: now, details: { pausedSeconds } },
      });
    }

    if (nextStatus === 'REABERTO' && instance.resolvedAt) {
      updates.resolvedAt = null;
      updates.resolutionBreachedAt = null;
      resolutionDueAt = addMinutes(now, instance.resolutionGoalMinutes);
      updates.resolutionDueAt = resolutionDueAt;
      await tx.slaEvent.create({ data: { instanceId: instance.id, type: 'REOPENED', occurredAt: now } });
    } else if (['RESOLVIDO', 'FECHADO'].includes(nextStatus) && !instance.resolvedAt) {
      updates.resolvedAt = now;
    }
  }

  if (nextPriority && nextPriority !== previousPriority) {
    const target = await tx.slaTarget.findFirst({
      where: { policyId: instance.policyId, priority: nextPriority },
    });
    if (!target) throw new Error(`Nenhuma meta de SLA para prioridade ${nextPriority}`);
    updates.targetId = target.id;
    updates.responseGoalMinutes = target.responseMinutes;
    updates.resolutionGoalMinutes = target.resolutionMinutes;
    if (!instance.firstResponseAt) {
      responseDueAt = addMinutes(createdAt, target.responseMinutes + totalPausedSeconds / 60);
      updates.responseDueAt = responseDueAt;
    }
    if (!instance.resolvedAt && !['RESOLVIDO', 'FECHADO'].includes(nextStatus || '')) {
      resolutionDueAt = addMinutes(createdAt, target.resolutionMinutes + totalPausedSeconds / 60);
      updates.resolutionDueAt = resolutionDueAt;
    }
    await tx.slaEvent.create({
      data: { instanceId: instance.id, type: 'PRIORITY_CHANGED', occurredAt: now, details: { priority: nextPriority } },
    });
  }

  if (Object.keys(updates).length) {
    await tx.ticketSlaInstance.update({ where: { id: instance.id }, data: updates });
  }

  if (nextStatus && ['RESOLVIDO', 'FECHADO'].includes(nextStatus)
      && !instance.resolutionBreachedAt && now > resolutionDueAt) {
    await tx.ticketSlaInstance.update({
      where: { id: instance.id },
      data: { resolutionBreachedAt: now },
    });
    await emitBreach(tx, instance, 'RESOLUTION_BREACHED', now);
  }
}

export async function recordSlaFirstResponse(tx: Prisma.TransactionClient, ticketId: string, now: Date) {
  const instance = await tx.ticketSlaInstance.findUnique({
    where: { ticketId },
    include: { ticket: { select: { id: true, number: true, title: true, requesterId: true, assigneeId: true } } },
  });
  if (!instance || instance.firstResponseAt) return;

  const changed = await tx.ticketSlaInstance.updateMany({
    where: { id: instance.id, firstResponseAt: null },
    data: { firstResponseAt: now },
  });
  if (!changed.count) return;

  await tx.slaEvent.create({ data: { instanceId: instance.id, type: 'FIRST_RESPONSE', occurredAt: now } });
  if (!instance.responseBreachedAt && now > instance.responseDueAt) {
    await tx.ticketSlaInstance.update({
      where: { id: instance.id },
      data: { responseBreachedAt: now },
    });
    await emitBreach(tx, instance, 'RESPONSE_BREACHED', now);
  }
}

export async function runSlaMonitor(now = new Date()) {
  const responseBreaches = await prisma.ticketSlaInstance.findMany({
    where: {
      responseDueAt: { lte: now },
      firstResponseAt: null,
      responseBreachedAt: null,
      pausedAt: null,
    },
    include: {
      ticket: {
        select: {
          id: true,
          number: true,
          title: true,
          requesterId: true,
          assigneeId: true,
        },
      },
    },
    take: 100,
  });

  const resolutionBreaches = await prisma.ticketSlaInstance.findMany({
    where: {
      resolutionDueAt: { lte: now },
      resolvedAt: null,
      resolutionBreachedAt: null,
      pausedAt: null,
    },
    include: {
      ticket: {
        select: {
          id: true,
          number: true,
          title: true,
          requesterId: true,
          assigneeId: true,
        },
      },
    },
    take: 100,
  });

  for (const instance of responseBreaches) {
    await recordBreach(instance, 'RESPONSE_BREACHED', now);
  }
  for (const instance of resolutionBreaches) {
    await recordBreach(instance, 'RESOLUTION_BREACHED', now);
  }
}

export async function getSlaDashboardStats(from: Date, to: Date) {
  const now = new Date();
  const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const period = { gte: from, lt: to };
  const [
    activeInstances,
    responseBreaches,
    resolutionBreaches,
    resolvedInPeriod,
    resolvedOnTime,
    dueSoon,
  ] = await Promise.all([
    prisma.ticketSlaInstance.count({ where: { ticket: { createdAt: period }, resolvedAt: null } }),
    prisma.ticketSlaInstance.count({ where: { ticket: { createdAt: period }, responseBreachedAt: { not: null } } }),
    prisma.ticketSlaInstance.count({ where: { ticket: { createdAt: period }, resolutionBreachedAt: { not: null } } }),
    prisma.ticketSlaInstance.count({ where: { resolvedAt: period } }),
    prisma.ticketSlaInstance.count({ where: { resolvedAt: period, resolutionBreachedAt: null } }),
    prisma.ticketSlaInstance.count({
      where: {
        resolvedAt: null,
        pausedAt: null,
        OR: [
          { firstResponseAt: null, responseDueAt: { gte: now, lte: nextDay } },
          { resolutionDueAt: { gte: now, lte: nextDay } },
        ],
      },
    }),
  ]);
  return {
    activeInstances,
    responseBreaches,
    resolutionBreaches,
    totalBreaches: responseBreaches + resolutionBreaches,
    compliance: resolvedInPeriod ? resolvedOnTime / resolvedInPeriod : 0,
    dueSoon,
  };
}

export async function getSlaPolicies() {
  return prisma.slaPolicy.findMany({
    include: { targets: { orderBy: { priority: 'asc' } } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function updateSlaPolicy(
  policyId: string,
  targets: Array<{ priority: string; responseMinutes: number; resolutionMinutes: number }>,
  pauseStatuses: string[]
) {
  return prisma.$transaction(async tx => {
    const policy = await tx.slaPolicy.update({
      where: { id: policyId },
      data: { pauseStatuses },
    });
    for (const target of targets) {
      await tx.slaTarget.upsert({
        where: { policyId_priority: { policyId, priority: target.priority } },
        update: {
          responseMinutes: target.responseMinutes,
          resolutionMinutes: target.resolutionMinutes,
        },
        create: { policyId, ...target },
      });
    }
    return policy;
  });
}

async function recordBreach(
  instance: SlaInstanceWithTicket,
  type: 'RESPONSE_BREACHED' | 'RESOLUTION_BREACHED',
  now: Date
) {
  await prisma.$transaction(async tx => {
    const changed = await tx.ticketSlaInstance.updateMany({
      where: {
        id: instance.id,
        pausedAt: null,
        ...(type === 'RESPONSE_BREACHED'
          ? { firstResponseAt: null, responseBreachedAt: null, responseDueAt: { lte: now } }
          : { resolvedAt: null, resolutionBreachedAt: null, resolutionDueAt: { lte: now } }),
      },
      data: type === 'RESPONSE_BREACHED'
        ? { responseBreachedAt: now }
        : { resolutionBreachedAt: now },
    });
    if (!changed.count) return;

    await emitBreach(tx, instance, type, now);
  });
}

async function emitBreach(
  tx: Prisma.TransactionClient,
  instance: SlaInstanceWithTicket,
  type: 'RESPONSE_BREACHED' | 'RESOLUTION_BREACHED',
  now: Date
) {
  const message = type === 'RESPONSE_BREACHED'
    ? 'SLA de primeira resposta violado'
    : 'SLA de resolução violado';
  await tx.slaEvent.create({ data: { instanceId: instance.id, type, occurredAt: now } });

  const recipients = [...new Set([instance.ticket.requesterId, instance.ticket.assigneeId].filter(
    (id): id is string => Boolean(id)
  ))];
  if (recipients.length) {
    await tx.notification.createMany({
      data: recipients.map(userId => ({
        type: 'SLA_BREACHED',
        title: message,
        message: `Chamado ${instance.ticket.number} - ${instance.ticket.title}`,
        userId,
        ticketId: instance.ticket.id,
      })),
    });
  }

  await tx.outboxEvent.create({
    data: {
      eventType: type,
      aggregateId: instance.ticket.id,
      payload: {
        ticketId: instance.ticket.id,
        number: instance.ticket.number,
        title: instance.ticket.title,
        type,
        occurredAt: now.toISOString(),
        recipients,
      } as Prisma.InputJsonValue,
    },
  });
}

export function startSlaMonitor() {
  const run = () => {
    runSlaMonitor().catch(error => console.error('Falha ao verificar SLAs:', error));
  };
  run();
  const timer = setInterval(run, Math.max(config.workers.slaPollIntervalMs, 10_000));
  timer.unref();
}
