/* ==================== СБОРКА ДАННЫХ ==================== */

/* Фабрика заглушки спека — объявлена ДО классов */
function stubSpec(label) {
    const slots = [
        "Голова",
        "Шея",
        "Плечи",
        "Спина",
        "Грудь",
        "Запястья",
        "Кисти рук",
        "Пояс",
        "Ноги",
        "Ступни",
        "Кольцо 1",
        "Кольцо 2",
        "Аксессуар 1",
        "Аксессуар 2",
        "Оружие",
        "Реликвия",
    ].map((slotName, i) => ({
        id: "slot" + i,
        slot: slotName,
        bis: { name: "BiS — " + slotName, itemId: 0, source: "Заглушка. Заполните js/data/classes/", dungeon: "" },
        alt: { name: "Альт — " + slotName, itemId: 0, source: "Заглушка. Заполните js/data/classes/", dungeon: "" },
        enchant: "—",
    }));
    return { name: label, slots };
}
window.stubSpec = stubSpec;

/* Живой реестр классов: файлы классов добавляют сюда свои объекты.
   GEAR_DATA — ссылка на тот же объект, поэтому всё, что добавится позже,
   сразу видно и в gear.js, и в party.js. */
window.GEAR_CLASSES = window.GEAR_CLASSES || {};
window.GEAR_DATA = window.GEAR_CLASSES;
