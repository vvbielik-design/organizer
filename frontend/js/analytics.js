requireAuth();

let statusChartInst = null;
let progressChartInst = null;

async function loadAnalytics() {
  const [summary, byStatus] = await Promise.all([
    apiFetch('/analytics/summary'),
    apiFetch('/analytics/tasks-by-status')
  ]);

  if (summary) {
    document.getElementById('aTotalTasks').textContent = summary.tasks_total;
    document.getElementById('aRate').textContent = `${summary.completion_rate}%`;
    document.getElementById('aWeekEvents').textContent = summary.events_this_week;
    document.getElementById('aNotes').textContent = summary.notes_total;

    const rate = summary.completion_rate;
    document.getElementById('progressText').textContent = `${rate}%`;
    document.getElementById('progressBar').style.width = `${rate}%`;

    if (progressChartInst) progressChartInst.destroy();
    progressChartInst = new Chart(document.getElementById('progressChart'), {
      type: 'doughnut',
      data: {
        labels: ['Виконано', 'В процесі', 'Нове'],
        datasets: [{
          data: [summary.tasks_done, summary.tasks_in_progress, summary.tasks_new],
          backgroundColor: ['#2ECC71', '#E67E22', '#1A3C6E'],
          borderWidth: 2,
          borderColor: '#fff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 } } }
        }
      }
    });
  }

  if (byStatus) {
    if (statusChartInst) statusChartInst.destroy();
    statusChartInst = new Chart(document.getElementById('statusChart'), {
      type: 'bar',
      data: {
        labels: byStatus.map(d => d.status),
        datasets: [{
          label: 'Кількість завдань',
          data: byStatus.map(d => d.count),
          backgroundColor: ['#1A3C6E', '#E67E22', '#2ECC71'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } },
          x: { grid: { display: false } }
        }
      }
    });
  }
}

loadAnalytics();
