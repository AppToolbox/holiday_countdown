declare const electronAPI: {
  platform: string;
  getCountdowns: (from?: Date) => {
    saturday: { date: Date; name: string; days: number };
    holiday: { date: Date; name: string; days: number } | null;
    statutory: { date: Date; name: string; days: number } | null;
    showStatutory: boolean;
  };
};

const THEME_KEY = 'holiday-countdown-theme';
type Theme = 'light' | 'dark';

function getStoredTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch (_) {}
  return 'light';
}

function setStoredTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) {}
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = theme === 'light' ? '深色' : '浅色';
}

function init(): void {
  const getCountdowns = electronAPI.getCountdowns;

  const elSaturday = document.getElementById('val-saturday')!;
  const elHoliday = document.getElementById('val-holiday')!;
  const elStatutory = document.getElementById('val-statutory')!;
  const colStatutory = document.getElementById('col-statutory')!;
  const elDate = document.getElementById('date-display')!;

  function formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function render(): void {
    const now = new Date();
    const data = getCountdowns(now);

    elSaturday.textContent = `${data.saturday.days} 天`;
    elSaturday.title = `下周六：${formatDate(data.saturday.date)}`;

    if (data.holiday) {
      elHoliday.innerHTML = `<span class="name">${data.holiday.name}</span> <span class="days">${data.holiday.days} 天</span>`;
      elHoliday.title = `${data.holiday.name}：${formatDate(data.holiday.date)}`;
    } else {
      elHoliday.textContent = '--';
    }

    if (data.showStatutory && data.statutory) {
      colStatutory.classList.remove('hidden');
      elStatutory.innerHTML = `<span class="name">${data.statutory.name}</span> <span class="days">${data.statutory.days} 天</span>`;
      elStatutory.title = `${data.statutory.name}：${formatDate(data.statutory.date)}`;
    } else {
      colStatutory.classList.add('hidden');
      elStatutory.textContent = '--';
    }

    elDate.textContent = `当前：${formatDate(now)}`;
  }

  const initialTheme = getStoredTheme();
  applyTheme(initialTheme);

  const btnTheme = document.getElementById('btn-theme');
  if (btnTheme) {
    btnTheme.addEventListener('click', () => {
      const next: Theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setStoredTheme(next);
      applyTheme(next);
    });
  }

  render();
  setInterval(render, 60 * 1000);
}

init();
