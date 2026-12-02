// День храним строкой "YYYY-MM-DD" — без времени и часового пояса.

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function isDateKey(value) {
    if (typeof value !== "string" || !DATE_KEY.test(value)) return false;

    // отсекаем несуществующие даты вроде 2026-02-31
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// все дни от from до to включительно
export function eachDay(from, to) {
    const days = [];
    const current = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);

    while (current <= end) {
        days.push(current.toISOString().slice(0, 10));
        current.setUTCDate(current.getUTCDate() + 1);
    }

    return days;
}
