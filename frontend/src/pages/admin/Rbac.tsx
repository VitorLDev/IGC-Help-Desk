import React, { useEffect, useState } from 'react';
import { PlusIcon, PencilIcon, TrashIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { rbacApi } from '../../services/api';
import { Card, CardContent, Button, Input, Textarea, Modal, Table, Badge, Loading, Alert } from '../../components/ui';
import type { Role, Permission } from '../../types';

export function AdminRbac() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: '', description: '', permissionIds: [] as string[] });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [rolesRes, permsRes] = await Promise.all([
          rbacApi.listRoles(),
          rbacApi.listPermissions(),
        ]);
        setRoles(rolesRes.data);
        setPermissions(permsRes.data);
      } catch (err) {
        console.error('Erro ao carregar RBAC:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingRole) {
        await rbacApi.updateRole(editingRole.id, form);
      } else {
        await rbacApi.createRole(form);
      }
      setShowCreateModal(false);
      setShowEditModal(false);
      setEditingRole(null);
      setForm({ name: '', description: '', permissionIds: [] });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar role');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta role?')) return;
    try {
      await rbacApi.deleteRole(id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir role');
    }
  };

  const handleInitialize = async () => {
    if (!confirm('Isso vai recriar as roles e permissões padrão. Continuar?')) return;
    try {
      await rbacApi.initialize();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao inicializar RBAC');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Acessos/Permissões</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie roles e controle de acesso (RBAC)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleInitialize}>
            <ShieldCheckIcon className="w-5 h-5" /> Inicializar Padrão
          </Button>
          <Button onClick={() => { setEditingRole(null); setForm({ name: '', description: '', permissionIds: [] }); setShowCreateModal(true); }}>
            <PlusIcon className="w-5 h-5" /> Nova Role
          </Button>
        </div>
      </div>

      {loading ? (
        <Card><Loading text="Carregando roles..." /></Card>
      ) : (
        <Card>
          <CardContent className="pt-0">
            <Table
              columns={[
                { key: 'name', header: 'Nome', render: (r: Role) => <span className="font-medium text-gray-900 dark:text-white capitalize">{r.name.toLowerCase()}</span> },
                { key: 'description', header: 'Descrição', render: (r: Role) => <span className="text-gray-700 dark:text-gray-300">{r.description || '—'}</span> },
                { key: 'permissions', header: 'Permissões', render: (r: Role) => (
                  <div className="flex flex-wrap gap-1">
                    {r.permissions.slice(0, 5).map(rp => <Badge key={rp.id} variant="default" size="sm">{rp.permission.name}</Badge>)}
                    {r.permissions.length > 5 && <Badge variant="gray" size="sm">+{r.permissions.length - 5}</Badge>}
                  </div>
                )},
                { key: 'users', header: 'Usuários', render: (r: Role) => <Badge variant="gray" size="sm">{r._count?.userRoles || 0}</Badge> },
                { key: 'actions', header: '', render: (r: Role) => (
                  <div className="flex items-center gap-1">
                    <Button variant="secondary" size="sm" onClick={() => { setEditingRole(r); setForm({ name: r.name, description: r.description || '', permissionIds: r.permissions.map(rp => rp.permissionId) }); setShowEditModal(true); }}><PencilIcon className="w-4 h-4" /></Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(r.id)}><TrashIcon className="w-4 h-4" /></Button>
                  </div>
                )},
              ]}
              data={roles}
              keyExtractor={(r) => r.id}
              loading={loading}
              emptyMessage="Nenhuma role cadastrada"
            />
          </CardContent>
        </Card>
      )}

      <Modal isOpen={showCreateModal || showEditModal} onClose={() => { setShowCreateModal(false); setShowEditModal(false); setEditingRole(null); setForm({ name: '', description: '', permissionIds: [] }); }} title={editingRole ? 'Editar Role' : 'Nova Role'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input label="Nome *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Textarea label="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">Permissões</label>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 max-h-60 overflow-y-auto p-3 border border-gray-300 dark:border-dark-600 rounded-lg bg-white dark:bg-dark-800">
              {permissions.map(perm => (
                <label key={perm.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.permissionIds.includes(perm.id)}
                    onChange={(e) => setForm({ ...form, permissionIds: e.target.checked ? [...form.permissionIds, perm.id] : form.permissionIds.filter(id => id !== perm.id) })}
                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{perm.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" type="button" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingRole(null); }}>Cancelar</Button>
            <Button type="submit" loading={submitting}>{editingRole ? 'Salvar' : 'Criar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}