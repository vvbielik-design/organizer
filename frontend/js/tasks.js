requireAuth();

let allTasks = [];
let editingId = null;
let modalInst = null;

async function loadTasks() {
  const priority = document.getElementById('filterPriority').value;
  const q = priority ? `?priority=${encodeURIComponent(priority)}` : '';
  allTasks = await apiFetch(`/tasks${q}`) || [];
  renderKanban();
}

function renderKanban() {
  const cols = { 'Нове': 'colNew', 'В процесі': 'colProgress', 'Готове': 'colDone' };
  const counts = { 'Нове': 0, 'В процесі': 0, 'Готове': 0 };

  Object.keys(cols).forEach(status => {
    document.getElementById(cols[status]).innerHTML = '';
  });

  allTasks.forEach(task => {
    counts[task.status] = (counts[task.status] || 0) + 1;
    const card = buildTaskCard(task);
    document.getElementById(cols[task.status] || 'colNew').appendChild(card);
  });

  document.getElementById('countNew').textContent = counts['Нове'] || 0;
  document.getElementById('countProgress').textContent = counts['В процесі'] || 0;
  document.getElementById('countDone').textContent = counts['Готове'] || 0;
  document.getElementById('totalBadge').textContent = `${allTasks.length} завдань`;
}

function buildTaskCard(task) {
  const div = document.createElement('div');
  div.className = 'task-card';
  div.onclick = () => openEditModal(task.id);

  const priorityCls = task.priority === 'Високий' ? 'high' : task.priority === 'Середній' ? 'mid' : 'low';
  const deadlineHtml = task.deadline
    ? `<div class="text-muted mt-1" style="font-size:.72rem"><i class="bi bi-clock me-1"></i>${formatDate(task.deadline)}</div>`
    : '';

  div.innerHTML = `
    <div class="fw-semibold small mb-1">${task.title}</div>
    ${task.description ? `<div class="text-muted" style="font-size:.75rem">${task.description}</div>` : ''}
    <div class="d-flex justify-content-between align-items-center mt-2">
      <span class="priority-badge ${priorityCls}">${task.priority}</span>
      ${deadlineHtml}
    </div>`;
  return div;
}

function openCreateModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Нове завдання';
  document.getElementById('taskId').value = '';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskStatus').value = 'Нове';
  document.getElementById('taskPriority').value = 'Середній';
  document.getElementById('taskDeadline').value = '';
  document.getElementById('btnDeleteTask').classList.add('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('taskModal'));
  modalInst.show();
}

async function openEditModal(id) {
  const task = allTasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Редагувати завдання';
  document.getElementById('taskId').value = id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDesc').value = task.description || '';
  document.getElementById('taskStatus').value = task.status;
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskDeadline').value = task.deadline ? task.deadline.slice(0,10) : '';
  document.getElementById('btnDeleteTask').classList.remove('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('taskModal'));
  modalInst.show();
}

async function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const alertEl = document.getElementById('modalAlert');
  if (!title) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = "Назва завдання обов'язкова";
    return;
  }
  const body = {
    title,
    description: document.getElementById('taskDesc').value,
    status: document.getElementById('taskStatus').value,
    priority: document.getElementById('taskPriority').value,
    deadline: document.getElementById('taskDeadline').value || undefined
  };
  const res = editingId
    ? await apiFetch(`/tasks/${editingId}`, { method: 'PUT', body: JSON.stringify(body) })
    : await apiFetch('/tasks', { method: 'POST', body: JSON.stringify(body) });
  if (res && res.error) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = res.error;
    return;
  }
  modalInst.hide();
  loadTasks();
}

async function deleteTask() {
  if (!editingId) return;
  await apiFetch(`/tasks/${editingId}`, { method: 'DELETE' });
  modalInst.hide();
  loadTasks();
}

loadTasks();
