/**
 * 从 holiday-cn 拉取法定节假日 JSON 并注入到 holidays 模块
 * 数据源：https://github.com/NateScarlet/holiday-cn
 */

import type { HolidayCnYear } from './holidays';
import { setHolidayCnData } from './holidays';

const BASE = 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master';
let loadedYears: number[] = [];

export async function ensureHolidayCnLoaded(): Promise<void> {
  const now = new Date();
  const y = now.getFullYear();
  const needed = [y, y + 1, y + 2].filter((year) => !loadedYears.includes(year));
  if (needed.length === 0) return;

  const results = await Promise.allSettled(
    needed.map(async (year) => {
      const res = await fetch(`${BASE}/${year}.json`);
      if (!res.ok) throw new Error(`${year}.json ${res.status}`);
      return (await res.json()) as HolidayCnYear;
    })
  );

  const ok: HolidayCnYear[] = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (r.status === 'fulfilled') {
      ok.push(r.value);
      loadedYears.push(needed[i]);
    }
  }
  if (ok.length > 0) {
    setHolidayCnData(ok);
  }
}
