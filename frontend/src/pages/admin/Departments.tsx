import React, { useEffect, useState } from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { departmentApi } from '../../services/api';
import { Card, CardContent, Button, Input, Textarea, Modal, Table, Badge, Loading, Alert } from '../../components/ui';
import type { Department } from '../../types';

export function AdminDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchDepartments() {
      setLoading(true);
      try {
        const res = await departmentApi.list({ includeInactive: true });
        setDepartments(res.data);
      } catch (err) {
        console.error('Erro ao carregar departamentos:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDepartments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingDepartment) {
        await departmentApi.update(editingDepartment.id, form);
      } else {
        await departmentApi.create(form);
      }
      setShowCreateModal(false);
      setShowEditModal(false);
      setEditingDepartment(null);
      setForm({ name: '', description: '' });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar departamento');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este departamento?')) return;
    try {
      await departmentApi.delete(id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir departamento');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Departamentos</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie departamentos e setores</p>
        </div>
        <Button onClick={() => { setEditingDepartment(null); setForm({ name: '', description: '' }); setShowCreateModal(true); }}>
          <PlusIcon className="w-5 h-5" /> Novo Departamento
        </Button>
      </div>

      {loading ? (
        <Card><Loading text="Carregando departamentos..." /></Card>
      ) : (
        <Card>
          <CardContent className="pt-0">
            <Table
              columns={[
                { key: 'name', header: 'Nome', render: (d: Department) => <span className="font-medium text-gray-900 dark:text-white">{d.name}</span> },
                { key: 'description', header: 'Descrição', render: (d: Department) => <span className="text-gray-700 dark:text-gray-300">{d.description || '—'}</span> },
                { key: 'users', header: 'Usuários', render: (d: Department) => <span className="text-gray-700 dark:text-gray-300">{d._count?.users || 0}</span> },
                { key: 'tickets', header: 'Chamados', render: (d: Department) => <span className="text-gray-700 dark:text-gray-300">{d._count?.tickets || 0}</span> },
                { key: 'isActive', header: 'Status', render: (d: Department) => <Badge variant={d.isActive ? 'success' : 'danger'} size="sm">{d.isActive ? 'Ativo' : 'Inativo'}</Badge> },
                { key: 'actions', header: '', render: (d: Department) => (
                  <div className="flex items-center gap-1">
                    <Button variant="secondary" size="sm" onClick={() => { setEditingDepartment(d); setForm({ name: d.name, description: d.description || '' }); setShowEditModal(true); }}><PencilIcon className="w-4 h-4" /></Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(d.id)}><TrashIcon className="w-4 h-4" /></Button>
                  </div>
                )},
              ]}
              data={departments}
              keyExtractor={(d) => d.id}
              loading={loading}
              emptyMessage="Nenhum departamento cadastrado"
            />
          </CardContent>
        </Card>
      )}

      <Modal isOpen={showCreateModal || showEditModal} onClose={() => { setShowCreateModal(false); setShowEditModal(false); setEditingDepartment(null); setForm({ name: '', description: '' }); }} title={editingDepartment ? 'Editar Departamento' : 'Novo Departamento'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input label="Nome *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Textarea label="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" type="button" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingDepartment(null); }}>Cancelar</Button>
            <Button type="submit" loading={submitting}>{editingDepartment ? 'Salvar' : 'Criar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}