import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { userApi, rbacApi } from '../../services/api';
import { Card, CardContent, Button, Input, Select, Modal, Table, Pagination, Badge, Alert } from '../../components/ui';
import type { User, Role } from '../../types';

export function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roleIds: [] as string[],
    departmentId: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [usersRes, rolesRes] = await Promise.all([
          userApi.list({ page: pagination.page, limit: pagination.limit, search, roleId: roleFilter }),
          rbacApi.listRoles(),
        ]);
        setUsers(usersRes.data.users);
        setRoles(rolesRes.data);
        setPagination(usersRes.data.pagination);
      } catch (err) {
        console.error('Erro ao carregar usuários:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [pagination.page, pagination.limit, search, roleFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPagination(p => ({ ...p, page: 1 }));
  };

  const openCreateModal = () => {
    setForm({ name: '', email: '', password: '', roleIds: [], departmentId: '' });
    setShowCreateModal(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      roleIds: user.userRoles.map(ur => ur.roleId),
      departmentId: user.departmentId || '',
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingUser) {
        await userApi.update(editingUser.id, form);
      } else {
        await userApi.create(form);
      }
      setShowCreateModal(false);
      setShowEditModal(false);
      setEditingUser(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar usuário');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
    try {
      await userApi.delete(id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir usuário');
    }
  };

  const columns = [
    { key: 'name', header: 'Nome', render: (u: User) => <Link to={`/admin/users/${u.id}`} className="font-medium text-gray-900 dark:text-white hover:text-primary-600">{u.name}</Link> },
    { key: 'email', header: 'E-mail', render: (u: User) => <span className="text-gray-700 dark:text-gray-300">{u.email}</span> },
    { key: 'department', header: 'Departamento', render: (u: User) => <span className="text-gray-700 dark:text-gray-300">{u.department?.name || '—'}</span> },
    { key: 'roles', header: 'Roles', render: (u: User) => (
      <div className="flex flex-wrap gap-1">
        {u.userRoles.map(ur => <Badge key={ur.id} variant="default" size="sm">{ur.role.name}</Badge>)}
      </div>
    )},
    { key: 'isActive', header: 'Status', render: (u: User) => <Badge variant={u.isActive ? 'success' : 'danger'} size="sm">{u.isActive ? 'Ativo' : 'Inativo'}</Badge> },
    { key: 'actions', header: '', render: (u: User) => (
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => openEditModal(u)}><PencilIcon className="w-4 h-4" /></Button>
        <Button variant="danger" size="sm" onClick={() => handleDelete(u.id)}><TrashIcon className="w-4 h-4" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Usuários</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie usuários e permissões</p>
        </div>
        <Button onClick={openCreateModal}><PlusIcon className="w-5 h-5" /> Novo Usuário</Button>
      </div>

      <Card>
        <CardContent className="pt-0">
          <form onSubmit={handleSearch} className="p-4 border-b border-gray-200 dark:border-dark-700 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="search"
                placeholder="Buscar por nome ou e-mail..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <Select
              options={[{ value: '', label: 'Todas as roles' }, ...roles.map(r => ({ value: r.id, label: r.name }))]}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full sm:w-48"
            />
          </form>

          <Table
            columns={columns}
            data={users}
            keyExtractor={(u) => u.id}
            loading={loading}
            emptyMessage="Nenhum usuário encontrado"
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

      <Modal isOpen={showCreateModal || showEditModal} onClose={() => { setShowCreateModal(false); setShowEditModal(false); setEditingUser(null); }} title={editingUser ? 'Editar Usuário' : 'Novo Usuário'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input label="Nome *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="E-mail *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label={editingUser ? 'Nova Senha (deixe em branco para manter)' : 'Senha *'} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!editingUser} />
          <Select
            label="Roles *"
            options={roles.map(r => ({ value: r.id, label: r.name }))}
            value={form.roleIds.join(',')}
            onChange={(e) => setForm({ ...form, roleIds: e.target.value.split(',').filter(Boolean) })}
            // Note: This is simplified - in production you'd want a multi-select
          />
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" type="button" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingUser(null); }}>Cancelar</Button>
            <Button type="submit" loading={submitting}>{editingUser ? 'Salvar' : 'Criar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}