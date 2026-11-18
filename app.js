const STORAGE_KEY = 'igc-helpdesk-tickets';
const USER_KEY = 'igc-helpdesk-user';

// Estado
let tickets = [];
let currentFilter = { status: 'todos', priority: 'todas', search: '' };
let editingTicketId = null;

// Elementos DOM
const elements = {
  ticketList: document.getElementById('ticketList'),
  stats: document.getElementById('stats'),
  newTicketBtn: document.getElementById('newTicketBtn'),
  modal: document.getElementById('ticketModal'),
  modalTitle: document.getElementById('modalTitle'),
  ticketForm: document.getElementById('ticketForm'),
  ticketId: document.getElementById('ticketId'),
  title: document.getElementById('title'),
  description: document.getElementById('description'),
  category: document.getElementById('category'),
  priority: document.getElementById('priority'),
  status: document.getElementById('status'),
  requester: document.getElementById('requester'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelBtn: document.getElementById('cancelBtn'),
  filterStatus: document.getElementById('filterStatus'),
  filterPriority: document.getElementById('filterPriority'),
  searchInput: document.getElementById('searchInput'),
  toast: document.getElementById('toast'),
  userName: document.getElementById('userName'),
};

// Inicialização
function init() {
  loadUser();
  loadTickets();
  renderStats();
  renderTickets();
  bindEvents();
}

// Carregar usuário (simples - localStorage)
function loadUser() {
  let user = localStorage.getItem(USER_KEY);
  if (!user) {
    user = prompt('Digite seu nome para identificar os chamados:') || 'Usuário';
    localStorage.setItem(USER_KEY, user);
  }
  elements.userName.textContent = user;
}

// Carregar chamados do localStorage
function loadTickets() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      tickets = JSON.parse(stored);
    } catch (e) {
      tickets = [];
    }
  } else {
    // Dados de exemplo
    tickets = [
      {
        id: generateId(),
        title: 'Computador não liga',
        description: 'O computador da recepção não está ligando. Botão de power não responde.',
        category: 'Hardware',
        priority: 'Alta',
        status: 'Aberto',
        requester: 'Maria Silva',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: generateId(),
        title: 'Erro no sistema de ponto',
        description: 'Ao tentar registrar o ponto, aparece erro 500. Já testei em 3 máquinas diferentes.',
        category: 'Software',
        priority: 'Urgente',
        status: 'Em Andamento',
        requester: 'João Santos',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: generateId(),
        title: 'Solicitação de acesso ao Drive',
        description: 'Preciso de acesso à pasta "Projetos 2024" no Google Drive da equipe.',
        category: 'Acesso',
        priority: 'Média',
        status: 'Resolvido',
        requester: 'Ana Costa',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ];
    saveTickets();
  }
}

// Salvar chamados no localStorage
function saveTickets() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

// Gerar ID único
function generateId() {
  return 'TK-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substr(2, 4).toUpperCase();
}

// Formatar data
function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Filtrar tickets
function getFilteredTickets() {
  return tickets.filter(t => {
    const matchStatus = currentFilter.status === 'todos' || t.status === currentFilter.status;
    const matchPriority = currentFilter.priority === 'todas' || t.priority === currentFilter.priority;
    const search = currentFilter.search.toLowerCase();
    const matchSearch = search === '' || 
      t.title.toLowerCase().includes(search) || 
      t.description.toLowerCase().includes(search) ||
      t.id.toLowerCase().includes(search);
    return matchStatus && matchPriority && matchSearch;
  });
}

// Renderizar estatísticas
function renderStats() {
  const counts = {
    abertos: tickets.filter(t => t.status === 'Aberto').length,
    andamento: tickets.filter(t => t.status === 'Em Andamento').length,
    resolvidos: tickets.filter(t => t.status === 'Resolvido').length,
    fechados: tickets.filter(t => t.status === 'Fechado').length,
  };
  
  elements.stats.innerHTML = `
    <div class="stat-card abertos">
      <div class="stat-icon">📋</div>
      <div class="stat-info">
        <div class="stat-value">${counts.abertos}</div>
        <div class="stat-label">Abertos</div>
      </div>
    </div>
    <div class="stat-card andamento">
      <div class="stat-icon">⚙️</div>
      <div class="stat-info">
        <div class="stat-value">${counts.andamento}</div>
        <div class="stat-label">Em Andamento</div>
      </div>
    </div>
    <div class="stat-card resolvidos">
      <div class="stat-icon">✅</div>
      <div class="stat-info">
        <div class="stat-value">${counts.resolvidos}</div>
        <div class="stat-label">Resolvidos</div>
      </div>
    </div>
    <div class="stat-card fechados">
      <div class="stat-icon">📦</div>
      <div class="stat-info">
        <div class="stat-value">${counts.fechados}</div>
        <div class="stat-label">Fechados</div>
      </div>
    </div>
  `;
}

// Renderizar lista de tickets
function renderTickets() {
  const filtered = getFilteredTickets();
  
  if (filtered.length === 0) {
    elements.ticketList.innerHTML = `
      <p class="empty-state">
        <span class="empty-state-icon">📭</span><br>
        ${tickets.length === 0 ? 'Nenhum chamado cadastrado.' : 'Nenhum chamado encontrado com os filtros atuais.'}
      </p>
    `;
    return;
  }
  
  elements.ticketList.innerHTML = `
    <table class="ticket-table">
      <thead>
        <tr>
          <th style="width: 100px;">ID</th>
          <th>Título</th>
          <th style="width: 140px;">Categoria</th>
          <th style="width: 120px;">Prioridade</th>
          <th style="width: 140px;">Status</th>
          <th style="width: 160px;">Solicitante</th>
          <th style="width: 180px;">Criado em</th>
          <th style="width: 100px;">Ações</th>
        </tr>
      </thead>
      <tbody>
        ${filtered.map(t => `
          <tr data-id="${t.id}">
            <td class="ticket-id">${t.id}</td>
            <td class="ticket-title" title="${escapeHtml(t.description)}">${escapeHtml(t.title)}</td>
            <td><span class="ticket-category">${escapeHtml(t.category)}</span></td>
            <td><span class="priority-badge priority-${t.priority.toLowerCase()}">${escapeHtml(t.priority)}</span></td>
            <td><span class="status-badge status-${t.status.toLowerCase().replace(' ', '-')}">${escapeHtml(t.status)}</span></td>
            <td class="ticket-requester">${escapeHtml(t.requester)}</td>
            <td class="ticket-date">${formatDate(t.createdAt)}</td>
            <td>
              <div class="ticket-actions">
                <button class="btn-icon edit-btn" title="Editar" data-id="${t.id}">✏️</button>
                <button class="btn-icon delete-btn" title="Excluir" data-id="${t.id}">🗑️</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  
  // Bind ações dos botões
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.id));
  });
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteTicket(btn.dataset.id));
  });
  
  // Click na linha para ver detalhes (opcional)
  document.querySelectorAll('.ticket-table tbody tr').forEach(row => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', (e) => {
      if (!e.target.closest('.btn-icon')) {
        openEditModal(row.dataset.id);
      }
    });
  });
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Abrir modal para novo chamado
function openNewModal() {
  editingTicketId = null;
  elements.modalTitle.textContent = 'Novo Chamado';
  elements.ticketForm.reset();
  elements.ticketId.value = '';
  elements.status.value = 'Aberto';
  elements.requester.value = localStorage.getItem(USER_KEY) || '';
  elements.modal.hidden = false;
  elements.title.focus();
}

// Abrir modal para editar
function openEditModal(id) {
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) return;
  
  editingTicketId = id;
  elements.modalTitle.textContent = 'Editar Chamado';
  elements.ticketId.value = ticket.id;
  elements.title.value = ticket.title;
  elements.description.value = ticket.description;
  elements.category.value = ticket.category;
  elements.priority.value = ticket.priority;
  elements.status.value = ticket.status;
  elements.requester.value = ticket.requester;
  elements.modal.hidden = false;
  elements.title.focus();
}

// Fechar modal
function closeModal() {
  elements.modal.hidden = true;
  editingTicketId = null;
}

// Salvar chamado
function saveTicket(e) {
  e.preventDefault();
  
  const data = {
    id: editingTicketId || generateId(),
    title: elements.title.value.trim(),
    description: elements.description.value.trim(),
    category: elements.category.value,
    priority: elements.priority.value,
    status: elements.status.value,
    requester: elements.requester.value.trim(),
    updatedAt: new Date().toISOString(),
  };
  
  if (editingTicketId) {
    const idx = tickets.findIndex(t => t.id === editingTicketId);
    if (idx !== -1) {
      data.createdAt = tickets[idx].createdAt;
      tickets[idx] = data;
      showToast('Chamado atualizado com sucesso!', 'success');
    }
  } else {
    data.createdAt = data.updatedAt;
    tickets.unshift(data);
    showToast('Chamado criado com sucesso!', 'success');
  }
  
  saveTickets();
  renderStats();
  renderTickets();
  closeModal();
}

// Excluir chamado
function deleteTicket(id) {
  if (!confirm('Tem certeza que deseja excluir este chamado?')) return;
  
  tickets = tickets.filter(t => t.id !== id);
  saveTickets();
  renderStats();
  renderTickets();
  showToast('Chamado excluído.', 'success');
}

// Toast notification
function showToast(message, type = 'success') {
  const toast = elements.toast;
  toast.textContent = message;
  toast.className = 'toast show ' + type;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Bind eventos
function bindEvents() {
  elements.newTicketBtn.addEventListener('click', openNewModal);
  elements.closeModalBtn.addEventListener('click', closeModal);
  elements.cancelBtn.addEventListener('click', closeModal);
  elements.ticketForm.addEventListener('submit', saveTicket);
  
  elements.filterStatus.addEventListener('change', (e) => {
    currentFilter.status = e.target.value;
    renderTickets();
  });
  
  elements.filterPriority.addEventListener('change', (e) => {
    currentFilter.priority = e.target.value;
    renderTickets();
  });
  
  elements.searchInput.addEventListener('input', (e) => {
    currentFilter.search = e.target.value;
    renderTickets();
  });
  
  // Fechar modal clicando fora
  elements.modal.addEventListener('click', (e) => {
    if (e.target === elements.modal) closeModal();
  });
  
  // ESC para fechar modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !elements.modal.hidden) closeModal();
  });
}

// Iniciar
init();