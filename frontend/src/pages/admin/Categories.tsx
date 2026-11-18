import React, { useEffect, useState } from 'react';
import { PlusIcon, PencilIcon, TrashIcon, PlusCircleIcon } from '@heroicons/react/24/outline';
import { categoryApi } from '../../services/api';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Textarea, Modal, Table, Badge, Loading, Alert } from '../../components/ui';
import type { TicketCategory, TicketSubcategory } from '../../types';

export function AdminCategories() {
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TicketCategory | null>(null);
  const [showSubcategoryModal, setShowSubcategoryModal] = useState(false);
  const [subcategoryCategoryId, setSubcategoryCategoryId] = useState('');
  const [form, setForm] = useState({ name: '', description: '' });
  const [subForm, setSubForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchCategories() {
      setLoading(true);
      try {
        const res = await categoryApi.list({ includeInactive: true });
        setCategories(res.data);
      } catch (err) {
        console.error('Erro ao carregar categorias:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingCategory) {
        await categoryApi.update(editingCategory.id, form);
      } else {
        await categoryApi.create(form);
      }
      setShowCreateModal(false);
      setShowEditModal(false);
      setEditingCategory(null);
      setForm({ name: '', description: '' });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar categoria');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubcategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await categoryApi.createSubcategory(subcategoryCategoryId, subForm);
      setShowSubcategoryModal(false);
      setSubForm({ name: '', description: '' });
      setSubcategoryCategoryId('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar subcategoria');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta categoria?')) return;
    try {
      await categoryApi.delete(id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir categoria');
    }
  };

  const handleDeleteSubcategory = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta subcategoria?')) return;
    try {
      await categoryApi.deleteSubcategory(id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir subcategoria');
    }
  };

  const openSubcategoryModal = (categoryId: string) => {
    setSubcategoryCategoryId(categoryId);
    setShowSubcategoryModal(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Categorias</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie categorias e subcategorias de chamados</p>
        </div>
        <Button onClick={() => { setEditingCategory(null); setForm({ name: '', description: '' }); setShowCreateModal(true); }}>
          <PlusIcon className="w-5 h-5" /> Nova Categoria
        </Button>
      </div>

      {loading ? (
        <Card><Loading text="Carregando categorias..." /></Card>
      ) : (
        <div className="space-y-6">
          {categories.map((category) => (
            <Card key={category.id}>
              <CardHeader className="border-b border-gray-200 dark:border-dark-700 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/></svg>
                    </div>
                    <div>
                      <CardTitle className="text-lg">{category.name}</CardTitle>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{category.description || 'Sem descrição'}</p>
                    </div>
                    <Badge variant={category.isActive ? 'success' : 'danger'} size="sm">
                      {category.isActive ? 'Ativa' : 'Inativa'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => openSubcategoryModal(category.id)}>
                      <PlusCircleIcon className="w-4 h-4" /> Subcategoria
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => { setEditingCategory(category); setForm({ name: category.name, description: category.description || '' }); setShowEditModal(true); }}>
                      <PencilIcon className="w-4 h-4" />
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleDeleteCategory(category.id)}>
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {category.subcategories && category.subcategories.length > 0 ? (
                  <Table
                    columns={[
                      { key: 'name', header: 'Nome', render: (s: TicketSubcategory) => <span className="font-medium text-gray-900 dark:text-white">{s.name}</span> },
                      { key: 'description', header: 'Descrição', render: (s: TicketSubcategory) => <span className="text-gray-700 dark:text-gray-300">{s.description || '—'}</span> },
                      { key: 'isActive', header: 'Status', render: (s: TicketSubcategory) => <Badge variant={s.isActive ? 'success' : 'danger'} size="sm">{s.isActive ? 'Ativa' : 'Inativa'}</Badge> },
                      { key: 'actions', header: '', render: (s: TicketSubcategory) => (
                        <div className="flex items-center gap-1">
                          <Button variant="danger" size="sm" onClick={() => handleDeleteSubcategory(s.id)}><TrashIcon className="w-4 h-4" /></Button>
                        </div>
                      )},
                    ]}
                    data={category.subcategories}
                    keyExtractor={(s) => s.id}
                    emptyMessage="Nenhuma subcategoria"
                  />
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-4">Nenhuma subcategoria cadastrada</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showCreateModal || showEditModal} onClose={() => { setShowCreateModal(false); setShowEditModal(false); setEditingCategory(null); setForm({ name: '', description: '' }); }} title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'} size="lg">
        <form onSubmit={handleCategorySubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input label="Nome *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Textarea label="Descrição" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" type="button" onClick={() => { setShowCreateModal(false); setShowEditModal(false); setEditingCategory(null); }}>Cancelar</Button>
            <Button type="submit" loading={submitting}>{editingCategory ? 'Salvar' : 'Criar'}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showSubcategoryModal} onClose={() => { setShowSubcategoryModal(false); setSubForm({ name: '', description: '' }); setSubcategoryCategoryId(''); }} title="Nova Subcategoria" size="md">
        <form onSubmit={handleSubcategorySubmit} className="space-y-4">
          {error && <Alert variant="danger">{error}</Alert>}
          <Input label="Nome *" value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} required />
          <Textarea label="Descrição" value={subForm.description} onChange={(e) => setSubForm({ ...subForm, description: e.target.value })} rows={3} />
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" type="button" onClick={() => { setShowSubcategoryModal(false); }}>Cancelar</Button>
            <Button type="submit" loading={submitting}>Criar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}