import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, PlusIcon } from '@heroicons/react/24/outline';
import { ticketApi, categoryApi, departmentApi } from '../services/api';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Select, Textarea, Alert, Loading } from '../components/ui';
import type { TicketCategory, Department } from '../types';

export function NewTicket() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subcategories, setSubcategories] = useState<{ value: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    subcategoryId: '',
    priority: 'NORMAL' as const,
    departmentId: '',
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [catsRes, deptsRes] = await Promise.all([
          categoryApi.list(),
          departmentApi.list(),
        ]);
        setCategories(catsRes.data);
        setDepartments(deptsRes.data);
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    if (form.categoryId) {
      const cat = categories.find(c => c.id === form.categoryId);
      if (cat?.subcategories) {
        setSubcategories(cat.subcategories.map(s => ({ value: s.id, label: s.name })));
      } else {
        setSubcategories([]);
      }
      setForm(prev => ({ ...prev, subcategoryId: '' }));
    } else {
      setSubcategories([]);
    }
  }, [form.categoryId, categories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await ticketApi.create(form);
      navigate('/tickets');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao criar chamado');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Loading text="Carregando formulário..." />;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeftIcon className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Novo Chamado</h1>
          <p className="text-gray-500 dark:text-gray-400">Preencha os campos abaixo para registrar sua solicitação</p>
        </div>
      </div>

      {error && <Alert variant="danger" dismissible onDismiss={() => setError('')}>{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Informações do Chamado</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Título *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Descreva brevemente o problema ou solicitação"
              required
              maxLength={200}
            />

            <Textarea
              label="Descrição *"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Descreva detalhadamente o problema, incluindo passos para reproduzir, mensagens de erro, etc."
              rows={6}
              required
              minLength={10}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <Select
                label="Categoria *"
                options={[{ value: '', label: 'Selecione uma categoria' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                required
              />

              <Select
                label="Subcategoria"
                options={[{ value: '', label: 'Selecione uma subcategoria' }, ...subcategories]}
                value={form.subcategoryId}
                onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })}
                disabled={subcategories.length === 0}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Select
                label="Prioridade *"
                options={[
                  { value: 'BAIXA', label: 'Baixa - Não urgente, pode aguardar' },
                  { value: 'NORMAL', label: 'Normal - Padrão' },
                  { value: 'ALTA', label: 'Alta - Requer atenção em breve' },
                  { value: 'URGENTE', label: 'Urgente - Crítico, requer atenção imediata' },
                ]}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                required
              />

              <Select
                label="Departamento"
                options={[{ value: '', label: 'Selecione seu departamento' }, ...departments.map(d => ({ value: d.id, label: d.name }))]}
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-dark-700">
              <Button variant="secondary" type="button" onClick={() => navigate(-1)}>
                <ArrowLeftIcon className="w-5 h-5" /> Cancelar
              </Button>
              <Button type="submit" loading={submitting}>
                <PlusIcon className="w-5 h-5" /> Criar Chamado
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}