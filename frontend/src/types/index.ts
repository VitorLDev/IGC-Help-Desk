export type RoleName = 'BASICO' | 'SUPORTE' | 'ADMINISTRADOR';

export type TicketStatus =
  | 'ABERTO'
  | 'EM_TRIAGEM'
  | 'EM_ATENDIMENTO'
  | 'AGUARDANDO_USUARIO'
  | 'AGUARDANDO_TERCEIROS'
  | 'RESOLVIDO'
  | 'FECHADO'
  | 'REABERTO';

export type TicketPriority = 'BAIXA' | 'NORMAL' | 'ALTA' | 'URGENTE';

export type MessageType = 'SOLICITANTE' | 'SUPORTE' | 'INTERNO' | 'SISTEMA';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  isActive: boolean;
  departmentId?: string | null;
  department?: Department | null;
  userRoles: UserRole[];
  createdAt: string;
  updatedAt: string;
}

export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  role: Role;
  createdAt: string;
}

export interface Role {
  id: string;
  name: RoleName;
  description?: string | null;
  permissions: RolePermission[];
  _count?: { userRoles: number };
  createdAt: string;
  updatedAt: string;
}

export interface Permission {
  id: string;
  name: string;
  description?: string | null;
  resource: string;
  action: string;
  createdAt: string;
  updatedAt: string;
}

export interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  permission: Permission;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  _count?: { users: number; tickets: number };
  createdAt: string;
  updatedAt: string;
}

export interface TicketCategory {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  subcategories?: TicketSubcategory[];
  _count?: { tickets: number };
  createdAt: string;
  updatedAt: string;
}

export interface TicketSubcategory {
  id: string;
  name: string;
  description?: string | null;
  categoryId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  number: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryId: string;
  subcategoryId?: string | null;
  requesterId: string;
  assigneeId?: string | null;
  departmentId?: string | null;
  category: TicketCategory;
  subcategory?: TicketSubcategory | null;
  requester: User;
  assignee?: User | null;
  department?: Department | null;
  messages?: TicketMessage[];
  attachments?: TicketAttachment[];
  history?: TicketHistory[];
  assignments?: TicketAssignment[];
  slaInstance?: TicketSlaInstance | null;
  satisfaction?: TicketSatisfaction | null;
  _count?: { messages: number; attachments: number };
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
  resolvedAt?: string | null;
}

export interface TicketSatisfaction {
  id: string;
  rating: number;
  nps: number | null;
  comment?: string | null;
  respondedAt: string;
}

export interface TicketMessage {
  id: string;
  content: string;
  type: MessageType;
  ticketId: string;
  userId: string;
  user: User;
  createdAt: string;
  updatedAt: string;
}

export interface TicketAttachment {
  id: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  ticketId: string;
  userId: string;
  user: User;
  createdAt: string;
}

export interface TicketHistory {
  id: string;
  field: string;
  oldValue?: string | null;
  newValue?: string | null;
  ticketId: string;
  userId: string;
  user: User;
  createdAt: string;
}

export interface TicketAssignment {
  id: string;
  ticketId: string;
  assigneeId: string;
  assignedById: string;
  assignee: User;
  assignedBy: User;
  assignedAt: string;
  unassignedAt?: string | null;
}

export interface TicketSlaInstance {
  responseDueAt: string;
  resolutionDueAt: string;
  firstResponseAt?: string | null;
  resolvedAt?: string | null;
  responseBreachedAt?: string | null;
  resolutionBreachedAt?: string | null;
  pausedAt?: string | null;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  userId: string;
  ticketId?: string | null;
  ticket?: Ticket | null;
  createdAt: string;
  readAt?: string | null;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  oldData?: Record<string, any> | null;
  newData?: Record<string, any> | null;
  userId: string;
  user: User;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  type: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TicketFilters {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  categoryId?: string;
  departmentId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  mine?: boolean;
}

export interface UserFilters {
  page?: number;
  limit?: number;
  search?: string;
  roleId?: string;
  departmentId?: string;
  isActive?: boolean;
}

export interface DashboardStats {
  total: number;
  abertos: number;
  andamento: number;
  aguardandoUsuario: number;
  resolvidos: number;
  fechados: number;
  altaPrioridade: number;
  meusChamados: number;
  ticketsPorMes: { mes: string; total: number }[];
  ticketsPorCategoria: { categoria: string; count: number }[];
}

export interface TicketStats {
  total: number;
  byStatus: { status: string; count: number }[];
  byPriority: { priority: string; count: number }[];
  byCategory: { categoria: string; count: number }[];
  recent: Ticket[];
}

export interface ExecutiveDashboardMetrics {
  period: { from: string; to: string };
  openTickets: number;
  closedTickets: number;
  backlog: number;
  mttaMinutes: number;
  mttrMinutes: number;
  slaCompliance: number;
  slaBreaches: number;
  resolvedTickets: number;
  satisfactionAverage: number;
  npsAverage: number;
  satisfactionResponses: number;
  satisfactionTrend: { month: string; averageRating: number; averageNps: number | null; responses: number }[];
  satisfactionByDepartment: { name: string; averageRating: number; averageNps: number | null; responses: number }[];
  satisfactionByTechnician: { name: string; averageRating: number; averageNps: number | null; responses: number }[];
  topCategories: { name: string; count: number }[];
  topDepartments: { name: string; count: number }[];
  topRequesters: { name: string; count: number }[];
  ticketsByMonth: { month: string; total: number }[];
}

export interface SlaDashboardMetrics {
  period: { from: string; to: string };
  activeInstances: number;
  responseBreaches: number;
  resolutionBreaches: number;
  totalBreaches: number;
  compliance: number;
  dueSoon: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface CreateTicketData {
  title: string;
  description: string;
  categoryId: string;
  subcategoryId?: string;
  priority: TicketPriority;
  departmentId?: string;
}

export interface UpdateTicketData {
  title?: string;
  description?: string;
  categoryId?: string;
  subcategoryId?: string;
  priority?: TicketPriority;
  status?: TicketStatus;
  assigneeId?: string | null;
  departmentId?: string | null;
}

export interface CreateMessageData {
  content: string;
  type: MessageType;
}