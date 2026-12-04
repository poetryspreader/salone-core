// График 1–15 декабря 2026 — перенесено со скриншота (сверено 04.12).
// "-" пусто, "x" выходной, "T" ёлочка, число/пара — время; y — жёлтая, c — голубая.
// третий элемент строки: true — время уже в 24ч (бармены).

export const period = { from: "2026-12-01", to: "2026-12-15" };

// отметки на весь день (шапка)
export const days = { "2026-12-07": { gmAdmin: true } };

export const rows = [
    // менеджеры
    ["Kazenova", "Galina", false, "- - - - - - - - 9y 9y - - - - -"],
    ["Kazenov", "Sergei", false, "x x x x x x x x x x x x x x x"],
    ["Kavalerov", "Sasha", false, "12 - - 10 10 12 12 - - 12 13 12 12 - 10"],
    // sommelier
    ["Kapralov", "Timur", false, "- - - - - - - - - - - - - - -"],
    // waiters
    ["Avaliani", "Inna", false, "x 10y 12y 6y 6y 6y - 10y 12y - - 11 11 10y 6y"],
    ["Iatsina", "Artem", false, "x x x x x x x x x x x x x x x"],
    ["Vakhitova", "Katerina", false, "13 6 6 - x 13 6 x - 10 10 6 6 - -"],
    ["Nikonova", "Polina", false, "10 6 - 8 x x 12 13 10 6 - - 10 13 6"],
    ["Lastowska", "Suzanna", false, "6 - 6 6 13 x - 6 6 6 6 13 - - 6"],
    ["Bartle", "Veronika", false, "8y 6 10y - - 10y 13 6 6 - 8 10y 10y 6 -"],
    ["Stavropoulou", "Despoina", false, "6 - 6 13 x x 13 13 6 x x 10 9 6 6"],
    ["Kechagias", "Kostas", false, "x 13 13 6 6 x - 9 13 6 6 x x 13 13"],
    ["Lifshic", "Ilja", false, "- 13 6 6 11 6 - - 9 13 6 - - - 13"],
    ["Gurduz", "Marina", false, "- 8 8 - 9 9 6 - - 9 x x x 8 8"],
    ["Stoianov", "Vitalii", false, "x x x 13 10 10 6 6 - - 12 10 13 6 -"],
    ["Baisultanova", "Lia", false, "- - 6 6 6 - - - - 6 6 6 - - -"],
    // runners
    ["Starikov", "Yevhen", false, "6 - x 13 6 6 - 8c 8c x - 9c 13 - -"],
    ["Moskalenko", "Alexandr", false, "x x x - 9 9 6 - - 8c 6 6 - - 6"],
    ["Lynnyk", "Artem", false, "x - - 8 13 - - 6 6 - 8 x 9 6 -"],
    ["Skutane", "Alisa", false, "x 8 8 6 - x 12 6 - - 6 x x 8 8"],
    ["Valiullina", "Milana", false, "8 6 6 - - 13 - - 6 6 - 6 6 - -"],
    // shibui
    ["Hakimi", "Manan", false, "12 12 - 6 12 x - 12 12 12 6 12 x - 12"],
    ["Joya", "Reza", false, "x x 12 12 6 12 12 x x - 12 6 12 12 -"],
    // hostess
    ["Tkacheva", "Valeriia", false, "4 x x 8 - 4 8 8 x x 8 - 9 - 8"],
    ["Saprukina", "Olesia", false, "8 - 8 - - 9 4 4 - 8 x 4 x 8 x"],
    ["Sharipova", "Valentina", false, "x 4 4 - 9 x - - 4 4 x 9 x 4 4"],
    ["Otverchenko", "Sofia", false, "x 8 x 4 4 x x x 8 x 4 - 4 x x"],
    // bartenders (24ч)
    ["Skachkov", "Artem", true, "- - 18/23 18/23 18/23 x x - - - 18/23 18/23 x x -"],
    ["Fedko", "Mikhail", true, "8 8/18 8/18 - x 13 18 - 8 x 8/18 - 9 18 18/23"],
    ["Shevchuk", "Alina", true, "- T T - - 9/18 8/18 18 - T x x - 8/18 8/18"],
    ["Loburtsev", "Igor", true, "- 18 18 18 13 T - 8/18 - 8 18 9/18 T - 18"],
    ["Yaroshenko", "Vadim", true, "- - 8/16y 8/18 9/18 - 11/19y - - 8/16y x 13 - 8/23y -"],
    // bartender junior
    ["Naumov", "Oleksandr", true, "- 10 10 10 10 - - - 17 10 10 10 - - -"],
    ["Visik", "Kirill", true, "10 - - - T 10 10 10 10/17 - T T 10 10 10"]
];
