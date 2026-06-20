requireAuth();

let allNotes = [];
let editingId = null;
let modalInst = null;

async function loadNotes() {
  allNotes = await apiFetch('/notes') || [];
  filterNotes();
}

function filterNotes() {
  const q = (document.getElementById('searchInput').value || '').toLowerCase();
  const filtered = q
    ? allNotes.filter(n => n.title.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q))
    : allNotes;
  renderNotes(filtered);
}

function renderNotes(notes) {
  const container = document.getElementById('notesList');
  if (!notes.length) {
    container.innerHTML = '<div class="text-muted">Нотаток немає. Додайте першу!</div>';
    return;
  }
  container.innerHTML = notes.map(note => `
    <div class="col-md-4 col-sm-6">
      <div class="note-card p-3" onclick="openEditModal(${note.id})">
        <div class="fw-semibold mb-1">${note.title}</div>
        <div class="note-content">${note.content || '<span class="text-muted">Без вмісту</span>'}</div>
        <div class="note-date mt-2">Оновлено: ${formatDate(note.updated_at)}</div>
      </div>
    </div>`).join('');
}

function openCreateModal() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Нова нотатка';
  document.getElementById('noteId').value = '';
  document.getElementById('noteTitle').value = '';
  document.getElementById('noteContent').value = '';
  document.getElementById('btnDeleteNote').classList.add('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('noteModal'));
  modalInst.show();
}

async function openEditModal(id) {
  const note = allNotes.find(n => n.id === id);
  if (!note) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Редагувати нотатку';
  document.getElementById('noteId').value = id;
  document.getElementById('noteTitle').value = note.title;
  document.getElementById('noteContent').value = note.content || '';
  document.getElementById('btnDeleteNote').classList.remove('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('noteModal'));
  modalInst.show();
}

async function saveNote() {
  const title = document.getElementById('noteTitle').value.trim();
  const alertEl = document.getElementById('modalAlert');
  if (!title) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = "Заголовок обов'язковий";
    return;
  }
  const body = { title, content: document.getElementById('noteContent').value };
  const res = editingId
    ? await apiFetch(`/notes/${editingId}`, { method: 'PUT', body: JSON.stringify(body) })
    : await apiFetch('/notes', { method: 'POST', body: JSON.stringify(body) });
  if (res && res.error) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = res.error;
    return;
  }
  modalInst.hide();
  loadNotes();
}

async function deleteNote() {
  if (!editingId) return;
  await apiFetch(`/notes/${editingId}`, { method: 'DELETE' });
  modalInst.hide();
  loadNotes();
}

loadNotes();
