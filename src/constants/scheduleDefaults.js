// Значения по умолчанию для генератора графика.
// Пока админ ничего не сохранил в базе, API отдаёт эти значения.

export const DAY_TYPES = ["weekday", "friday", "saturday", "sunday", "holiday", "businessBreakfast"];

// opener — официант или менеджер, который открывается
export const SLOT_GROUPS = ["opener", "manager", "waiter", "runner"];

const weekendDay = [
    { group: "opener", start: 9, count: 1 },
    { group: "runner", start: 9, count: 1 },
    { group: "waiter", start: 10, count: 2 },
    { group: "waiter", start: 11, count: 1 },
    { group: "waiter", start: 13, count: 1 },
    { group: "runner", start: 13, count: 1 },
    { group: "runner", start: 18, count: 1 }
];

// по правилам, которые составлял Илья (см. schedule-generation-rules.md)
export const DEFAULT_NORMS = {
    weekday: {
        slots: [
            { group: "opener", start: 8, count: 1 },
            { group: "runner", start: 8, count: 1 },
            { group: "waiter", start: 10, count: 1 },
            { group: "waiter", start: 13, count: 1 },
            { group: "runner", start: 18, count: 1 }
        ],
        evening: { manager: 1, waiter: 4 }
    },
    friday: {
        slots: [
            { group: "opener", start: 8, count: 1 },
            { group: "runner", start: 8, count: 1 },
            { group: "waiter", start: 10, count: 1 },
            { group: "waiter", start: 13, count: 1 },
            { group: "runner", start: 13, count: 1 },
            { group: "runner", start: 18, count: 1 }
        ],
        evening: { manager: 1, waiter: 6 }
    },
    saturday: {
        slots: weekendDay,
        evening: { manager: 1, waiter: 6 }
    },
    sunday: {
        slots: weekendDay,
        evening: { manager: 1, waiter: 4 }
    },
    // праздник в будний: открытие как в выходной, вечер как в воскресенье
    holiday: {
        slots: weekendDay,
        evening: { manager: 1, waiter: 4 }
    },
    businessBreakfast: {
        slots: [
            { group: "manager", start: 8, count: 1 },
            { group: "waiter", start: 8, count: 1 },
            { group: "runner", start: 8, count: 1 },
            { group: "waiter", start: 10, count: 1 },
            { group: "waiter", start: 13, count: 1 },
            { group: "runner", start: 18, count: 1 }
        ],
        evening: { manager: 1, waiter: 4 }
    }
};

export const DEFAULT_RULES = {
    maxInRow: 5,                    // 6 — никогда
    daysOffAfterSeries: 2,          // после серии 4–5 дней
    noMorningAfterClosing: true,    // закрывался → завтра не утро
    openerRestPrevDay: true,        // открывается → накануне не с 13 и не с 18
    morningEndsAt: 18,              // открывающий работает до 18
    managerAfterWaiterOpener: 12,   // один менеджер в день: приходит к 12 и до закрытия
    managerAfterSeniorOpener: 12,   // не используется (оставлено для совместимости)
    fridaySaturdayClosers: [],      // Саша, Серёжа — выбрать в настройках
    fridaySaturdayCloserStart: 12
};
