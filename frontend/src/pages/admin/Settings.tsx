import { useEffect, useState } from 'react';
import { settingsApi } from '../../services/api';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Alert, Loading } from '../../components/ui';

export function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function fetchSettings() {
      setLoading(true);
      try {
        const res = await settingsApi.getAll();
        setSettings(res.data);
      } catch (err) {
        console.error('Erro ao carregar configurações:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async (key: string) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await settingsApi.update(key, settings[key]);
      setSuccess(`Configuração "${key}" salva com sucesso!`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao salvar configuração');
    } finally {
      setSaving(false);
    }
  };

  const handleInitialize = async () => {
    if (!confirm('Isso vai restaurar todas as configurações padrão. Continuar?')) return;
    setSaving(true);
    try {
      await settingsApi.initializeDefaults();
      const res = await settingsApi.getAll();
      setSettings(res.data);
      setSuccess('Configurações padrão restauradas!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao inicializar configurações');
    } finally {
      setSaving(false);
    }
  };

  const settingGroups = [
    {
      title: 'Sistema',
      fields: [
        { key: 'systemName', label: 'Nome do Sistema', type: 'text' },
        { key: 'systemLogo', label: 'Logo (URL)', type: 'text' },
        { key: 'defaultTheme', label: 'Tema Padrão', type: 'select', options: ['light', 'dark'] },
      ],
    },
    {
      title: 'Chamados',
      fields: [
        { key: 'ticketAutoAssign', label: 'Atribuição Automática', type: 'boolean' },
        { key: 'maxAttachmentSize', label: 'Tamanho Máximo de Anexo (bytes)', type: 'number' },
        { key: 'allowedAttachmentTypes', label: 'Tipos de Anexo Permitidos', type: 'text' },
      ],
    },
    {
      title: 'Notificações',
      fields: [
        { key: 'emailNotifications', label: 'Notificações por E-mail', type: 'boolean' },
        { key: 'teamsNotifications', label: 'Notificações Microsoft Teams', type: 'boolean' },
      ],
    },
    {
      title: 'Segurança',
      fields: [
        { key: 'sessionTimeout', label: 'Timeout de Sessão (segundos)', type: 'number' },
        { key: 'passwordMinLength', label: 'Tamanho Mínimo da Senha', type: 'number' },
      ],
    },
  ];

  if (loading) {
    return <Card><Loading text="Carregando configurações..." /></Card>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configurações</h1>
          <p className="text-gray-500 dark:text-gray-400">Gerencie configurações globais do sistema</p>
        </div>
        <Button variant="secondary" onClick={handleInitialize} loading={saving}>
          Restaurar Padrões
        </Button>
      </div>

      {error && <Alert variant="danger" dismissible onDismiss={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onDismiss={() => setSuccess('')}>{success}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        {settingGroups.map((group) => (
          <Card key={group.title}>
            <CardHeader>
              <CardTitle>{group.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {group.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1 dark:text-gray-300">
                    {field.label}
                  </label>
                  {field.type === 'boolean' ? (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[field.key] === true}
                        onChange={(e) => handleChange(field.key, e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">Ativado</span>
                    </label>
                  ) : field.type === 'number' ? (
                    <Input
                      type="number"
                      value={settings[field.key] || ''}
                      onChange={(e) => handleChange(field.key, Number(e.target.value))}
                      onBlur={() => handleSave(field.key)}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={settings[field.key] || ''}
                      onChange={(e) => { handleChange(field.key, e.target.value); handleSave(field.key); }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white dark:bg-dark-800 dark:border-dark-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      {field.options!.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : (
                    <Input
                      value={settings[field.key] || ''}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      onBlur={() => handleSave(field.key)}
                    />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}