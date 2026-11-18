import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TicketIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  PlusIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import { ticketApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, StatusBadge, PriorityBadge } from '../components/ui';
import { formatRelativeTime, cn } from '../utils/formatters';
import type { DashboardStats, Ticket } from '../types';

type DashboardCounter = Pick<DashboardStats, 'total' | 'abertos' | 'andamento' | 'resolvidos' | 'fechados' | 'aguardandoUsuario'>;

const statCards: { key: keyof DashboardCounter; label: string; icon: typeof TicketIcon; color: string }[] = [
  { key: 'total', label: 'Total', icon: TicketIcon, color: 'bg-blue-500' },
  { key: 'abertos', label: 'Abertos', icon: TicketIcon, color: 'bg-primary-500' },
  { key: 'andamento', label: 'Em Andamento', icon: ClockIcon, color: 'bg-yellow-500' },
  { key: 'resolvidos', label: 'Resolvidos', icon: CheckCircleIcon, color: 'bg-green-500' },
  { key: 'fechados', label: 'Fechados', icon: XCircleIcon, color: 'bg-gray-500' },
  { key: 'aguardandoUsuario', label: 'Aguardando Você', icon: ArrowPathIcon, color: 'bg-orange-500' },
];

export function Dashboard() {
  const { hasRole } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, ticketsRes] = await Promise.all([
          ticketApi.dashboard(),
          ticketApi.list({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        ]);
        setStats(statsRes.data);
        setRecentTickets(ticketsRes.data.tickets || []);
      } catch (error) {
        console.error('Erro ao carregar dashboard:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
            <p className="text-gray-500 dark:text-gray-400">Visão geral dos seus chamados</p>
          </div>
          <Button as={Link} to="/tickets/new"><PlusIcon className="w-5 h-5" /> Novo Chamado</Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-200 dark:bg-dark-700 rounded-lg" />
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-gray-200 dark:bg-dark-700 rounded" />
                  <div className="h-8 w-16 bg-gray-200 dark:bg-dark-700 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const isSuporte = hasRole('SUPORTE') || hasRole('ADMINISTRADOR');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">Visão geral dos seus chamados</p>
        </div>
        <div className="flex gap-2">
          {isSuporte && (
            <Button variant="secondary" as={Link} to="/tickets/all">
              <ChartBarIcon className="w-5 h-5" /> Todos os Chamados
            </Button>
          )}
          <Button as={Link} to="/tickets/new"><PlusIcon className="w-5 h-5" /> Novo Chamado</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((stat) => (
          <Card key={stat.key}>
            <CardContent className="flex items-center gap-4">
              <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center', `${stat.color}/10`)}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats?.[stat.key] ?? 0}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Chamados Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            {recentTickets.length === 0 ? (
              <div className="text-center py-8">
                <TicketIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-gray-500 dark:text-gray-400">Nenhum chamado encontrado</p>
                <Button as={Link} to="/tickets/new" className="mt-4">
                  <PlusIcon className="w-4 h-4" /> Criar primeiro chamado
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentTickets.map((ticket) => (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
                    className="block p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-700/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-gray-900 dark:text-white truncate">{ticket.title}</span>
                          <Badge variant="gray" size="sm">{ticket.number}</Badge>
                          <StatusBadge status={ticket.status} />
                        </div>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 truncate">{ticket.description}</p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
                          <span>{formatRelativeTime(ticket.createdAt)}</span>
                          <PriorityBadge priority={ticket.priority} />
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-4 text-center">
              <Button variant="secondary" as={Link} to="/tickets">Ver todos os chamados</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button as={Link} to="/tickets/new" className="w-full justify-start gap-3">
              <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                <PlusIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Novo Chamado</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Registrar uma nova solicitação</p>
              </div>
            </Button>
            <Button as={Link} to="/tickets" variant="secondary" className="w-full justify-start gap-3">
              <div className="w-10 h-10 bg-gray-100 dark:bg-dark-700 rounded-lg flex items-center justify-center">
                <TicketIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Meus Chamados</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Acompanhar suas solicitações</p>
              </div>
            </Button>
            {isSuporte && (
              <Button as={Link} to="/tickets/all" variant="secondary" className="w-full justify-start gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <ChartBarIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">Central de Chamados</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Gerenciar todos os chamados</p>
                </div>
              </Button>
            )}
            <Button as={Link} to="/profile" variant="secondary" className="w-full justify-start gap-3">
              <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Meu Perfil</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Atualizar dados e preferências</p>
              </div>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}