import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  PencilIcon,
  TrashIcon,
  UserCircleIcon,
  ClockIcon,
  TagIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  PaperAirplaneIcon,
  EyeIcon,
  EyeSlashIcon,
  PaperClipIcon,
} from '@heroicons/react/24/outline';
import { ticketApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, StatusBadge, PriorityBadge, MessageTypeBadge, Modal, Input, Textarea, Select, Alert, Loading } from '../components/ui';
import { formatDate, cn, getInitials } from '../utils/formatters';
import type { Ticket, TicketStatus, TicketPriority, MessageType } from '../types';

const STATUS_OPTIONS = [
  { value: 'ABERTO', label: 'Aberto' },
  { value: 'EM_TRIAGEM', label: 'Em triagem' },
  { value: 'EM_ATENDIMENTO', label: 'Em atendimento' },
  { value: 'AGUARDANDO_USUARIO', label: 'Aguardando usuário' },
  { value: 'AGUARDANDO_TERCEIROS', label: 'Aguardando terceiros' },
  { value: 'RESOLVIDO', label: 'Resolvido' },
  { value: 'FECHADO', label: 'Fechado' },
  { value: 'REABERTO', label: 'Reaberto' },
];

const PRIORITY_OPTIONS = [
  { value: 'BAIXA', label: 'Baixa' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'ALTA', label: 'Alta' },
  { value: 'URGENTE', label: 'Urgente' },
];

export function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, hasRole, hasPermission } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [messageType, setMessageType] = useState<MessageType>('SUPORTE');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [updatingTicket, setUpdatingTicket] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [satisfactionRating, setSatisfactionRating] = useState<number | null>(null);
  const [satisfactionNps, setSatisfactionNps] = useState<number | null>(null);
  const [satisfactionComment, setSatisfactionComment] = useState('');
  const [submittingSatisfaction, setSubmittingSatisfaction] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Ticket>>({});
  const attachmentInput = useRef<HTMLInputElement>(null);

  const isBasic = hasRole('BASICO') && !hasRole('SUPORTE') && !hasRole('ADMINISTRADOR');
  const isSuporte = hasRole('SUPORTE') || hasRole('ADMINISTRADOR');
  const isAdmin = hasRole('ADMINISTRADOR');
  const canEdit = isSuporte || isAdmin || (isBasic && ticket?.requesterId === user?.id);
  const canChangeStatus = hasPermission('tickets:change-status');
  const canInternalComment = hasPermission('tickets:internal-comment');
  const canDelete = hasPermission('tickets:delete');

  useEffect(() => {
    async function fetchTicket() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await ticketApi.get(id);
        setTicket(res.data);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Erro ao carregar chamado');
      } finally {
        setLoading(false);
      }
    }
    fetchTicket();
  }, [id]);

  const handleAddMessage = async () => {
    if (!newMessage.trim() || !ticket) return;
    setSendingMessage(true);
    try {
      await ticketApi.addMessage(ticket.id, { content: newMessage, type: messageType });
      const res = await ticketApi.get(ticket.id);
      setTicket(res.data);
      setNewMessage('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao enviar mensagem');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleUploadAttachment = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !ticket) return;

    setUploadingAttachment(true);
    try {
      await ticketApi.uploadAttachment(ticket.id, file);
      const response = await ticketApi.get(ticket.id);
      setTicket(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao enviar anexo');
    } finally {
      setUploadingAttachment(false);
      event.target.value = '';
    }
  };

  const handleDownloadAttachment = async (attachmentId: string, fileName: string) => {
    if (!ticket) return;
    try {
      const response = await ticketApi.downloadAttachment(ticket.id, attachmentId);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao baixar anexo');
    }
  };

  const handleUpdateTicket = async () => {
    if (!ticket) return;
    setUpdatingTicket(true);
    try {
      await ticketApi.update(ticket.id, editForm);
      const res = await ticketApi.get(ticket.id);
      setTicket(res.data);
      setShowEditModal(false);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao atualizar chamado');
    } finally {
      setUpdatingTicket(false);
    }
  };

  const handleDelete = async () => {
    if (!ticket) return;
    try {
      await ticketApi.delete?.(ticket.id);
      navigate('/tickets');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao excluir chamado');
    } finally {
      setShowDeleteModal(false);
    }
  };

  const handleAssume = async () => {
    if (!ticket) return;
    try {
      await ticketApi.assume(ticket.id);
      const res = await ticketApi.get(ticket.id);
      setTicket(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao assumir chamado');
    }
  };

  const handleReopen = async () => {
    if (!ticket) return;
    try {
      await ticketApi.reopen(ticket.id);
      const res = await ticketApi.get(ticket.id);
      setTicket(res.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao reabrir chamado');
    }
  };

  const handleSubmitSatisfaction = async () => {
    if (!ticket || satisfactionRating === null || satisfactionNps === null) return;
    setSubmittingSatisfaction(true);
    try {
      const response = await ticketApi.submitSatisfaction(ticket.id, {
        rating: satisfactionRating,
        nps: satisfactionNps,
        comment: satisfactionComment,
      });
      setTicket({ ...ticket, satisfaction: response.data });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao enviar avaliação');
    } finally {
      setSubmittingSatisfaction(false);
    }
  };

  const openEditModal = () => {
    if (!ticket) return;
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
      assigneeId: ticket.assigneeId,
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <Loading text="Carregando chamado..." />;
  }

  if (error && !ticket) {
    return (
      <div className="text-center py-12">
        <Alert variant="danger" className="max-w-md mx-auto">
          {error}
        </Alert>
        <Button variant="secondary" as={Link} to="/tickets" className="mt-4">
          <ArrowLeftIcon className="w-5 h-5" /> Voltar
        </Button>
      </div>
    );
  }

  if (!ticket) return null;

  const visibleMessages = ticket.messages?.filter(m => 
    m.type !== 'INTERNO' || isSuporte
  ) || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate(-1)} className="lg:hidden">
          <ArrowLeftIcon className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <nav className="flex gap-1 text-sm text-gray-500 dark:text-gray-400 mb-2" aria-label="Navegação estrutural">
            <Link to="/dashboard" className="hover:text-gray-700 dark:hover:text-gray-200">Dashboard</Link>
            <span>/</span>
            <Link to="/tickets" className="hover:text-gray-700 dark:hover:text-gray-200">Chamados</Link>
            <span>/</span>
            <span className="text-gray-900 dark:text-white font-medium">{ticket.number}</span>
          </nav>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{ticket.title}</h1>
            <Badge variant="gray">{ticket.number}</Badge>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <Button variant="secondary" onClick={openEditModal}>
              <PencilIcon className="w-5 h-5" /> Editar
            </Button>
          )}
          {canDelete && (
            <Button variant="danger" onClick={() => setShowDeleteModal(true)}>
              <TrashIcon className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>

      {error && <Alert variant="danger" dismissible onDismiss={() => setError('')}>{error}</Alert>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="border-b border-gray-200 dark:border-dark-700 pb-4">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">Descrição</CardTitle>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{formatDate(ticket.createdAt)} por {ticket.requester.name}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="prose dark:prose-invert max-w-none whitespace-pre-wrap">{ticket.description}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Anexos ({ticket.attachments?.length || 0})</CardTitle>
              {canEdit && (
                <>
                  <input
                    ref={attachmentInput}
                    type="file"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.gif,.pdf,.txt"
                    onChange={handleUploadAttachment}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    loading={uploadingAttachment}
                    onClick={() => attachmentInput.current?.click()}
                  >
                    <PaperClipIcon className="w-4 h-4" /> Anexar arquivo
                  </Button>
                </>
              )}
            </CardHeader>
            <CardContent>
              {ticket.attachments?.length ? (
                <ul className="space-y-2">
                  {ticket.attachments.map((attachment) => (
                    <li key={attachment.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-primary-700 hover:bg-gray-50 dark:text-primary-300 dark:hover:bg-dark-700"
                        onClick={() => handleDownloadAttachment(attachment.id, attachment.fileName)}
                      >
                        <PaperClipIcon className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{attachment.fileName}</span>
                        <span className="ml-auto text-xs text-gray-500">{Math.ceil(attachment.fileSize / 1024)} KB</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum arquivo anexado.</p>
              )}
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Formatos aceitos: JPG, PNG, GIF, PDF e TXT. Máximo de 10 MB.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-gray-200 dark:border-dark-700 pb-4 flex items-center justify-between">
              <CardTitle className="text-lg">Conversa</CardTitle>
              <div className="flex items-center gap-2">
                <Select
                  options={[
                    { value: 'SOLICITANTE', label: 'Solicitante' },
                    { value: 'SUPORTE', label: 'Suporte' },
                    ...(canInternalComment ? [{ value: 'INTERNO', label: 'Interno (apenas equipe)' }] : []),
                  ]}
                  value={messageType}
                  onChange={(e) => setMessageType(e.target.value as MessageType)}
                  className="w-40"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {visibleMessages.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">Nenhuma mensagem ainda</p>
              ) : (
                <div className="space-y-4">
                  {visibleMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex gap-3',
                        msg.userId === user?.id ? 'flex-row-reverse' : 'flex-row'
                      )}
                    >
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center font-medium text-sm flex-shrink-0',
                          msg.userId === user?.id
                            ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
                            : 'bg-gray-100 text-gray-700 dark:bg-dark-700 dark:text-gray-300'
                        )}
                      >
                        {getInitials(msg.user.name)}
                      </div>
                      <div className={cn('flex-1 min-w-0', msg.userId === user?.id ? 'text-right' : '')}>
                        <div className="flex items-center gap-2 mb-1">
                          {msg.userId !== user?.id && (
                            <>
                              <span className="font-medium text-gray-900 dark:text-white">{msg.user.name}</span>
                              <MessageTypeBadge type={msg.type} />
                            </>
                          )}
                          <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(msg.createdAt)}</span>
                          {msg.userId === user?.id && (
                            <span className="font-medium text-gray-900 dark:text-white ml-auto">{msg.user.name}</span>
                          )}
                        </div>
                        <div className={cn(
                          'p-3 rounded-lg',
                          msg.type === 'INTERNO' ? 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800' :
                          msg.type === 'SISTEMA' ? 'bg-gray-100 dark:bg-dark-700' :
                          'bg-white dark:bg-dark-800 border border-gray-200 dark:border-dark-700'
                        )}>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-gray-200 dark:border-dark-700 pt-4">
                <div className="flex gap-2">
                  <Textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Digite sua resposta..."
                    rows={3}
                    className="flex-1"
                  />
                  <Button onClick={handleAddMessage} loading={sendingMessage} className="h-fit">
                    <PaperAirplaneIcon className="w-5 h-5" /> Enviar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Histórico</CardTitle>
            </CardHeader>
            <CardContent>
              {ticket.history?.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">Nenhum histórico</p>
              ) : (
                <div className="space-y-3">
                  {ticket.history?.map((h) => (
                    <div key={h.id} className="p-3 bg-gray-50 dark:bg-dark-700/50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900 dark:text-white">{h.field}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(h.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm">
                        {h.oldValue !== null && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 rounded text-xs">
                            <EyeSlashIcon className="w-3 h-3 inline mr-1" /> {h.oldValue}
                          </span>
                        )}
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
                        {h.newValue !== null && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 rounded text-xs">
                            <EyeIcon className="w-3 h-3 inline mr-1" /> {h.newValue}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Por {h.user.name}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Categoria</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <TagIcon className="w-4 h-4 text-gray-400" />
                    {ticket.category.name}
                    {ticket.subcategory && (
                      <>
                        <span className="text-gray-400">/</span>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{ticket.subcategory.name}</span>
                      </>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Departamento</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                    {ticket.department?.name || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Solicitante</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <UserCircleIcon className="w-4 h-4 text-gray-400" />
                    <Link to={`/users/${ticket.requesterId}`} className="hover:text-primary-600 dark:hover:text-primary-400">
                      {ticket.requester.name}
                    </Link>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Responsável</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <UserCircleIcon className="w-4 h-4 text-gray-400" />
                    {ticket.assignee ? (
                      <Link to={`/users/${ticket.assigneeId}`} className="hover:text-primary-600 dark:hover:text-primary-400">
                        {ticket.assignee.name}
                      </Link>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Criado em</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <ClockIcon className="w-4 h-4 text-gray-400" />
                    {formatDate(ticket.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500 dark:text-gray-400">Atualizado em</dt>
                  <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                    <ArrowPathIcon className="w-4 h-4 text-gray-400" />
                    {formatDate(ticket.updatedAt)}
                  </dd>
                </div>
                {ticket.resolvedAt && (
                  <div>
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Resolvido em</dt>
                    <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      <CheckCircleIcon className="w-4 h-4 text-green-500" />
                      {formatDate(ticket.resolvedAt)}
                    </dd>
                  </div>
                )}
                {ticket.closedAt && (
                  <div>
                    <dt className="text-sm text-gray-500 dark:text-gray-400">Fechado em</dt>
                    <dd className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                      <XCircleIcon className="w-4 h-4 text-gray-500" />
                      {formatDate(ticket.closedAt)}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {ticket.slaInstance && (
            <Card>
              <CardHeader><CardTitle className="text-lg">SLA</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Primeira resposta</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {ticket.slaInstance.firstResponseAt
                      ? `Respondido ${formatDate(ticket.slaInstance.firstResponseAt)}`
                      : `Prazo ${formatDate(ticket.slaInstance.responseDueAt)}`}
                  </p>
                  {ticket.slaInstance.responseBreachedAt && <Badge variant="danger" size="sm">SLA violado</Badge>}
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Resolução</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {ticket.slaInstance.resolvedAt
                      ? `Resolvido ${formatDate(ticket.slaInstance.resolvedAt)}`
                      : `Prazo ${formatDate(ticket.slaInstance.resolutionDueAt)}`}
                  </p>
                  {ticket.slaInstance.resolutionBreachedAt && <Badge variant="danger" size="sm">SLA violado</Badge>}
                </div>
                {ticket.slaInstance.pausedAt && <Badge variant="warning" size="sm">Contagem pausada</Badge>}
              </CardContent>
            </Card>
          )}

          {ticket.requesterId === user?.id && ['RESOLVIDO', 'FECHADO'].includes(ticket.status) && (
            <Card>
              <CardHeader><CardTitle className="text-lg">Pesquisa de satisfação</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {ticket.satisfaction ? (
                  <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                    <p>Avaliação registrada: {ticket.satisfaction.rating}/5 · NPS {ticket.satisfaction.nps}/10</p>
                    {ticket.satisfaction.comment && <p>{ticket.satisfaction.comment}</p>}
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">Como você avalia o atendimento? (1 a 5)</p>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(rating => (
                          <Button
                            key={rating}
                            type="button"
                            variant={satisfactionRating === rating ? 'primary' : 'secondary'}
                            onClick={() => setSatisfactionRating(rating)}
                            aria-pressed={satisfactionRating === rating}
                            aria-label={`Nota ${rating} de 5`}
                          >
                            {rating}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">Qual a probabilidade de recomendar nosso suporte? (0 a 10)</p>
                      <div className="flex flex-wrap gap-2">
                        {Array.from({ length: 11 }, (_, nps) => (
                          <Button
                            key={nps}
                            type="button"
                            variant={satisfactionNps === nps ? 'primary' : 'secondary'}
                            onClick={() => setSatisfactionNps(nps)}
                            aria-pressed={satisfactionNps === nps}
                            aria-label={`NPS ${nps} de 10`}
                          >
                            {nps}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      label="Comentário (opcional)"
                      value={satisfactionComment}
                      onChange={event => setSatisfactionComment(event.target.value)}
                      rows={3}
                      maxLength={2000}
                    />
                    <Button
                      onClick={handleSubmitSatisfaction}
                      disabled={satisfactionRating === null || satisfactionNps === null || submittingSatisfaction}
                      loading={submittingSatisfaction}
                    >
                      Enviar avaliação
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isSuporte && !ticket.assigneeId && (
                <Button onClick={handleAssume} className="w-full justify-start gap-2" icon={<UserCircleIcon className="w-5 h-5" />}>
                  Assumir Chamado
                </Button>
              )}
              {canChangeStatus && ticket.assigneeId === user?.id && (
                <Button variant="secondary" onClick={openEditModal} className="w-full justify-start gap-2" icon={<PencilIcon className="w-5 h-5" />}>
                  Alterar Status/Prioridade
                </Button>
              )}
              {['RESOLVIDO', 'FECHADO'].includes(ticket.status) && canChangeStatus && (
                <Button variant="secondary" onClick={handleReopen} className="w-full justify-start gap-2" icon={<ArrowPathIcon className="w-5 h-5" />}>
                  Reabrir Chamado
                </Button>
              )}
              {ticket.attachments && ticket.attachments.length > 0 && (
                <Button variant="secondary" className="w-full justify-start gap-2" icon={<PaperClipIcon className="w-5 h-5" />}>
                  Anexos ({ticket.attachments.length})
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Editar Chamado"
        size="lg"
      >
        <div className="space-y-4">
          <Input label="Título" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
          <Textarea label="Descrição" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={4} required />
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Prioridade"
              options={PRIORITY_OPTIONS}
              value={editForm.priority || ''}
              onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TicketPriority })}
            />
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={editForm.status || ''}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TicketStatus })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancelar</Button>
            <Button onClick={handleUpdateTicket} loading={updatingTicket}>Salvar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Excluir Chamado"
      >
        <p className="text-gray-600 dark:text-gray-400">
          Tem certeza que deseja excluir o chamado <strong>{ticket.number}</strong>? Esta ação não pode ser desfeita.
        </p>
        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-dark-700">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>Cancelar</Button>
          <Button variant="danger" onClick={handleDelete}>Excluir</Button>
        </div>
      </Modal>
    </div>
  );
}