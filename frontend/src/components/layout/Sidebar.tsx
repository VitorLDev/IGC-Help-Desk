import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  TicketIcon,
  PlusCircleIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  SunIcon,
  MoonIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/formatters';
import type { RoleName } from '../../types';

const navigation: {
  name: string;
  href: string;
  icon: typeof HomeIcon;
  roles: RoleName[];
  children?: { name: string; href: string; icon: typeof HomeIcon }[];
}[] = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon, roles: ['BASICO', 'SUPORTE', 'ADMINISTRADOR'] },
  { name: 'Meus Chamados', href: '/tickets', icon: TicketIcon, roles: ['BASICO', 'SUPORTE', 'ADMINISTRADOR'] },
  { name: 'Novo Chamado', href: '/tickets/new', icon: PlusCircleIcon, roles: ['BASICO', 'SUPORTE', 'ADMINISTRADOR'] },
  { name: 'Todos os Chamados', href: '/tickets/all', icon: TicketIcon, roles: ['SUPORTE', 'ADMINISTRADOR'] },
  { name: 'Relatórios', href: '/reports', icon: ChartBarIcon, roles: ['SUPORTE', 'ADMINISTRADOR'] },
  { name: 'Administração', href: '/admin', icon: Cog6ToothIcon, roles: ['ADMINISTRADOR'], children: [
    { name: 'Usuários', href: '/admin/users', icon: UserCircleIcon },
    { name: 'Categorias', href: '/admin/categories', icon: TicketIcon },
    { name: 'Departamentos', href: '/admin/departments', icon: HomeIcon },
    { name: 'Acessos/Permissões', href: '/admin/rbac', icon: Cog6ToothIcon },
    { name: 'Configurações', href: '/admin/settings', icon: Cog6ToothIcon },
    { name: 'Auditoria', href: '/admin/audit', icon: ChartBarIcon },
  ]},
];

export function Sidebar() {
  const { user, hasRole, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [collapsed, setCollapsed] = React.useState(false);
  const [openSubmenu, setOpenSubmenu] = React.useState<string | null>(null);

  const filteredNav = navigation.filter(item => item.roles.some(hasRole));

  if (!user) return null;

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 transition-all duration-300 flex flex-col',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Menu lateral"
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-dark-700">
        {!collapsed && (
          <NavLink to="/dashboard" className="flex items-center gap-2" aria-label="IGC HelpDesk - Início">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <TicketIcon className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900 dark:text-white text-lg">IGC HelpDesk</span>
          </NavLink>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors',
            collapsed && 'ml-auto'
          )}
          aria-label={collapsed ? 'Expandir menu' : 'Colapsar menu'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRightIcon className="w-5 h-5" /> : <ChevronLeftIcon className="w-5 h-5" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Navegação principal">
        {filteredNav.map((item) => {
          const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
          const hasChildren = item.children && item.children.length > 0;
          const isSubmenuOpen = openSubmenu === item.href;

          if (hasChildren) {
            return (
              <div key={item.href}>
                <button
                  onClick={() => setOpenSubmenu(isSubmenuOpen ? null : item.href)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800',
                    isActive || isSubmenuOpen
                      ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-700'
                  )}
                  aria-expanded={isSubmenuOpen}
                  aria-controls={`${item.href}-submenu`}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                  {!collapsed && (
                    <ChevronRightIcon
                      className={cn(
                        'w-4 h-4 ml-auto transition-transform',
                        isSubmenuOpen && 'rotate-90'
                      )}
                      aria-hidden="true"
                    />
                  )}
                </button>
                {!collapsed && (
                  <ul
                    id={`${item.href}-submenu`}
                    role="list"
                    className={cn(
                      'mt-1 ml-10 space-y-1 overflow-hidden transition-all duration-200',
                      isSubmenuOpen ? 'max-h-60 opacity-100' : 'max-h-0 opacity-0'
                    )}
                  >
                    {item.children!.map((child) => (
                      <li key={child.href}>
                        <NavLink
                          to={child.href}
                          className={({ isActive }) => cn(
                            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                            'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800',
                            isActive
                              ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-700'
                          )}
                        >
                          <child.icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                          <span>{child.name}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800',
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-700'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-200 dark:border-dark-700">
        <div className="space-y-2">
          <button
            onClick={toggleTheme}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-700 transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800'
            )}
            aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
          >
            {theme === 'light' ? <MoonIcon className="w-5 h-5" /> : <SunIcon className="w-5 h-5" />}
            {!collapsed && <span>{theme === 'light' ? 'Modo escuro' : 'Modo claro'}</span>}
          </button>

          <NavLink
            to="/profile"
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-dark-700 transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800'
            )}
          >
            <UserCircleIcon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">Perfil</span>}
          </NavLink>

          <button
            onClick={logout}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors',
              'focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-dark-800'
            )}
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">Sair</span>}
          </button>
        </div>

        {!collapsed && user && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-dark-700">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center text-primary-700 dark:text-primary-300 font-medium text-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {user.userRoles.map(ur => (
                <span
                  key={ur.id}
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
                >
                  {ur.role.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}