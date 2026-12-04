// Генератор графика зала (менеджеры, официанты, раннеры).
// Чистая функция: на вход — сотрудники, уже стоящие клетки, нормы и правила;
// на выход — новые клетки для пустых мест и отчёт о том, что не удалось закрыть.
// Правила описаны в документе проекта schedule-generation-rules.md.

import { eachDay } from "../utils/dateKey.js";

const WAITER_ROLES = ["waiter", "half-waiter"];
const RUNNER_ROLES = ["runner"];
// менеджер зала; bar manager — это бар, а не зал
const MANAGER_ROLES = ["manager"];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const SERIES_LENGTH = 4; // после серии от 4 дней — выходные подряд

// --- даты ---

function addDays(date, n) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

function weekdayIndex(date) {
    return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function dayTypeFor(date, dayInfo) {
    const wd = weekdayIndex(date);
    const isWeekday = wd >= 1 && wd <= 5;

    if (dayInfo?.businessBreakfast && isWeekday) return "businessBreakfast";
    if (dayInfo?.holiday && isWeekday) return "holiday";
    if (wd === 5) return "friday";
    if (wd === 6) return "saturday";
    if (wd === 0) return "sunday";
    return "weekday";
}

// --- тип смены по времени прихода ---
// утро — открывающий (до 9), уходит в 18; вечер — с 16; остальное — фул до закрытия
export function shiftKind(start) {
    if (start === undefined || start === null) return "full";
    if (start <= 9) return "morning";
    if (start >= 16) return "evening";
    return "full";
}

function staysTillClose(kind) {
    return kind !== "morning";
}

// --- сотрудник ---

// роли в базе бывают записаны по-разному: "bar-manager", "bar manager", "Waiter"
function normalizeRole(role) {
    return (role ?? "").toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}

const hasRole = (worker, roles) => roles.some((r) => normalizeRole(r) === normalizeRole(worker.role));

function toProfile(worker) {
    const s = worker.scheduling ?? {};
    const rhythm = s.rhythm ?? "4-2";

    return {
        id: String(worker._id),
        name: `${worker.surname} ${worker.name}`,
        role: worker.role,
        isWaiter: hasRole(worker, WAITER_ROLES),
        isRunner: hasRole(worker, RUNNER_ROLES),
        isManager: s.isManager ?? hasRole(worker, MANAGER_ROLES),
        canOpen: s.canOpen ?? true,
        canBeSenior: s.canBeSenior ?? false,
        maxInRow: s.maxInRow,
        rhythmTarget: Number(rhythm.split("-")[0]),
        prefer: s.prefer ?? "any",
        allowed: s.allowedByWeekday ?? {}
    };
}

function fitsGroup(p, group) {
    switch (group) {
        case "opener": return (p.isWaiter || p.isManager) && p.canOpen;
        case "admin": return p.isManager || (p.isWaiter && p.canBeSenior);
        case "manager": return p.isManager;
        case "waiter": return p.isWaiter;
        case "runner": return p.isRunner;
        default: return false;
    }
}

const hhmm = (h) => `${String(h).padStart(2, "0")}:00`;

export function generateSchedule({ from, to, workers, entries, dayInfo, norms, rules }) {
    const profiles = workers
        .filter((w) => w.active !== false && !w.scheduling?.manualOnly)
        .map(toProfile)
        .filter((p) => p.isWaiter || p.isRunner || p.isManager);

    const byId = new Map(profiles.map((p) => [p.id, p]));
    const closers = (rules.fridaySaturdayClosers ?? []).map(String).filter((id) => byId.has(id));

    // сетка: сотрудник → день → клетка (уже стоящие + новые)
    const grid = new Map(profiles.map((p) => [p.id, new Map()]));
    for (const e of entries) {
        const cells = grid.get(String(e.worker));
        if (cells) cells.set(e.date, { ...e, worker: String(e.worker) });
    }

    const created = [];
    const openedCount = new Map(); // сколько раз человек открывал — для очереди
    const report = [];
    const notes = [];
    const days = eachDay(from, to);

    // --- что про человека известно на дату ---
    const get = (p, date) => grid.get(p.id).get(date);
    const works = (p, date) => {
        const e = get(p, date);
        return !!e && e.kind !== "off";
    };
    const kindOn = (p, date) => {
        const e = get(p, date);
        if (!e || e.kind === "off") return null;
        return shiftKind(e.start);
    };
    const runBefore = (p, date) => {
        let n = 0;
        for (let d = addDays(date, -1); works(p, d); d = addDays(d, -1)) n++;
        return n;
    };
    const runAfter = (p, date) => {
        let n = 0;
        for (let d = addDays(date, 1); works(p, d); d = addDays(d, 1)) n++;
        return n;
    };
    const countInPeriod = (p, predicate = () => true) =>
        days.filter((d) => works(p, d) && predicate(d)).length;
    const isFriSat = (date) => [5, 6].includes(weekdayIndex(date));

    // --- жёсткие правила: можно ли поставить человека ---
    function canTake(p, date, start, { opener = false } = {}) {
        if (get(p, date)) return false; // клетка занята (смена, выходной, отметка)

        const allowed = p.allowed[WEEKDAYS[weekdayIndex(date)]];
        if (allowed && allowed.length && !allowed.includes(start)) return false;

        const before = runBefore(p, date);
        const after = runAfter(p, date);
        const maxInRow = p.maxInRow ?? rules.maxInRow;
        if (before + 1 + after > maxInRow) return false;

        // после серии от 4 дней — нужное число выходных подряд
        const daysOff = rules.daysOffAfterSeries ?? 0;
        if (daysOff > 0) {
            if (before === 0) {
                let gap = 0;
                while (gap < daysOff && !works(p, addDays(date, -1 - gap))) gap++;
                if (gap < daysOff && runBefore(p, addDays(date, -gap)) >= SERIES_LENGTH) return false;
            }
            if (after === 0 && before + 1 >= SERIES_LENGTH) {
                for (let i = 1; i <= daysOff; i++) {
                    if (works(p, addDays(date, i))) return false;
                }
            }
        }

        const kind = shiftKind(start);
        const prevKind = kindOn(p, addDays(date, -1));

        // закрывался накануне → утром не работает
        if (rules.noMorningAfterClosing) {
            if (start <= 10 && prevKind && staysTillClose(prevKind)) return false;
            const next = get(p, addDays(date, 1));
            if (staysTillClose(kind) && next && next.kind !== "off" && next.start !== undefined && next.start <= 10) {
                return false;
            }
        }

        // открывающий накануне не работал с 13 и с 18 (то есть только утро или выходной)
        if (opener && rules.openerRestPrevDay && prevKind && prevKind !== "morning") return false;

        // в серии из 5 не все смены фул
        if (kind === "full" && before + 1 + after >= 5) {
            let allFull = true;
            for (let i = 1; i <= before; i++) if (kindOn(p, addDays(date, -i)) !== "full") allFull = false;
            for (let i = 1; i <= after; i++) if (kindOn(p, addDays(date, i)) !== "full") allFull = false;
            if (allFull) return false;
        }

        return true;
    }

    // --- мягкие правила: чем меньше, тем лучше ---
    function score(p, date, start) {
        let s = countInPeriod(p) * 10;
        if (isFriSat(date)) s += countInPeriod(p, isFriSat) * 3;

        const kind = shiftKind(start);
        if (p.prefer === "morning" && kind === "evening") s += 15;
        if (p.prefer === "evening" && kind !== "evening") s += 15;

        const before = runBefore(p, date);
        if (before >= p.rhythmTarget) s += 25 * (before - p.rhythmTarget + 1);

        // держим ритм сериями (4-2, 3-2), а не "через день":
        // продолжить начатую серию — выгодно, выйти после одного выходного — невыгодно
        if (before > 0 && before < p.rhythmTarget) s -= 15;
        if (before === 0 && works(p, addDays(date, -2))) s += 12;

        return s;
    }

    function pick(date, start, filter, { opener = false, bias = () => 0 } = {}) {
        const candidates = profiles
            .filter((p) => filter(p) && canTake(p, date, start, { opener }))
            .map((p) => ({ p, s: score(p, date, start) + bias(p) }))
            .sort((a, b) => a.s - b.s || a.p.name.localeCompare(b.p.name));
        return candidates[0]?.p ?? null;
    }

    function assign(p, date, start, flags = {}) {
        const entry = {
            worker: p.id,
            date,
            kind: "shift",
            start,
            opensAlone: !!flags.opensAlone,
            senior: !!flags.senior,
            generated: true
        };
        grid.get(p.id).set(date, entry);
        created.push(entry);
        return entry;
    }

    const problem = (date, text) => report.push({ date, message: text });

    if ((rules.fridaySaturdayClosers ?? []).length === 0) {
        notes.push("Friday/Saturday closing managers are not set — any manager is used in the evening.");
    }

    for (const date of days) {
        const info = dayInfo[date];
        if (info?.closed) continue;

        const dayType = dayTypeFor(date, info);
        const norm = norms[dayType];
        if (!norm) continue;

        // все, кто в этот день на сменах в зале (отметки вроде C или SH — не в зале)
        const present = () => profiles
            .map((p) => ({ p, e: get(p, date) }))
            .filter(({ e }) => e && e.kind === "shift");

        let seniorToday = present().some(({ e }) => e.senior);
        const markSenior = (entry) => {
            if (seniorToday || !entry.generated) return false;
            entry.senior = true;
            seniorToday = true;
            return true;
        };

        // слоты нормы по одному месту; уже стоящие вручную клетки закрывают свои места
        const items = norm.slots
            .flatMap((slot) => Array.from({ length: slot.count }, () => ({ group: slot.group, start: slot.start })))
            .sort((a, b) => a.start - b.start);

        const used = new Set();
        const open = [];
        for (const item of items) {
            const match = present().find(({ p, e }) => !used.has(p.id) && e.start === item.start && fitsGroup(p, item.group === "opener" ? "opener" : item.group));
            if (match) used.add(match.p.id);
            else open.push(item);
        }

        // 1. Открывающий
        let opener = present().find(({ e }) => e.opensAlone)?.p ?? null;
        for (const item of open.filter((i) => i.group === "opener")) {
            const p = pick(date, item.start, (x) => fitsGroup(x, "opener"), {
                opener: true,
                // открывают официанты по очереди; менеджер — только если больше некому
                // (менеджер нужен один на день, с 12 до закрытия)
                bias: (x) => (x.isManager ? 1000 : 0) + (openedCount.get(x.id) ?? 0) * 8
            });
            if (p) {
                assign(p, date, item.start); // голубой — в конце дня, если открыл один
                openedCount.set(p.id, (openedCount.get(p.id) ?? 0) + 1);
                opener = p;
            } else {
                problem(date, `${hhmm(item.start)}: nobody can open`);
            }
        }
        if (!opener) {
            const first = present().filter(({ p }) => p.isWaiter || p.isManager).sort((a, b) => a.e.start - b.e.start)[0];
            opener = first?.p ?? null;
        }

        // 2–3. Админ: менеджер или старший официант, должен прийти не позже adminTo (обычно 12).
        // Генератор ставит одного как можно позже — он остаётся до закрытия.
        // Пт/Сб — в идеале менеджеры (сначала закрывающие из списка), старший — только если некому.
        if (opener?.isManager) {
            // открывает менеджер → к 10 нужен ещё один официант
            open.push({ group: "waiter", start: 10 });
        }

        // старшие, которые в этот день админят (они не считаются официантами вечером)
        const adminWaiters = new Set(
            present().filter(({ p, e }) => p.isWaiter && e.senior).map(({ p }) => p.id)
        );
        // старший может админить (вместо менеджера), только если пришёл не раньше adminTo (обычно 12),
        // чтобы не получалась смена с утра до закрытия с ответственностью админа
        const seniorAdminFrom = rules.adminTo;
        const canSeniorAdmin = (x, start) => x.isWaiter && x.canBeSenior && !seniorToday && start >= seniorAdminFrom;

        // поставить одно место из нормы
        const fillItem = (item) => {
            if (item.group === "admin") {
                // менеджер или старший (жёлтый, не больше одного в день); при равенстве — менеджер
                const p = pick(date, item.start, (x) => x.isManager || canSeniorAdmin(x, item.start), {
                    bias: (x) => (x.isManager ? 0 : 12)
                });
                if (p) {
                    const isSenior = !p.isManager;
                    assign(p, date, item.start, { senior: isSenior });
                    if (isSenior) {
                        seniorToday = true;
                        adminWaiters.add(p.id);
                    }
                } else {
                    problem(date, `${hhmm(item.start)}: no admin (manager or senior) available`);
                }
                return;
            }

            const p = pick(date, item.start, (x) => fitsGroup(x, item.group));
            if (p) assign(p, date, item.start);
            else problem(date, `${hhmm(item.start)}: no ${item.group} available`);
        };

        // утренние админы из нормы (например менеджер к 8 на бизнес-завтрак) — ставим ДО проверки,
        // чтобы генератор их видел и не добавлял лишнего админа к 12
        const earlyAdminItems = open
            .filter((i) => (i.group === "manager" || i.group === "admin") && i.start <= rules.adminTo)
            .sort((a, b) => a.start - b.start);
        earlyAdminItems.forEach(fillItem);
        const restItems = open.filter((i) => !earlyAdminItems.includes(i));

        // админ должен прийти не позже adminTo (с открытия). Если он уже стоит — утро закрыто;
        // если он утренний (уходит в 18), второго админа к 18 добавит шаг "Вечер".
        const hasDayAdmin = info?.gmAdmin || present().some(({ p, e }) =>
            (p.isManager || adminWaiters.has(p.id)) && e.start <= rules.adminTo
        );

        if (!hasDayAdmin) {
            // сами ставим одного админа как можно позже, чтобы он остался до закрытия: 12, 11, 10
            const adminTimes = [rules.adminTo, rules.adminTo - 1, rules.adminTo - 2].filter((h) => h >= 10);

            const tryPick = (filter, times, bias) => {
                for (const t of times) {
                    const p = pick(date, t, (x) => filter(x, t), { bias });
                    if (p) return { p, start: t };
                }
                return null;
            };
            const seniorFilter = (x, t) => canSeniorAdmin(x, t);
            const friSat = dayType === "friday" || dayType === "saturday";
            let chosen = null;

            if (friSat) {
                const friSatBias = (x) => countInPeriod(x, isFriSat) * 5;
                if (closers.length) {
                    chosen = tryPick((x) => closers.includes(x.id), [rules.fridaySaturdayCloserStart], friSatBias);
                }
                if (!chosen) chosen = tryPick((x) => x.isManager, adminTimes, friSatBias);
                if (chosen && closers.length && !closers.includes(chosen.p.id)) {
                    problem(date, `closing managers can't work — ${chosen.p.name} is the admin`);
                }
                if (!chosen) {
                    chosen = tryPick(seniorFilter, adminTimes);
                    if (chosen) problem(date, `no manager available — senior ${chosen.p.name} is the admin`);
                }
            } else {
                // в обычный день — менеджер или старший; у менеджеров обычно меньше смен,
                // поэтому они выбираются первыми, а старшие подхватывают, когда менеджеры на выходных
                // при равенстве — менеджер (старший получает небольшой штраф)
                chosen = tryPick((x, t) => x.isManager || seniorFilter(x, t), adminTimes, (x) => (x.isManager ? 0 : 12));
            }

            if (chosen) {
                const isSenior = !chosen.p.isManager;
                assign(chosen.p, date, chosen.start, { senior: isSenior });
                if (isSenior) {
                    seniorToday = true;
                    adminWaiters.add(chosen.p.id);
                }
            } else {
                problem(date, "no admin for the day (manager or senior)");
            }
        }

        // 4. Остальные места по норме (официанты, раннеры, вечерние админы)
        restItems
            .filter((i) => i.group !== "opener")
            .sort((a, b) => a.start - b.start)
            .forEach(fillItem);

        // 5. Вечер: должно остаться N менеджеров и M официантов
        const staying = () => present().filter(({ e }) => staysTillClose(shiftKind(e.start)));

        let needManagers = (norm.evening?.manager ?? 0) -
            staying().filter(({ p }) => p.isManager || adminWaiters.has(p.id)).length;

        while (needManagers > 0) {
            // сначала — старший из тех, кто и так остаётся
            const seniorStaying = staying().find(({ p, e }) =>
                p.isWaiter && (e.senior || (e.generated && canSeniorAdmin(p, e.start)))
            );
            if (seniorStaying && !adminWaiters.has(seniorStaying.p.id)) {
                markSenior(seniorStaying.e);
                adminWaiters.add(seniorStaying.p.id);
                needManagers--;
                continue;
            }

            const manager = pick(date, 18, (x) => x.isManager);
            if (manager) {
                assign(manager, date, 18);
            } else {
                const senior = !seniorToday ? pick(date, 18, (x) => x.isWaiter && x.canBeSenior) : null;
                if (senior) {
                    assign(senior, date, 18, { senior: true });
                    seniorToday = true;
                    adminWaiters.add(senior.id);
                } else {
                    problem(date, "evening: no manager or senior waiter available");
                }
            }
            needManagers--;
        }

        // 6. Голубой ("открывается один") — только если в самое раннее время пришёл один человек.
        // Официант и раннер к 8 вместе — это не соло. Вручную поставленные клетки не трогаем.
        const markOpensAlone = () => {
            const hall = present();
            if (!hall.length || hall.some(({ e }) => e.opensAlone && !e.generated)) return;
            const earliest = Math.min(...hall.map(({ e }) => e.start ?? 99));
            const first = hall.filter(({ e }) => e.start === earliest);
            for (const { e } of hall) if (e.generated) e.opensAlone = false;
            if (first.length === 1 && first[0].e.generated) first[0].e.opensAlone = true;
        };

        const stayingWaiters = () => staying().filter(({ p }) => p.isWaiter && !adminWaiters.has(p.id)).length;
        const needWaiters = norm.evening?.waiter ?? 0;
        while (stayingWaiters() < needWaiters) {
            const p = pick(date, 18, (x) => x.isWaiter);
            if (!p) {
                problem(date, `evening: need ${needWaiters} waiters, got ${stayingWaiters()}`);
                break;
            }
            assign(p, date, 18);
        }

        markOpensAlone();
    }

    return { created, report, notes };
}
