import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, ConfigProvider, theme } from 'antd';
import padStart from 'lodash/padStart';

const THEME_KEY = 'holiday-countdown-theme';
type ThemeMode = 'light' | 'dark';

declare global {
  interface Window {
    electronAPI?: {
      getCountdowns: (from?: Date) => GetCountdownsResult;
    };
  }
}

interface GetCountdownsResult {
  saturday: { date: Date; name: string; days: number };
  holiday: { date: Date; name: string; days: number } | null;
  statutory: { date: Date; name: string; days: number } | null;
  showStatutory: boolean;
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = padStart(String(d.getMonth() + 1), 2, '0');
  const day = padStart(String(d.getDate()), 2, '0');
  return `${y}-${m}-${day}`;
}

function getStoredTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch {
    // ignore
  }
  return 'light';
}

function setStoredTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore
  }
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(getStoredTheme);
  const [data, setData] = useState<GetCountdownsResult | null>(null);
  const [now, setNow] = useState(() => new Date());

  const getCountdowns = window.electronAPI?.getCountdowns;

  useEffect(() => {
    if (!getCountdowns) return;
    setData(getCountdowns(now));
  }, [now, getCountdowns]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = themeMode === 'light' ? 'dark' : 'light';
    setStoredTheme(next);
    setThemeMode(next);
  };

  const algorithm = useMemo(
    () => (themeMode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm),
    [themeMode]
  );

  if (!data) {
    return (
      <ConfigProvider theme={{ algorithm }}>
        <div className="min-w-[380px] p-4 text-center text-gray-500">加载中...</div>
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider theme={{ algorithm }}>
      <div
        className={`min-w-[380px] p-4 ${
          themeMode === 'dark' ? 'bg-neutral-900 text-gray-200' : 'bg-gray-50 text-gray-800'
        }`}
      >
        <header className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
          <span className="text-sm font-semibold">节假日倒计时</span>
          <Button type="default" size="small" onClick={toggleTheme}>
            {themeMode === 'light' ? '深色' : '浅色'}
          </Button>
        </header>
        <main className="flex gap-3">
          <Card size="small" className="flex-1 text-center !min-w-0">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">最近周六</div>
            <div
              className="text-[15px] font-semibold text-blue-500"
              title={`下周六：${formatDate(data.saturday.date)}`}
            >
              {data.saturday.days} 天
            </div>
          </Card>
          <Card size="small" className="flex-1 text-center !min-w-0">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">最近节日</div>
            <div
              className="text-[15px] font-semibold text-blue-500"
              title={data.holiday ? `${data.holiday.name}：${formatDate(data.holiday.date)}` : undefined}
            >
              {data.holiday ? (
                <>
                  <span>{data.holiday.name}</span>{' '}
                  <span className="text-gray-800 dark:text-gray-200">{data.holiday.days} 天</span>
                </>
              ) : (
                '--'
              )}
            </div>
          </Card>
          {data.showStatutory && data.statutory && (
            <Card size="small" className="flex-1 text-center !min-w-0">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">最近法定放假</div>
              <div
                className="text-[15px] font-semibold text-blue-500"
                title={`${data.statutory.name}：${formatDate(data.statutory.date)}`}
              >
                <span>{data.statutory.name}</span>{' '}
                <span className="text-gray-800 dark:text-gray-200">{data.statutory.days} 天</span>
              </div>
            </Card>
          )}
        </main>
        <footer className="mt-2.5 text-center text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          当前：{formatDate(now)}
        </footer>
      </div>
    </ConfigProvider>
  );
}
