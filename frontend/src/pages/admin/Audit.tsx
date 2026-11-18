import { useEffect, useState } from 'react';
import { MagnifyingGlassIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { auditApi } from '../../services/api';
import { Card, CardContent, Select, Table, Pagination, Badge } from '../../components/ui';
import { formatDate } from '../../utils/formatters';
import type { AuditLog } from '../../types';

export function AdminAudit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    search: '',
    entity: '',
    action: '',
    userId: '',
    startDate: '',
    endDate: '',
  });

  const entities = ['User', 'Ticket', 'TicketCategory', 'TicketSubcategory', 'Department', 'Role', 'Permission', 'SystemSetting', 'Notification'];
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'ASSIGN', 'STATUS_CHANGE'];

  useEffect(() => {
    async function fetchLogs() {
      setLoading(true);
      try {
        const res = await auditApi.list({ ...filters, page: pagination.page, limit: pagination.limit });
        setLogs(res.data.logs);
        setPagination(res.data.pagination);
      } catch (err) {
        console.error('Erro ao carregar auditoria:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchLogs();
  }, [pagination.page, pagination.limit, filters]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(p => ({ ...p, page: 1 }));
  };

  const handleDateChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(p => ({ ...p, page: 1 }));
  };

  const columns = [
    { key: 'createdAt', header: 'Data/Hora', render: (log: AuditLog) => <span className="text-sm text-gray-700 dark:text-gray-300">{formatDate(log.createdAt)}</span> },
    { key: 'action', header: 'Ação', render: (log: AuditLog) => <Badge variant={log.action === 'CREATE' ? 'success' : log.action === 'DELETE' ? 'danger' : log.action === 'LOGIN' ? 'info' : 'default'} size="sm">{log.action}</Badge> },
    { key: 'entity', header: 'Entidade', render: (log: AuditLog) => <span className="text-sm font-medium text-gray-900 dark:text-white">{log.entity}</span> },
    { key: 'entityId', header: 'ID', render: (log: AuditLog) => <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">{log.entityId || '—'}</span> },
    { key: 'user', header: 'Usuário', render: (log: AuditLog) => (
      <div>
        <p className="font-medium text-gray-900 dark:text-white">{log.user.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{log.user.email}</p>
      </div>
    )},
    { key: 'ipAddress', header: 'IP', render: (log: AuditLog) => <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">{log.ipAddress || '—'}</span> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Auditoria</h1>
          <p className="text-gray-500 dark:text-gray-400">Histórico de ações no sistema</p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-0">
          <div className="p-4 border-b border-gray-200 dark:border-dark-700 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="search"
                  placeholder="Buscar por entidade, ID, usuário..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <Select
                options={[{ value: '', label: 'Todas as entidades' }, ...entities.map(e => ({ value: e, label: e }))]}
                value={filters.entity}
                onChange={(e) => handleFilterChange('entity', e.target.value)}
                className="w-full sm:w-48"
              />
              <Select
                options={[{ value: '', label: 'Todas as ações' }, ...actions.map(a => ({ value: a, label: a }))]}
                value={filters.action}
                onChange={(e) => handleFilterChange('action', e.target.value)}
                className="w-full sm:w-48"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleDateChange('startDate', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="relative flex-1">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleDateChange('endDate', e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>

          <Table
            columns={columns}
            data={logs}
            keyExtractor={(l) => l.id}
            loading={loading}
            emptyMessage="Nenhum log de auditoria encontrado"
          />
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={(page) => setPagination(p => ({ ...p, page }))}
            onItemsPerPageChange={(limit) => setPagination(p => ({ ...p, limit, page: 1 }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}