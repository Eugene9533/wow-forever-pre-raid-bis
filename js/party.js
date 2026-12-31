/* ==================== ПАТИ-КОНСТРУКТОР И РОУТЫ ==================== */
const PartyUI = (function () {
    const LS_PARTY = "preRaidParty";
    const MAX_PARTY = 5;

    let party = [];

    function loadParty() {
        try {
            const p = JSON.parse(localStorage.getItem(LS_PARTY));
            if (Array.isArray(p) && p.length >= 1) {
                const seen = new Set();
                party = p
                    .filter((x) => {
                        if (!x || !GEAR_DATA[x.cls] || !GEAR_DATA[x.cls].specs[x.spec]) return false;
                        const k = x.cls + "." + x.spec;
                        if (seen.has(k)) return false;
                        seen.add(k);
                        return true;
                    })
                    .slice(0, MAX_PARTY);
            }
        } catch {}
        if (party.length === 0) party = [{ cls: "druid", spec: "bear" }];
    }
    function saveParty() {
        localStorage.setItem(LS_PARTY, JSON.stringify(party));
    }

    /* Читаемый цвет текста на фоне класса */
    function readableTextOn(hex) {
        if (!hex) return "#1f1a24";
        const h = hex.replace("#", "");
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum > 0.55 ? "#1f1a24" : "#f7f4fb";
    }

    /* Красим селект под выбранный класс (фон + читаемый текст) */
    function styleSelect(sel, cls) {
        if (!sel || !cls) return;
        sel.style.background = cls.color;
        sel.style.color = readableTextOn(cls.color);
        sel.style.fontWeight = "700";
        sel.style.borderColor = "rgba(0,0,0,0.2)";
    }

    function fillClassSelect() {
        const sel = document.getElementById("partyClassSelect");
        sel.innerHTML = "";
        Object.entries(GEAR_DATA).forEach(([k, cls]) => {
            const o = document.createElement("option");
            o.value = k;
            o.textContent = cls.name;
            o.style.background = cls.color;
            o.style.color = readableTextOn(cls.color);
            sel.appendChild(o);
        });
        styleSelect(sel, GEAR_DATA[sel.value]);
        fillSpecSelect();
    }

    function fillSpecSelect() {
        const clsKey = document.getElementById("partyClassSelect").value;
        const cls = GEAR_DATA[clsKey];
        const sel = document.getElementById("partySpecSelect");
        sel.innerHTML = "";
        Object.entries(cls.specs).forEach(([k, spec]) => {
            const o = document.createElement("option");
            o.value = k;
            o.textContent = spec.name;
            sel.appendChild(o);
        });
        /* сбрасываем возможную покраску селекта спека */
        sel.style.background = "";
        sel.style.color = "";
        sel.style.fontWeight = "";
        sel.style.borderColor = "";
    }

    function renderParty() {
        const wrap = document.getElementById("partyList");
        wrap.innerHTML = "";

        party.forEach((entry, idx) => {
            const cls = GEAR_DATA[entry.cls];
            const spec = cls.specs[entry.spec];
            const chip = document.createElement("div");
            chip.className = "party-chip";
            chip.dataset.cls = entry.cls;
            chip.style.background = cls.color;

            const label = document.createElement("span");
            label.textContent = `${cls.name}: ${spec.name}`;
            chip.appendChild(label);

            const rm = document.createElement("button");
            rm.className = "remove";
            rm.textContent = "×";
            rm.title = party.length <= 1 ? "В группе должен остаться хотя бы один спек" : "Удалить";
            if (party.length <= 1) rm.classList.add("disabled");
            rm.onclick = () => {
                if (party.length <= 1) return;
                party.splice(idx, 1);
                saveParty();
                renderParty();
                renderRoutes();
            };
            chip.appendChild(rm);

            wrap.appendChild(chip);
        });
    }

    function addToParty() {
        if (party.length >= MAX_PARTY) {
            alert("В группе уже максимум 5 человек.");
            return;
        }
        const cls = document.getElementById("partyClassSelect").value;
        const spec = document.getElementById("partySpecSelect").value;

        if (party.some((p) => p.cls === cls && p.spec === spec)) {
            alert("Этот классоспек уже в группе.");
            return;
        }
        party.push({ cls, spec });
        saveParty();
        renderParty();
        renderRoutes();
    }

    function sameItem(a, b) {
        if (!a || !b) return false;
        if (a.itemId && b.itemId) return a.itemId === b.itemId;
        return (a.name || "").trim().toLowerCase() === (b.name || "").trim().toLowerCase();
    }

    function buildRouteData() {
        const map = {};
        party.forEach(({ cls, spec }) => {
            const clsData = GEAR_DATA[cls];
            const specData = clsData.specs[spec];
            specData.slots.forEach((slot) => {
                /* Пропускаем слоты, отмеченные как полученные */
                const isDone =
                    typeof window.__isSlotDone === "function" ? window.__isSlotDone(cls, spec, slot.id) : false;
                if (isDone) return;

                const kinds = [];
                kinds.push({ kind: "bis", item: slot.bis });
                if (slot.alt && !sameItem(slot.bis, slot.alt)) {
                    kinds.push({ kind: "alt", item: slot.alt });
                }
                kinds.forEach(({ kind, item }) => {
                    if (!item || !item.dungeon) return;
                    const d = item.dungeon;
                    if (!map[d]) map[d] = [];
                    map[d].push({
                        cls,
                        spec,
                        clsName: clsData.name,
                        color: clsData.color,
                        specName: specData.name,
                        slotName: slot.slot,
                        slotId: slot.id,
                        itemName: item.name,
                        itemId: item.itemId,
                        source: item.source,
                        kind,
                    });
                });
            });
        });
        return map;
    }

    /* Признак «дроп с босса/из подземелья», а не квест/крафт/аукцион/репутация */
    function isBossDrop(entry) {
        const src = (entry.source || "").toLowerCase();
        if (!src) return false;

        const exclude = [
            "квест",
            "ярмарк",
            "аукцион",
            "boe",
            "кожевничество",
            "портняжное",
            "кузнечное",
            "наложение чар",
            "превознесение",
            "репутаци",
            "классовый квест",
            "мировой",
        ];
        for (const w of exclude) {
            if (src.includes(w)) return false;
        }
        return true;
    }

    function findOverlaps(entries) {
        const byItem = {};
        entries.filter(isBossDrop).forEach((e) => {
            const key = e.itemId ? "id:" + e.itemId : "name:" + e.itemName.toLowerCase();
            if (!byItem[key]) byItem[key] = { name: e.itemName, itemId: e.itemId, owners: new Set() };
            byItem[key].owners.add(e.clsName + ": " + e.specName);
        });
        return Object.values(byItem)
            .filter((it) => it.owners.size > 1)
            .map((it) => ({ name: it.name, itemId: it.itemId, owners: Array.from(it.owners) }));
    }

    function renderRoutes() {
        const grid = document.getElementById("routeGrid");
        grid.innerHTML = "";

        const data = buildRouteData();
        const dungeons = Object.keys(data).sort();

        if (dungeons.length === 0) {
            const note = document.createElement("div");
            note.className = "empty-note";
            note.textContent =
                "Для выбранной группы пока нет подземелий с добычей (либо всё уже отмечено как полученное).";
            grid.appendChild(note);
            return;
        }

        dungeons.forEach((dungeon) => {
            const entries = data[dungeon];
            const info = DUNGEON_IMAGES[dungeon] || { title: dungeon, zone: "" };

            const card = document.createElement("div");
            card.className = "route-card";

            const h3 = document.createElement("h3");
            h3.textContent = dungeon;
            card.appendChild(h3);

            const zone = document.createElement("div");
            zone.className = "route-zone";
            zone.textContent = info.zone || "—";
            card.appendChild(zone);

            const bySpec = {};
            entries.forEach((e) => {
                const key = e.cls + "." + e.spec;
                if (!bySpec[key]) {
                    bySpec[key] = {
                        clsName: e.clsName,
                        clsKey: e.cls,
                        specName: e.specName,
                        color: e.color,
                        items: [],
                    };
                }
                bySpec[key].items.push(e);
            });

            Object.values(bySpec).forEach((block) => {
                const wrap = document.createElement("div");
                wrap.className = "route-spec-block";

                const title = document.createElement("div");
                title.className = "route-spec-title";
                title.dataset.cls = block.clsKey;
                title.style.background = block.color;
                title.textContent = `${block.clsName}: ${block.specName}`;
                wrap.appendChild(title);

                const seen = new Map();
                block.items.forEach((it) => {
                    const k = it.itemId ? "id:" + it.itemId : "name:" + it.itemName.toLowerCase();
                    const prev = seen.get(k);
                    if (!prev || (prev.kind !== "bis" && it.kind === "bis")) {
                        seen.set(k, it);
                    }
                });

                seen.forEach((it) => {
                    const row = document.createElement("div");
                    row.className = "route-item";

                    const a = document.createElement("a");
                    a.className = "item-link";
                    a.textContent = it.itemName;
                    if (it.itemId) {
                        a.href = `https://www.wowhead.com/forever/ru/item=${it.itemId}`;
                        a.target = "_blank";
                        a.rel = "noopener";
                        a.dataset.wowhead = `item=${it.itemId}`;
                    } else {
                        a.removeAttribute("href");
                    }
                    row.appendChild(a);

                    const badge = document.createElement("span");
                    badge.className = it.kind === "bis" ? "badge-bis" : "badge-alt";
                    badge.textContent = it.kind === "bis" ? "[BiS]" : "[Альт]";
                    row.appendChild(badge);

                    const src = document.createElement("span");
                    src.className = "route-source";
                    src.textContent = " — " + (it.source || "—");
                    row.appendChild(src);

                    wrap.appendChild(row);
                });

                card.appendChild(wrap);
            });

            const overlaps = findOverlaps(entries);
            if (overlaps.length > 0) {
                const flag = document.createElement("div");
                flag.className = "overlap-flag";

                const t = document.createElement("span");
                t.className = "ov-title";
                t.textContent = "🔁 Пересечение лута:";
                flag.appendChild(t);

                overlaps.forEach((ov) => {
                    const item = document.createElement("div");
                    item.className = "ov-item";

                    const a = document.createElement("a");
                    a.className = "item-link";
                    a.textContent = ov.name;
                    if (ov.itemId) {
                        a.href = `https://www.wowhead.com/forever/ru/item=${ov.itemId}`;
                        a.target = "_blank";
                        a.rel = "noopener";
                        a.dataset.wowhead = `item=${ov.itemId}`;
                    } else {
                        a.removeAttribute("href");
                    }
                    item.appendChild(a);
                    item.appendChild(document.createTextNode(" → " + ov.owners.join(", ")));
                    flag.appendChild(item);
                });

                card.appendChild(flag);
            }

            grid.appendChild(card);
        });

        if (window.$WowheadPower && typeof window.$WowheadPower.refreshLinks === "function") {
            window.$WowheadPower.refreshLinks();
        }
    }

    function init() {
        loadParty();
        fillClassSelect();
        document.getElementById("partyClassSelect").onchange = () => {
            fillSpecSelect();
            styleSelect(
                document.getElementById("partyClassSelect"),
                GEAR_DATA[document.getElementById("partyClassSelect").value],
            );
        };
        document.getElementById("addPartyBtn").onclick = addToParty;
        renderParty();
        renderRoutes();

        /* Подписка на изменение прогресса: перерисовываем роуты */
        window.__onProgressChanged = renderRoutes;
    }

    return { init, renderRoutes };
})();
