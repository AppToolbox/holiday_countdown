"use strict";
/**
 * 节日（第二列）：常见节日 + holiday-cn 法定节假日
 * 法定放假节日（第三列）：来自 https://github.com/NateScarlet/holiday-cn 的 JSON
 * 数据地址：https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/{year}.json
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.setHolidayCnData = setHolidayCnData;
exports.getNextSaturday = getNextSaturday;
exports.getNextHoliday = getNextHoliday;
exports.getNextStatutory = getNextStatutory;
exports.daysBetween = daysBetween;
exports.getCountdowns = getCountdowns;
/** 从 holiday-cn 解析出的每年「法定放假第一天」：name -> Date */
let holidayCnByYear = {};
const HOLIDAY_CN_BASE = 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master';
/**
 * 解析 holiday-cn 单年数据，得到该年每个节日的放假第一天（isOffDay 且同 name 取最小 date）
 */
function parseHolidayCnYear(json) {
    const byName = new Map();
    for (const d of json.days) {
        if (!d.isOffDay)
            continue;
        const cur = byName.get(d.name);
        if (!cur || d.date < cur)
            byName.set(d.name, d.date);
    }
    return Array.from(byName.entries()).map(([name, dateStr]) => {
        const [y, m, d] = dateStr.split('-').map(Number);
        return { name, date: new Date(y, m - 1, d) };
    });
}
/**
 * 设置从 holiday-cn 拉取的数据（由主进程在 fetch 完成后调用）
 */
function setHolidayCnData(years) {
    const next = {};
    for (const y of years) {
        next[y.year] = parseHolidayCnYear(y);
    }
    holidayCnByYear = next;
}
/** 内置兜底：仅当未设置 holiday-cn 或某年缺失时使用 */
const STATUTORY_FALLBACK = {
    2025: [
        { name: '元旦', month: 1, day: 1 },
        { name: '春节', month: 1, day: 29 },
        { name: '清明节', month: 4, day: 4 },
        { name: '劳动节', month: 5, day: 1 },
        { name: '端午节', month: 5, day: 31 },
        { name: '中秋节', month: 10, day: 6 },
        { name: '国庆节', month: 10, day: 1 },
    ],
    2026: [
        { name: '元旦', month: 1, day: 1 },
        { name: '春节', month: 2, day: 15 },
        { name: '清明节', month: 4, day: 4 },
        { name: '劳动节', month: 5, day: 1 },
        { name: '端午节', month: 6, day: 19 },
        { name: '中秋节', month: 9, day: 25 },
        { name: '国庆节', month: 10, day: 1 },
    ],
    2027: [
        { name: '元旦', month: 1, day: 1 },
        { name: '春节', month: 2, day: 6 },
        { name: '清明节', month: 4, day: 5 },
        { name: '劳动节', month: 5, day: 1 },
        { name: '端午节', month: 6, day: 9 },
        { name: '中秋节', month: 9, day: 15 },
        { name: '国庆节', month: 10, day: 1 },
    ],
};
const SOLAR_HOLIDAYS = [
    { name: '元旦', month: 1, day: 1 },
    { name: '妇女节', month: 3, day: 8 },
    { name: '植树节', month: 3, day: 12 },
    { name: '劳动节', month: 5, day: 1 },
    { name: '青年节', month: 5, day: 4 },
    { name: '儿童节', month: 6, day: 1 },
    { name: '建党节', month: 7, day: 1 },
    { name: '建军节', month: 8, day: 1 },
    { name: '教师节', month: 9, day: 10 },
    { name: '国庆节', month: 10, day: 1 },
    { name: '冬至', month: 12, day: 22 },
];
function getQingmingDate(year) {
    if (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) {
        return { month: 4, day: 4 };
    }
    return { month: 4, day: 5 };
}
function dateToTime(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function addDays(d, days) {
    const r = new Date(d);
    r.setDate(r.getDate() + days);
    return r;
}
function getNextSaturday(from) {
    const d = new Date(from);
    const dow = d.getDay();
    const daysUntilSaturday = dow === 6 ? 7 : (6 - dow + 7) % 7;
    return addDays(d, daysUntilSaturday);
}
/** 从 holiday-cn 或兜底数据得到「法定放假第一天」候选，用于节日列与法定列 */
function getStatutoryCandidates(from) {
    const fromTime = dateToTime(from);
    const candidates = [];
    const years = [from.getFullYear(), from.getFullYear() + 1, from.getFullYear() + 2];
    for (const year of years) {
        const list = holidayCnByYear[year];
        if (list?.length) {
            for (const h of list) {
                if (dateToTime(h.date) > fromTime)
                    candidates.push({ date: h.date, name: h.name });
            }
        }
        else {
            const fallback = STATUTORY_FALLBACK[year];
            if (fallback) {
                for (const h of fallback) {
                    const d = new Date(year, h.month - 1, h.day);
                    if (dateToTime(d) > fromTime)
                        candidates.push({ date: d, name: h.name });
                }
            }
        }
    }
    return candidates;
}
function getNextHoliday(from) {
    const fromTime = dateToTime(from);
    const year = from.getFullYear();
    const candidates = [];
    for (const h of SOLAR_HOLIDAYS) {
        const d = new Date(year, h.month - 1, h.day);
        if (dateToTime(d) > fromTime)
            candidates.push({ date: d, name: h.name });
        candidates.push({ date: new Date(year + 1, h.month - 1, h.day), name: h.name });
    }
    const qm = getQingmingDate(year);
    const qmThis = new Date(year, qm.month - 1, qm.day);
    if (dateToTime(qmThis) > fromTime)
        candidates.push({ date: qmThis, name: '清明节' });
    candidates.push({
        date: new Date(year + 1, getQingmingDate(year + 1).month - 1, getQingmingDate(year + 1).day),
        name: '清明节',
    });
    for (const c of getStatutoryCandidates(from)) {
        candidates.push(c);
    }
    candidates.sort((a, b) => dateToTime(a.date) - dateToTime(b.date));
    const next = candidates.find((c) => dateToTime(c.date) > fromTime);
    return next ?? null;
}
function getNextStatutory(from) {
    const candidates = getStatutoryCandidates(from);
    candidates.sort((a, b) => dateToTime(a.date) - dateToTime(b.date));
    return candidates[0] ?? null;
}
function daysBetween(from, to) {
    const t0 = dateToTime(from);
    const t1 = dateToTime(to);
    return Math.round((t1 - t0) / (24 * 60 * 60 * 1000));
}
function getCountdowns(from = new Date()) {
    const saturday = getNextSaturday(from);
    const holiday = getNextHoliday(from);
    const statutory = getNextStatutory(from);
    let showStatutory = true;
    if (holiday &&
        statutory &&
        holiday.name === statutory.name &&
        daysBetween(from, holiday.date) === daysBetween(from, statutory.date)) {
        showStatutory = false;
    }
    if (holiday && statutory && dateToTime(holiday.date) === dateToTime(statutory.date)) {
        if (holiday.name === statutory.name || statutory.name.includes(holiday.name)) {
            showStatutory = false;
        }
    }
    return {
        saturday: { date: saturday, name: '周六', days: daysBetween(from, saturday) },
        holiday: holiday ? { ...holiday, days: daysBetween(from, holiday.date) } : null,
        statutory: statutory ? { ...statutory, days: daysBetween(from, statutory.date) } : null,
        showStatutory,
    };
}
