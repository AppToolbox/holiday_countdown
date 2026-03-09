"use strict";
/**
 * 节日（第二列）：常见节日，按阳历或固定规则
 * 法定放假节日（第三列）：元旦、春节、清明、劳动节、端午、中秋、国庆
 * 法定放假日期按国务院公布（每年可能调休，这里用放假第一天作为倒计时目标日）
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNextSaturday = getNextSaturday;
exports.getNextHoliday = getNextHoliday;
exports.getNextStatutory = getNextStatutory;
exports.daysBetween = daysBetween;
exports.getCountdowns = getCountdowns;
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
const STATUTORY_BY_YEAR = {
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
    for (const y of [year, year + 1]) {
        const list = STATUTORY_BY_YEAR[y];
        if (!list)
            continue;
        for (const h of list) {
            if (['春节', '端午节', '中秋节'].includes(h.name)) {
                const d = new Date(y, h.month - 1, h.day);
                if (dateToTime(d) > fromTime)
                    candidates.push({ date: d, name: h.name });
            }
        }
    }
    candidates.sort((a, b) => dateToTime(a.date) - dateToTime(b.date));
    const next = candidates.find((c) => dateToTime(c.date) > fromTime);
    return next ?? null;
}
function getNextStatutory(from) {
    const fromTime = dateToTime(from);
    const candidates = [];
    for (const [y, list] of Object.entries(STATUTORY_BY_YEAR)) {
        const year = parseInt(y, 10);
        for (const h of list) {
            const d = new Date(year, h.month - 1, h.day);
            if (dateToTime(d) > fromTime)
                candidates.push({ date: d, name: h.name });
        }
    }
    candidates.sort((a, b) => dateToTime(a.date) - dateToTime(b.date));
    const next = candidates[0] ?? null;
    return next ?? null;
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
    return {
        saturday: { date: saturday, name: '周六', days: daysBetween(from, saturday) },
        holiday: holiday ? { ...holiday, days: daysBetween(from, holiday.date) } : null,
        statutory: statutory ? { ...statutory, days: daysBetween(from, statutory.date) } : null,
        showStatutory,
    };
}
