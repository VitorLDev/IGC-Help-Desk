import { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  PlusIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import { ticketApi, categoryApi, departmentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, Button, Select, Table, Pagination, Loading, StatusBadge, PriorityBadge } from '../components/ui';
import { formatDate, cn } from '../utils/formatters';
import type { Ticket, TicketCategory, Department } from '../types';

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'EM_TRIAGEM', label: 'Em triagem' },
  { value: 'EM_ATENDIMENTO', label: 'Em atendimento' },
  { value: 'AGUARDANDO_USUARIO', label: 'Aguardando usuário' },
  { value: 'AGUARDANDO_TERCEIROS', label: 'Aguardando terceiros' },
  { value: 'RESOLVIDO', label: 'Resolvido' },
  { value: 'FECHADO', label: 'Fechado' },
  { value: 'REABERTO', label: 'Reaberto' },
];

const PRIORITY_OPTIONS = [
  { value: '', label: 'Todas as prioridades' },
  { value: 'BAIXA', label: 'Baixa' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'ALTA', label: 'Alta' },
  { value: 'URGENTE', label: 'Urgente' },
];

export function TicketList() {
  const { hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [showFilters, setShowFilters] = useState(false);

  const isSuporte = hasRole('SUPORTE') || hasRole('ADMINISTRADOR');

  const filters = useMemo(() => ({
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 20,
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    categoryId: searchParams.get('categoryId') || '',
    departmentId: searchParams.get('departmentId') || '',
    search: searchParams.get('search') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
    mine: searchParams.get('mine') === 'true',
  }), [searchParams]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [ticketsRes, categoriesRes, departmentsRes] = await Promise.all([
          ticketApi.list(filters),
          categoryApi.list(),
          departmentApi.list(),
        ]);
        setTickets(ticketsRes.data.tickets || []);
        setCategories(categoriesRes.data);
        setDepartments(departmentsRes.data);
        setPagination(ticketsRes.data.pagination);
      } catch (error) {
        console.error('Erro ao carregar chamados:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [filters]);

  const updateFilter = (key: string, value: string | number | boolean) => {
    const newParams = new URLSearchParams(searchParams);
    if (value === '' || value === false) {
      newParams.delete(key);
    } else {
      newParams.set(key, String(value));
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    const newParams = new URLSearchParams();
    if (filters.mine) newParams.set('mine', 'true');
    setSearchParams(newParams);
  };

  const hasActiveFilters = filters.status || filters.priority || filters.categoryId || filters.departmentId || filters.search;

  const handleSort = (key: string) => {
    const newOrder = filters.sortBy === key && filters.sortOrder === 'asc' ? 'desc' : 'asc';
    updateFilter('sortBy', key);
    updateFilter('sortOrder', newOrder);
  };

  const columns = useMemo(() => [
    {
      key: 'number',
      header: 'Número',
      render: (ticket: Ticket) => (
        <span className="font-mono text-sm text-gray-500 dark:text-gray-400">{ticket.number}</span>
      ),
      sortable: true,
    },
    {
      key: 'title',
      header: 'Título',
      render: (ticket: Ticket) => (
        <Link to={`/tickets/${ticket.id}`} className="font-medium text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400">
          {ticket.title}
        </Link>
      ),
      sortable: true,
    },
    {
      key: 'requester',
      header: 'Solicitante',
      render: (ticket: Ticket) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{ticket.requester.name}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{ticket.requester.email}</p>
        </div>
      ),
      sortable: true,
    },
    {
      key: 'category',
      header: 'Categoria',
      render: (ticket: Ticket) => (
        <span className="text-sm text-gray-700 dark:text-gray-300">{ticket.category.name}</span>
      ),
    },
    {
      key: 'priority',
      header: 'Prioridade',
      render: (ticket: Ticket) => <PriorityBadge priority={ticket.priority} />,
      sortable: true,
    },
    {
      key: 'status',
      header: 'Status',
      render: (ticket: Ticket) => <StatusBadge status={ticket.status} />,
      sortable: true,
    },
    {
      key: 'assignee',
      header: 'Responsável',
      render: (ticket: Ticket) => ticket.assignee ? (
        <span className="text-sm text-gray-700 dark:text-gray-300">{ticket.assignee.name}</span>
      ) : (
        <span className="text-sm text-gray-400 dark:text-gray-500">—</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Criado em',
      render: (ticket: Ticket) => <span className="text-sm text-gray-500 dark:text-gray-400">{formatDate(ticket.createdAt)}</span>,
      sortable: true,
    },
    {
      key: 'actions',
      header: '',
      render: (ticket: Ticket) => (
        <div className="flex items-center gap-1">
          <Link to={`/tickets/${ticket.id}`} className="btn-icon" title="Ver detalhes">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
          </Link>
        </div>
      ),
    },
  ], []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {filters.mine ? 'Meus Chamados' : 'Chamados'}
          </h1>
          <p className="text-gray-500 dark:text-gray-400">
            {isSuporte ? 'Gerencie e acompanhe todos os chamados' : 'Acompanhe suas solicitações'}
          </p>
        </div>
        <div className="flex gap-2">
          {isSuporte && (
            <Button variant="secondary" onClick={() => updateFilter('mine', !filters.mine)}>
              {filters.mine ? 'Todos' : 'Meus'}
            </Button>
          )}
          <Button
            variant="secondary"
            className="md:hidden"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FunnelIcon className="w-5 h-5" />
            {showFilters ? 'Ocultar filtros' : 'Filtros'}
          </Button>
          <Button as={Link} to="/tickets/new"><PlusIcon className="w-5 h-5" /> Novo Chamado</Button>
        </div>
      </div>

      <Card className={cn(!showFilters && 'hidden md:block')}>
        <CardContent className="pt-0">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por número, título, descrição..."
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <Select
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="w-full sm:w-40"
            />
            <Select
              options={PRIORITY_OPTIONS}
              value={filters.priority}
              onChange={(e) => updateFilter('priority', e.target.value)}
              className="w-full sm:w-40"
            />
            <Select
              options={[{ value: '', label: 'Todas as categorias' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
              value={filters.categoryId}
              onChange={(e) => updateFilter('categoryId', e.target.value)}
              className="w-full sm:w-48"
            />
            {isSuporte && (
              <Select
                options={[{ value: '', label: 'Todos os departamentos' }, ...departments.map(d => ({ value: d.id, label: d.name }))]}
                value={filters.departmentId}
                onChange={(e) => updateFilter('departmentId', e.target.value)}
                className="w-full sm:w-48"
              />
            )}
            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters}>
                <XMarkIcon className="w-5 h-5" /> Limpar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-0">
          {loading ? (
            <Loading text="Carregando chamados..." />
          ) : (
            <>
              <Table
                columns={columns}
                data={tickets}
                keyExtractor={(t) => t.id}
                loading={loading}
                sortBy={filters.sortBy}
                sortOrder={filters.sortOrder}
                onSort={handleSort}
                onRowClick={(ticket) => window.location.href = `/tickets/${ticket.id}`}
                emptyMessage="Nenhum chamado encontrado com os filtros atuais"
              />
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                itemsPerPage={pagination.limit}
                onPageChange={(page) => updateFilter('page', page)}
                onItemsPerPageChange={(limit) => updateFilter('limit', limit)}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}