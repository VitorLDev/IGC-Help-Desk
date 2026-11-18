import prisma from '../config/prisma';
import { createAuditLog } from './audit.service';

export async function getSettings() {
  const settings = await prisma.systemSetting.findMany();
  return settings.reduce((acc, s) => {
    let value: any = s.value;
    try {
      value = JSON.parse(s.value);
    } catch {
      if (s.type === 'boolean') value = s.value === 'true';
      else if (s.type === 'number') value = Number(s.value);
    }
    acc[s.key] = value;
    return acc;
  }, {} as Record<string, any>);
}

export async function getSetting(key: string) {
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  if (!setting) return null;

  let value: any = setting.value;
  try {
    value = JSON.parse(setting.value);
  } catch {
    if (setting.type === 'boolean') value = setting.value === 'true';
    else if (setting.type === 'number') value = Number(setting.value);
  }
  return value;
}

export async function setSetting(key: string, value: any, userId: string) {
  const current = await prisma.systemSetting.findUnique({ where: { key } });
  const oldValue = current?.value;

  const type = typeof value === 'boolean' ? 'boolean' : typeof value === 'number' ? 'number' : 'string';
  const stringValue = type === 'string' ? value : JSON.stringify(value);

  const setting = await prisma.systemSetting.upsert({
    where: { key },
    update: { value: stringValue, type },
    create: { key, value: stringValue, type },
  });

  await createAuditLog({
    action: current ? 'UPDATE' : 'CREATE',
    entity: 'SystemSetting',
    entityId: key,
    oldData: { value: oldValue },
    newData: { value: stringValue, type },
    userId,
  });

  return setting;
}

export async function deleteSetting(key: string, userId: string) {
  const current = await prisma.systemSetting.findUnique({ where: { key } });
  if (!current) return null;

  await prisma.systemSetting.delete({ where: { key } });

  await createAuditLog({
    action: 'DELETE',
    entity: 'SystemSetting',
    entityId: key,
    oldData: { value: current.value },
    userId,
  });

  return true;
}

export const DEFAULT_SETTINGS = {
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