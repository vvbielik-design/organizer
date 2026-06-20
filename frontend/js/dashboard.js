requireAuth();

const days = ['Неділя','Понеділок','Вівторок','Середа','Четвер','П\'ятниця','Субота'];
const months = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];

function setGreeting() {
  const h = new Date().getHours();
  const user = getUser();
  const name = user ? `, ${user.name.split(' ')[0]}` : '';
  let greet = h < 12 ? 'Доброго ранку' : h < 18 ? 'Добрий день' : 'Добрий вечір';
  document.getElementById('greeting').textContent = `${greet}${name}!`;
  const now = new Date();
  document.getElementById('dateStr').textContent =
    `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

async function loadDashboard() {
  setGreeting();

  const [summary, events, tasks] = await Promise.all([
    apiFetch('/analytics/summary'),
    apiFetch('/events'),
    apiFetch('/tasks')
  ]);

  if (summary) {
    document.getElementById('mTotal').textContent = summary.tasks_total;
    document.getElementById('mDone').textContent = summary.tasks_done;
    document.getElementById('mToday').textContent = summary.events_today;
    document.getElementById('mNotes').textContent = summary.notes_total;
    const rate = summary.completion_rate;
    document.getElementById('rateText').textContent = `${rate}%`;
    document.getElementById('progressBar').style.width = `${rate}%`;
  }

  if (events) {
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate()+1);
    const todayEvents = events.filter(e => {
      const d = new Date(e.start_datetime);
      return d >= today && d < tomorrow;
    });
    const container = document.getElementById('todayEvents');
    if (!todayEvents.length) {
      container.innerHTML = '<p class="text-muted small">Сьогодні подій немає</p>';
    } else {
      container.innerHTML = todayEvents.map(e => `
        <div class="d-flex align-items-start mb-2">
          <span style="width:10px;height:10px;background:${e.color || '#1A3C6E'};border-radius:50%;margin-top:4px;flex-shrink:0"></span>
          <div class="ms-2">
            <div class="fw-semibold small">${e.title}</div>
            <div class="text-muted" style="font-size:.75rem">${formatDateTime(e.start_datetime)}</div>
          </div>
        </div>`).join('');
    }
  }

  if (tasks) {
    const active = tasks.filter(t => t.status !== 'Готове').slice(0, 5);
    const container = document.getElementById('activeTasks');
    if (!active.length) {
      container.innerHTML = '<p class="text-muted small">Всі завдання виконані!</p>';
    } else {
      container.innerHTML = active.map(t => {
        const cls = t.status === 'Нове' ? 'primary' : 'warning';
        const priorityIcon = t.priority === 'Високий' ? '🔴' : t.priority === 'Середній' ? '🟡' : '🟢';
        return `
          <div class="d-flex align-items-center mb-2 gap-2">
            <span>${priorityIcon}</span>
            <div class="flex-grow-1">
              <div class="small fw-semibold">${t.title}</div>
              ${t.deadline ? `<div class="text-muted" style="font-size:.72rem">до ${formatDate(t.deadline)}</div>` : ''}
            </div>
            <span class="badge bg-${cls} text-${cls === 'warning' ? 'dark' : 'white'}" style="font-size:.65rem">${t.status}</span>
          </div>`;
      }).join('');
    }
  }
}

loadDashboard();
