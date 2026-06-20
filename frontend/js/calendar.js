requireAuth();

let currentDate = new Date();
let viewMode = 'month';
let allEvents = [];
let editingId = null;
let modalInst = null;

const DAY_NAMES = ['Нд','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTH_NAMES = ['Січень','Лютий','Березень','Квітень','Травень','Червень',
                     'Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];

async function loadEvents() {
  allEvents = await apiFetch('/events') || [];
  renderView();
}

function setView(mode) {
  viewMode = mode;
  ['month','week','day'].forEach(m => {
    document.getElementById(`btn${m.charAt(0).toUpperCase()+m.slice(1)}`).classList.toggle('active', m === mode);
  });
  renderView();
}

function prevPeriod() {
  if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth()-1);
  else if (viewMode === 'week') currentDate.setDate(currentDate.getDate()-7);
  else currentDate.setDate(currentDate.getDate()-1);
  renderView();
}

function nextPeriod() {
  if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth()+1);
  else if (viewMode === 'week') currentDate.setDate(currentDate.getDate()+7);
  else currentDate.setDate(currentDate.getDate()+1);
  renderView();
}

function goToday() { currentDate = new Date(); renderView(); }

function renderView() {
  if (viewMode === 'month') renderMonth();
  else if (viewMode === 'week') renderWeek();
  else renderDay();
}

function sameDay(a, b) {
  return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}

function eventsForDay(date) {
  return allEvents.filter(e => sameDay(new Date(e.start_datetime), date));
}

function renderMonth() {
  document.getElementById('periodTitle').textContent = `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const last = new Date(currentDate.getFullYear(), currentDate.getMonth()+1, 0);
  const startOffset = first.getDay();
  const today = new Date();

  let html = '<table class="table table-bordered mb-0" style="table-layout:fixed"><thead><tr>';
  DAY_NAMES.forEach(d => { html += `<th class="text-center p-1 small text-muted">${d}</th>`; });
  html += '</tr></thead><tbody><tr>';

  for (let i = 0; i < startOffset; i++) {
    const prevDate = new Date(first); prevDate.setDate(prevDate.getDate() - startOffset + i);
    html += `<td class="cal-day other-month"><div class="text-muted small">${prevDate.getDate()}</div></td>`;
  }

  for (let d = 1; d <= last.getDate(); d++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
    const dayEvents = eventsForDay(date);
    const isToday = sameDay(date, today);
    const dayOfWeek = date.getDay();
    if ((startOffset + d - 1) % 7 === 0 && d > 1) html += '</tr><tr>';
    html += `<td class="cal-day${isToday ? ' today' : ''}" onclick="openCreateModal('${date.toISOString().slice(0,10)}')">
      <div class="small fw-semibold">${d}</div>`;
    dayEvents.slice(0,2).forEach(e => {
      html += `<div class="cal-event" style="background:${e.color || '#1A3C6E'}" onclick="event.stopPropagation();openEditModal(${e.id})">${e.title}</div>`;
    });
    if (dayEvents.length > 2) html += `<div class="text-muted" style="font-size:.65rem">+${dayEvents.length-2}</div>`;
    html += '</td>';
  }

  const lastDay = last.getDay();
  if (lastDay < 6) {
    for (let i = lastDay+1; i <= 6; i++) {
      const nextDate = new Date(last); nextDate.setDate(nextDate.getDate() + i - lastDay);
      html += `<td class="cal-day other-month"><div class="text-muted small">${nextDate.getDate()}</div></td>`;
    }
  }

  html += '</tr></tbody></table>';
  document.getElementById('calendarView').innerHTML = html;
}

function renderWeek() {
  const start = new Date(currentDate);
  start.setDate(start.getDate() - start.getDay());
  const end = new Date(start); end.setDate(end.getDate()+6);
  document.getElementById('periodTitle').textContent =
    `${start.getDate()} — ${end.getDate()} ${MONTH_NAMES[end.getMonth()]} ${end.getFullYear()}`;
  const today = new Date();
  let html = '<div class="d-flex" style="gap:4px">';
  for (let i = 0; i < 7; i++) {
    const day = new Date(start); day.setDate(day.getDate()+i);
    const dayEvents = eventsForDay(day);
    const isToday = sameDay(day, today);
    html += `<div class="flex-grow-1 border rounded p-2" style="${isToday ? 'background:#e8f0fe' : ''}">
      <div class="text-center fw-semibold small mb-2" style="color:${isToday ? '#1A3C6E' : '#555'}">${DAY_NAMES[i]}<br>${day.getDate()}</div>`;
    dayEvents.forEach(e => {
      html += `<div class="cal-event mb-1" style="background:${e.color || '#1A3C6E'};cursor:pointer" onclick="openEditModal(${e.id})">${e.title}</div>`;
    });
    html += `<div class="text-center mt-2"><button class="btn btn-outline-secondary btn-sm py-0" style="font-size:.7rem" onclick="openCreateModal('${day.toISOString().slice(0,10)}')">+ подія</button></div>`;
    html += '</div>';
  }
  html += '</div>';
  document.getElementById('calendarView').innerHTML = html;
}

function renderDay() {
  document.getElementById('periodTitle').textContent =
    `${currentDate.getDate()} ${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  const dayEvents = eventsForDay(currentDate);
  let html = '<div class="p-2">';
  for (let h = 8; h < 22; h++) {
    const slotEvents = dayEvents.filter(e => new Date(e.start_datetime).getHours() === h);
    html += `<div class="d-flex time-slot">
      <div class="time-label">${String(h).padStart(2,'0')}:00</div>
      <div class="flex-grow-1 ps-2">`;
    slotEvents.forEach(e => {
      html += `<span class="day-event" style="background:${e.color || '#1A3C6E'};cursor:pointer" onclick="openEditModal(${e.id})">${e.title}</span>`;
    });
    html += '</div></div>';
  }
  html += '</div>';
  document.getElementById('calendarView').innerHTML = html;
}

function openCreateModal(dateStr) {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Нова подія';
  document.getElementById('eventId').value = '';
  document.getElementById('eventTitle').value = '';
  document.getElementById('eventDesc').value = '';
  document.getElementById('eventColor').value = '#1A3C6E';
  document.getElementById('eventRemind').value = 30;
  document.getElementById('eventRecurrence').value = 'none';
  document.getElementById('recurrenceGroup').style.display = '';
  document.getElementById('btnDeleteEvent').classList.add('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (dateStr) {
    document.getElementById('eventStart').value = `${dateStr}T09:00`;
    document.getElementById('eventEnd').value = `${dateStr}T10:00`;
  } else {
    document.getElementById('eventStart').value = '';
    document.getElementById('eventEnd').value = '';
  }
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('eventModal'));
  modalInst.show();
}

async function openEditModal(id) {
  const e = allEvents.find(ev => ev.id === id);
  if (!e) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Редагувати подію';
  document.getElementById('eventId').value = id;
  document.getElementById('eventTitle').value = e.title;
  document.getElementById('eventDesc').value = e.description || '';
  document.getElementById('eventStart').value = toLocalDatetimeInput(e.start_datetime);
  document.getElementById('eventEnd').value = toLocalDatetimeInput(e.end_datetime);
  document.getElementById('eventColor').value = e.color || '#1A3C6E';
  document.getElementById('eventRemind').value = e.remind_before_minutes || 30;
  document.getElementById('eventRecurrence').value = e.recurrence || 'none';
  document.getElementById('recurrenceGroup').style.display = 'none';
  document.getElementById('btnDeleteEvent').classList.remove('d-none');
  document.getElementById('modalAlert').className = 'alert d-none';
  if (!modalInst) modalInst = new bootstrap.Modal(document.getElementById('eventModal'));
  modalInst.show();
}

async function saveEvent() {
  const title = document.getElementById('eventTitle').value.trim();
  const start_datetime = document.getElementById('eventStart').value;
  const end_datetime = document.getElementById('eventEnd').value;
  const description = document.getElementById('eventDesc').value;
  const color = document.getElementById('eventColor').value;
  const remind_before_minutes = parseInt(document.getElementById('eventRemind').value) || 30;
  const recurrence = document.getElementById('eventRecurrence').value;

  const alertEl = document.getElementById('modalAlert');
  if (!title || !start_datetime || !end_datetime) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = 'Заповніть всі обов\'язкові поля';
    return;
  }
  const body = { title, description, start_datetime, end_datetime, color, remind_before_minutes };
  if (!editingId) body.recurrence = recurrence;

  const res = editingId
    ? await apiFetch(`/events/${editingId}`, { method: 'PUT', body: JSON.stringify(body) })
    : await apiFetch('/events', { method: 'POST', body: JSON.stringify(body) });

  if (res && res.error) {
    alertEl.className = 'alert alert-danger';
    alertEl.textContent = res.error;
    return;
  }
  modalInst.hide();
  loadEvents();
}

async function deleteEvent() {
  if (!editingId) return;
  await apiFetch(`/events/${editingId}`, { method: 'DELETE' });
  modalInst.hide();
  loadEvents();
}

loadEvents();
