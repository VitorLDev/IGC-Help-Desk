import { ConfidentialClientApplication } from '@azure/msal-node';
import { config } from '../config';
import prisma from '../config/prisma';

const maxAttempts = 8;
const batchSize = 20;
const staleProcessingMs = 5 * 60 * 1000;

type EventPayload = {
  number?: string;
  title?: string;
  status?: string;
  priority?: string;
  recipients?: unknown;
};

const eventLabels: Record<string, string> = {
  TICKET_CREATED: 'Novo chamado',
  TICKET_ASSIGNED: 'Chamado atribuído',
  TICKET_PRIORITY_CHANGED: 'Prioridade alterada',
  TICKET_STATUS_CHANGED: 'Status alterado',
  TICKET_RESOLVED: 'Chamado resolvido',
  TICKET_CLOSED: 'Chamado encerrado',
  TICKET_REOPENED: 'Chamado reaberto',
  TICKET_MESSAGE_ADDED: 'Nova mensagem no chamado',
  RESPONSE_BREACHED: 'SLA de resposta violado',
  RESOLUTION_BREACHED: 'SLA de resolução violado',
  SLA_RESPONSE_BREACHED: 'SLA de resposta violado',
  SLA_RESOLUTION_BREACHED: 'SLA de resolução violado',
};

let workerTimer: NodeJS.Timeout | undefined;
let workerRunning = false;
let graphClient: ConfidentialClientApplication | undefined;

function getPayload(value: unknown): EventPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as EventPayload;
}

function getRecipients(payload: EventPayload): string[] {
  if (!Array.isArray(payload.recipients)) return [];
  return [...new Set(payload.recipients.filter(
    (recipient): recipient is string => typeof recipient === 'string' && recipient.length > 0
  ))];
}

function getMessage(eventType: string, payload: EventPayload) {
  const label = eventLabels[eventType] || 'Atualização do HelpDesk';
  const ticket = payload.number ? `Chamado ${payload.number}` : 'Chamado';
  const title = payload.title ? ` — ${payload.title}` : '';
  const status = payload.status ? `Status: ${payload.status}` : '';
  const priority = payload.priority ? `Prioridade: ${payload.priority}` : '';
  return {
    subject: `${label}: ${ticket}`,
    body: [label, `${ticket}${title}`, status, priority].filter(Boolean).join('\n'),
  };
}

function escapeCardText(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getGraphClient() {
  if (!config.entraId.clientId || !config.entraId.clientSecret || !config.entraId.tenantId) {
    throw new Error('Credenciais de aplicação Microsoft Graph não configuradas');
  }
  if (!graphClient) {
    graphClient = new ConfidentialClientApplication({
      auth: {
        clientId: config.entraId.clientId,
        clientSecret: config.entraId.clientSecret,
        authority: `${config.entraId.authority}${config.entraId.tenantId}`,
      },
    });
  }
  return graphClient;
}

async function sendEmail(recipient: string, subject: string, body: string) {
  if (!config.microsoftGraph.sender) throw new Error('MICROSOFT_GRAPH_SENDER não configurado');
  const tokenResult = await getGraphClient().acquireTokenByClientCredential({
    scopes: ['https://graph.microsoft.com/.default'],
  });
  if (!tokenResult?.accessToken) throw new Error('Não foi possível obter token do Microsoft Graph');

  const response = await fetch(
    `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(config.microsoftGraph.sender)}/sendMail`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          subject,
          body: { contentType: 'Text', content: body },
          toRecipients: [{ emailAddress: { address: recipient } }],
        },
        saveToSentItems: false,
      }),
      signal: AbortSignal.timeout(15000),
    }
  );
  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(`Microsoft Graph sendMail falhou (${response.status}): ${responseText.slice(0, 300)}`);
  }
}

async function sendTeamsMessage(subject: string, body: string) {
  const webhookUrl = config.microsoftGraph.teamsWebhookUrl;
  if (!webhookUrl) throw new Error('TEAMS_WEBHOOK_URL não configurado');
  const url = new URL(webhookUrl);
  if (url.protocol !== 'https:') throw new Error('O webhook do Teams deve usar HTTPS');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      '@type': 'MessageCard',
      '@context': 'http://schema.org/extensions',
      summary: subject,
      title: subject,
      text: escapeCardText(body).replace(/\n/g, '<br>'),
      themeColor: '0078D4',
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(`Webhook do Teams falhou (${response.status}): ${responseText.slice(0, 300)}`);
  }
}

async function deliver(
  outboxEventId: string,
  channel: string,
  recipient: string,
  send: () => Promise<void>
) {
  const delivery = await prisma.notificationDelivery.upsert({
    where: { outboxEventId_channel_recipient: { outboxEventId, channel, recipient } },
    create: { outboxEventId, channel, recipient },
    update: {},
  });
  if (delivery.status === 'SENT') return;

  await prisma.notificationDelivery.update({
    where: { id: delivery.id },
    data: { status: 'PROCESSING', attempts: { increment: 1 }, lastError: null },
  });
  try {
    await send();
    await prisma.notificationDelivery.update({
      where: { id: delivery.id },
      data: { status: 'SENT', sentAt: new Date(), lastError: null },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.notificationDelivery.update({
      where: { id: delivery.id },
      data: { status: 'FAILED', lastError: message.slice(0, 1000) },
    });
    throw error;
  }
}

async function processEvent(event: {
  id: string;
  eventType: string;
  aggregateId: string;
  payload: unknown;
}) {
  const payload = getPayload(event.payload);
  const recipientIds = getRecipients(payload);
  const users = recipientIds.length
    ? await prisma.user.findMany({
      where: { id: { in: recipientIds }, isActive: true },
      select: { id: true, email: true },
    })
    : [];
  const { subject, body } = getMessage(event.eventType, payload);
  const tasks: Promise<void>[] = [];

  if (config.microsoftGraph.sender && config.entraId.clientId) {
    for (const user of users) {
      tasks.push(deliver(event.id, 'EMAIL', user.email, () => sendEmail(user.email, subject, body)));
    }
  }
  if (config.microsoftGraph.teamsWebhookUrl) {
    tasks.push(deliver(event.id, 'TEAMS', 'channel', () => sendTeamsMessage(subject, body)));
  }

  if (tasks.length === 0) {
    await prisma.outboxEvent.update({
      where: { id: event.id },
      data: { status: 'NO_CHANNELS', processedAt: new Date(), lastError: null },
    });
    console.warn(`Outbox ${event.id}: nenhum canal de notificação configurado`);
    return;
  }

  const results = await Promise.allSettled(tasks);
  const failures = results
    .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    .map(result => result.reason instanceof Error ? result.reason.message : String(result.reason));
  if (failures.length) throw new Error(failures.join('; ').slice(0, 1000));

  await prisma.outboxEvent.update({
    where: { id: event.id },
    data: { status: 'SENT', processedAt: new Date(), lastError: null },
  });
}

async function claimEvents() {
  const staleBefore = new Date(Date.now() - staleProcessingMs);
  return prisma.$transaction(async tx => {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM outbox_events
      WHERE (
        (status = 'PENDING' AND "availableAt" <= NOW())
        OR (status = 'PROCESSING' AND "updatedAt" <= ${staleBefore})
      )
      AND attempts < ${maxAttempts}
      ORDER BY "createdAt"
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    `;
    const ids = rows.map(row => row.id);
    if (!ids.length) return [];
    await tx.outboxEvent.updateMany({
      where: { id: { in: ids } },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    });
    return tx.outboxEvent.findMany({ where: { id: { in: ids } } });
  });
}

async function processBatch() {
  if (workerRunning) return;
  workerRunning = true;
  try {
    const events = await claimEvents();
    for (const event of events) {
      try {
        await processEvent(event);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const terminal = event.attempts >= maxAttempts;
        const delaySeconds = Math.min(3600, 30 * (2 ** Math.max(0, event.attempts - 1)));
        await prisma.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: terminal ? 'DEAD' : 'PENDING',
            availableAt: new Date(Date.now() + delaySeconds * 1000),
            lastError: message.slice(0, 1000),
          },
        });
        console.error(`Falha ao processar outbox ${event.id}: ${message}`);
      }
    }
  } catch (error) {
    console.error('Erro no worker de notificações:', error);
  } finally {
    workerRunning = false;
  }
}

export function startOutboxWorker() {
  if (workerTimer) return;
  workerTimer = setInterval(() => void processBatch(), config.workers.notificationPollIntervalMs);
  workerTimer.unref();
  void processBatch();
}
