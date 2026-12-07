import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import type { Express } from 'express';
import prisma from '../config/prisma';
import { config } from '../config';
import { AppError } from '../middleware/error.middleware';

const fileTypes: Record<string, { extension: string; signature: (buffer: Buffer) => boolean }> = {
  'image/jpeg': {
    extension: '.jpg',
    signature: buffer => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  },
  'image/png': {
    extension: '.png',
    signature: buffer => buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  'image/gif': {
    extension: '.gif',
    signature: buffer => buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6)),
  },
  'application/pdf': {
    extension: '.pdf',
    signature: buffer => buffer.subarray(0, 5).toString('ascii') === '%PDF-',
  },
};

function getVerifiedMimeType(file: Express.Multer.File) {
  if (file.mimetype === 'text/plain') {
    if (file.buffer.includes(0)) throw new AppError(415, 'O conteúdo do arquivo não corresponde a texto simples');
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
      return 'text/plain';
    } catch {
      throw new AppError(415, 'O arquivo de texto não está codificado em UTF-8');
    }
  }

  const detected = fileTypes[file.mimetype];
  if (!detected || !detected.signature(file.buffer)) {
    throw new AppError(415, 'O conteúdo do arquivo não corresponde ao tipo informado');
  }
  return file.mimetype;
}

function safeOriginalName(name: string) {
  const baseName = path.posix.basename(name.replace(/\\/g, '/'));
  const safeName = baseName.replace(/[^\w.-]/g, '_').slice(-120);
  return safeName || 'anexo';
}

export async function saveTicketAttachment(
  ticketId: string,
  userId: string,
  file: Express.Multer.File
) {
  const mimeType = getVerifiedMimeType(file);
  if (!config.upload.allowedMimeTypes.includes(mimeType)) {
    throw new AppError(415, 'Tipo de arquivo não permitido');
  }

  const extension = fileTypes[mimeType]?.extension || '.txt';
  const storageName = `${randomUUID()}${extension}`;
  const uploadDirectory = path.resolve(config.upload.dir);
  const storagePath = path.join(uploadDirectory, storageName);
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(storagePath, file.buffer, { flag: 'wx', mode: 0o600 });

  try {
    return await prisma.ticketAttachment.create({
      data: {
        fileName: safeOriginalName(file.originalname),
        filePath: storageName,
        mimeType,
        fileSize: file.size,
        ticketId,
        userId,
      },
      include: { user: { select: { id: true, name: true } } },
    });
  } catch (error) {
    await unlink(storagePath);
    throw error;
  }
}

export async function getTicketAttachment(ticketId: string, attachmentId: string) {
  const attachment = await prisma.ticketAttachment.findFirst({
    where: { id: attachmentId, ticketId },
    include: { ticket: { select: { requesterId: true } } },
  });
  if (!attachment) return null;

  const storageName = path.basename(attachment.filePath);
  return {
    attachment,
    storagePath: path.join(path.resolve(config.upload.dir), storageName),
  };
}
