import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { TicketIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button, Input, Alert } from '../components/ui';
import { authApi } from '../services/api';

export function Login() {
  const { login, refreshUser, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [entraEnabled, setEntraEnabled] = useState(false);
  const entraCallbackStarted = useRef(false);

  useEffect(() => {
    authApi.entraStatus()
      .then(({ data }) => setEntraEnabled(data.enabled))
      .catch((statusError) => console.error('Erro ao verificar autenticação Microsoft:', statusError));
  }, []);

  useEffect(() => {
    const result = new URLSearchParams(location.search).get('entra');
    if (result === 'error') {
      setError('Não foi possível entrar com a conta Microsoft. Verifique a configuração ou contate o administrador.');
      return;
    }
    if (result !== 'success' || entraCallbackStarted.current) return;

    entraCallbackStarted.current = true;
    setIsLoading(true);
    authApi.entraSession()
      .then(async ({ data }) => {
        localStorage.setItem('accessToken', data.accessToken);
        await refreshUser();
        navigate('/dashboard', { replace: true });
      })
      .catch((sessionError) => {
        setError(sessionError.response?.data?.error || 'A sessão Microsoft expirou. Tente entrar novamente.');
      })
      .finally(() => setIsLoading(false));
  }, [location.search, navigate, refreshUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      const errMsg = err.response?.data?.error || err.message || 'Credenciais inválidas. Tente novamente.';
      setError(errMsg);
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-900 flex items-center justify-center p-4">
      <div className="fixed top-4 right-4 z-10">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-700 shadow-lg"
          aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
        >
          {theme === 'light' ? (
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}
        </button>
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center">
              <TicketIcon className="w-7 h-7 text-white" />
            </div>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">IGC HelpDesk</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Sistema de Gerenciamento de Chamados</p>
        </div>

        <div className="card p-6 sm:p-8">
          {error && (
            <Alert variant="danger" dismissible onDismiss={() => setError('')} className="mb-6">
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="E-mail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
              autoComplete="email"
              autoFocus
            />

            <Input
              label="Senha"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-600 dark:text-gray-400">Lembrar-me</span>
              </label>
              <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400">
                Esqueci a senha
              </Link>
            </div>

            <Button type="submit" className="w-full" loading={isLoading || authLoading}>
              Entrar
            </Button>
          </form>

          <div className="mt-6">
            <button
              type="button"
              className="w-full btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
              disabled={!entraEnabled || isLoading}
              onClick={() => window.location.assign('/api/auth/entra/start')}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
              Entrar com Microsoft (Entra ID)
            </button>
            {!entraEnabled && (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
                Autenticação Microsoft ainda não configurada.
              </p>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          Instituto de Gestão e Cidadania &copy; 2024
        </p>
      </div>
    </div>
  );
}