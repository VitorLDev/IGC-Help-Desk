import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { TicketStatus, TicketPriority, MessageType } from '../types';

export function formatDate(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  } catch {
    return dateString;
  }
}

export function formatShortDate(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
  } catch {
    return dateString;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getStatusLabel(status: TicketStatus): string {
  const labels: Record<TicketStatus, string> = {
    ABERTO: 'Aberto',
    EM_TRIAGEM: 'Em triagem',
    EM_ATENDIMENTO: 'Em atendimento',
    AGUARDANDO_USUARIO: 'Aguardando usuário',
    AGUARDANDO_TERCEIROS: 'Aguardando terceiros',
    RESOLVIDO: 'Resolvido',
    FECHADO: 'Fechado',
    REABERTO: 'Reaberto',
  };
  return labels[status] || status;
}

export function getStatusColor(status: TicketStatus): string {
  const colors: Record<TicketStatus, string> = {
    ABERTO: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
    EM_TRIAGEM: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    EM_ATENDIMENTO: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    AGUARDANDO_USUARIO: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
    AGUARDANDO_TERCEIROS: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    RESOLVIDO: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    FECHADO: 'bg-gray-100 text-gray-800 dark:bg-dark-700 dark:text-gray-300',
    REABERTO: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getPriorityLabel(priority: TicketPriority): string {
  const labels: Record<TicketPriority, string> = {
    BAIXA: 'Baixa',
    NORMAL: 'Normal',
    ALTA: 'Alta',
    URGENTE: 'Urgente',
  };
  return labels[priority] || priority;
}

export function getPriorityColor(priority: TicketPriority): string {
  const colors: Record<TicketPriority, string> = {
    BAIXA: 'bg-gray-100 text-gray-800 dark:bg-dark-700 dark:text-gray-300',
    NORMAL: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
    ALTA: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    URGENTE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  };
  return colors[priority] || 'bg-gray-100 text-gray-800';
}

export function getMessageTypeLabel(type: MessageType): string {
  const labels: Record<MessageType, string> = {
    SOLICITANTE: 'Solicitante',
    SUPORTE: 'Suporte',
    INTERNO: 'Interno',
    SISTEMA: 'Sistema',
  };
  return labels[type] || type;
}

export function getMessageTypeColor(type: MessageType): string {
  const colors: Record<MessageType, string> = {
    SOLICITANTE: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    SUPORTE: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    INTERNO: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    SISTEMA: 'bg-gray-100 text-gray-800 dark:bg-dark-700 dark:text-gray-300',
  };
  return colors[type] || 'bg-gray-100 text-gray-800';
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}