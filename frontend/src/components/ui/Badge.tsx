import React from 'react';
import { cn } from '../../utils/formatters';
import type { TicketStatus, TicketPriority, MessageType } from '../../types';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'gray';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', dot, children, ...props }, ref) => {
    const variants = {
      default: 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300',
      success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      danger: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      info: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      gray: 'bg-gray-100 text-gray-800 dark:bg-dark-700 dark:text-gray-300',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-0.5 text-xs',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium rounded-full',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {dot && <span className={cn('w-1.5 h-1.5 rounded-full', variants[variant].replace('bg-', 'bg-').replace('text-', 'bg-'))} />}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

export function StatusBadge({ status }: { status: TicketStatus }) {
  const config: Record<TicketStatus, { label: string; variant: BadgeProps['variant']; dot: boolean }> = {
    ABERTO: { label: 'Aberto', variant: 'default', dot: true },
    EM_TRIAGEM: { label: 'Em triagem', variant: 'info', dot: true },
    EM_ATENDIMENTO: { label: 'Em atendimento', variant: 'warning', dot: true },
    AGUARDANDO_USUARIO: { label: 'Aguardando usuário', variant: 'warning', dot: false },
    AGUARDANDO_TERCEIROS: { label: 'Aguardando terceiros', variant: 'info', dot: false },
    RESOLVIDO: { label: 'Resolvido', variant: 'success', dot: true },
    FECHADO: { label: 'Fechado', variant: 'gray', dot: false },
    REABERTO: { label: 'Reaberto', variant: 'danger', dot: true },
  };

  const { label, variant, dot } = config[status] || { label: status, variant: 'gray', dot: false };

  return <Badge variant={variant} dot={dot}>{label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const config: Record<TicketPriority, { label: string; variant: BadgeProps['variant'] }> = {
    BAIXA: { label: 'Baixa', variant: 'gray' },
    NORMAL: { label: 'Normal', variant: 'default' },
    ALTA: { label: 'Alta', variant: 'warning' },
    URGENTE: { label: 'Urgente', variant: 'danger' },
  };

  const { label, variant } = config[priority] || { label: priority, variant: 'gray' };

  return <Badge variant={variant}>{label}</Badge>;
}

export function MessageTypeBadge({ type }: { type: MessageType }) {
  const config: Record<MessageType, { label: string; variant: BadgeProps['variant'] }> = {
    SOLICITANTE: { label: 'Solicitante', variant: 'default' },
    SUPORTE: { label: 'Suporte', variant: 'success' },
    INTERNO: { label: 'Interno', variant: 'info' },
    SISTEMA: { label: 'Sistema', variant: 'gray' },
  };

  const { label, variant } = config[type] || { label: type, variant: 'gray' };

  return <Badge variant={variant} size="sm">{label}</Badge>;
}