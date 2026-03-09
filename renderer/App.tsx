import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, ConfigProvider, theme, Modal, TimePicker } from 'antd';
import padStart from 'lodash/padStart';
import dayjs from 'dayjs';

const THEME_KEY = 'holiday-countdown-theme';
const OFFWORK_KEY = 'holiday-countdown-offwork';
const DEFAULT_OFFWORK = '18:00';
type ThemeMode = 'light' | 'dark';

declare global {
  interface Window {
    electronAPI?: {
      getCountdownsAsync: () => Promise<GetCountdownsResult>;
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

function getStoredOffWork(): string {
  try {
    const v = localStorage.getItem(OFFWORK_KEY);
    if (v && /^\d{1,2}:\d{2}$/.test(v)) return v;
  } catch {
    // ignore
  }
  return DEFAULT_OFFWORK;
}

function setStoredOffWork(hhmm: string): void {
  try {
    localStorage.setItem(OFFWORK_KEY, hhmm);
  } catch {
    // ignore
  }
}

/** 计算到今日下班时间的剩余（秒），若已过则返回到明日下班的秒数 */
function secondsUntilOffWork(now: Date, offWorkHHMM: string): number {
  const [h, m] = offWorkHHMM.split(':').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
  let diff = (today.getTime() - now.getTime()) / 1000;
  if (diff <= 0) {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    diff = (tomorrow.getTime() - now.getTime()) / 1000;
  }
  return Math.floor(diff);
}

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '已下班';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${padStart(String(h), 2, '0')}:${padStart(String(m), 2, '0')}:${padStart(String(s), 2, '0')}`;
}

/** 将 "HH:mm" 转为当天该时刻的 dayjs，避免解析歧义导致显示成「此刻」 */
function offWorkTimeToDayjs(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return dayjs().hour(18).minute(0).second(0).millisecond(0);
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(getStoredTheme);
  const [data, setData] = useState<GetCountdownsResult | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [offWorkTime, setOffWorkTime] = useState<string>(getStoredOffWork);
  const [offWorkModalOpen, setOffWorkModalOpen] = useState(false);

  const getCountdownsAsync = window.electronAPI?.getCountdownsAsync;

  useEffect(() => {
    if (!getCountdownsAsync) return;
    let cancelled = false;
    const run = () =>
      getCountdownsAsync()
        .then((res) => {
          if (!cancelled) setData(res);
        })
        .catch(() => {
          if (!cancelled) setData(null);
        });
    run();
    const timer = setInterval(run, 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [getCountdownsAsync]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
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
        className={`min-w-[380px] min-h-full p-4 ${
          themeMode === 'dark' ? 'bg-neutral-900 text-gray-200' : 'bg-gray-50 text-gray-800'
        }`}
      >
        <header className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
          <span className="text-sm font-semibold flex items-center gap-2">
            <img src="./logo.png" alt="" className="w-5 h-5" />
            节假日倒计时
          </span>
          <Button type="default" size="small" onClick={toggleTheme}>
            {themeMode === 'light' ? '深色' : '浅色'}
          </Button>
        </header>
        <div title="点击设置下班时间" className="mb-3 cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setOffWorkModalOpen(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOffWorkModalOpen(true)}>
          <Card size="small">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">下班倒计时</div>
            <div className={`text-lg font-semibold tabular-nums ${themeMode === 'dark' ? '!text-white' : 'text-gray-900'}`}>
              {formatCountdown(secondsUntilOffWork(now, offWorkTime))}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">下班时间 {offWorkTime} · 点击修改</div>
          </Card>
        </div>
        <Modal
          title="设置下班时间"
          open={offWorkModalOpen}
          onCancel={() => setOffWorkModalOpen(false)}
          footer={null}
          destroyOnClose
        >
          <div className="py-2">
            <TimePicker
              value={offWorkTimeToDayjs(offWorkTime)}
              format="HH:mm"
              allowClear={false}
              changeOnScroll
              onChange={(val) => {
                if (val) {
                  const s = val.format('HH:mm');
                  setOffWorkTime(s);
                  setStoredOffWork(s);
                  setTimeout(() => setOffWorkModalOpen(false), 150);
                }
              }}
              className="w-full"
            />
          </div>
          <div className="text-xs text-gray-500 mt-2">选择后自动关闭</div>
        </Modal>
        <main className="flex gap-3">
          <Card size="small" className="flex-1 text-center !min-w-0">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">最近周六</div>
            <div
              className="text-[15px] font-semibold text-blue-500"
              title={`下周六：${formatDate(data.saturday.date)}`}
            >
              <span className={themeMode === 'dark' ? '!text-white font-medium' : 'text-gray-900 font-medium'}>{data.saturday.days} 天</span>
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
                  <span className={themeMode === 'dark' ? '!text-white font-medium' : 'text-gray-900 font-medium'}>{data.holiday.days} 天</span>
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
                <span className={themeMode === 'dark' ? '!text-white font-medium' : 'text-gray-900 font-medium'}>{data.statutory.days} 天</span>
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
