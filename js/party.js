/* ==================== ПАТИ-КОНСТРУКТОР И РОУТЫ ==================== */
const PartyUI = (function () {
    const LS_PARTY = "preRaidParty";
    const MAX_PARTY = 5;

    let party = [];

    let selectedClass = "druid";
    let selectedSpec = "bear";

    let openDropdown = null;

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

    function readableTextOn(hex) {
        if (!hex) return "#1f1a24";
        const h = hex.replace("#", "");
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return lum > 0.55 ? "#1f1a24" : "#f7f4fb";
    }

    function closeAllDropdowns() {
        document.querySelectorAll(".dropdown").forEach((d) => d.classList.remove("open"));
        openDropdown = null;
    }
    function openDropdownById(id) {
        closeAllDropdowns();
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.add("open");
        openDropdown = id;
    }
    function toggleDropdown(id) {
        if (openDropdown === id) closeAllDropdowns();
        else openDropdownById(id);
    }

    function renderClassTrigger() {
        const cls = GEAR_DATA[selectedClass];
        const trigger = document.getElementById("partyClassTrigger");
        const value = document.getElementById("partyClassValue");
        if (!cls || !trigger || !value) return;
        value.textContent = cls.name;
        trigger.style.backgroundColor = cls.color;
        trigger.style.color = readableTextOn(cls.color);
        trigger.style.borderColor = "rgba(0,0,0,0.2)";
        trigger.style.setProperty("--cls-color", cls.color);
        trigger.style.setProperty(
            "--cls-color-dark",
            (window.CLASS_DARK_COLORS && window.CLASS_DARK_COLORS[selectedClass]) || cls.color,
        );
    }

    function renderSpecTrigger() {
        const cls = GEAR_DATA[selectedClass];
        const spec = cls && cls.specs[selectedSpec];
        const value = document.getElementById("partySpecValue");
        if (!spec || !value) return;
        value.textContent = spec.name;
        /* триггер спека — стандартные цвета, инлайн ничего не ставим */
    }

    function renderClassList() {
        const list = document.getElementById("partyClassList");
        if (!list) return;
        list.innerHTML = "";
        Object.entries(GEAR_DATA).forEach(([key, cls]) => {
            const item = document.createElement("div");
            item.className = "dropdown-item" + (key === selectedClass ? " active" : "");
            item.textContent = cls.name;
            item.dataset.value = key;
            item.style.backgroundColor = cls.color;
            item.style.setProperty("--cls-color", cls.color);
            item.style.setProperty(
                "--cls-color-dark",
                (window.CLASS_DARK_COLORS && window.CLASS_DARK_COLORS[key]) || cls.color,
            );
            item.onclick = (e) => {
                e.stopPropagation();
                selectedClass = key;
                selectedSpec = Object.keys(GEAR_DATA[key].specs)[0];
                renderClassTrigger();
                renderSpecTrigger();
                renderSpecList();
                renderClassList();
                closeAllDropdowns();
            };
            list.appendChild(item);
        });
    }

    function renderSpecList() {
        const list = document.getElementById("partySpecList");
        if (!list) return;
        list.innerHTML = "";
        const cls = GEAR_DATA[selectedClass];
        if (!cls) return;
        Object.entries(cls.specs).forEach(([key, spec]) => {
            const item = document.createElement("div");
            item.className = "dropdown-item spec-item" + (key === selectedSpec ? " active" : "");
            item.textContent = spec.name;
            item.dataset.value = key;
            item.onclick = (e) => {
                e.stopPropagation();
                selectedSpec = key;
                renderSpecTrigger();
                renderSpecList();
                closeAllDropdowns();
            };
            list.appendChild(item);
        });
    }

    function initDropdowns() {
        document.getElementById("partyClassTrigger").onclick = (e) => {
            e.stopPropagation();
            toggleDropdown("partyClassDropdown");
        };
        document.getElementById("partySpecTrigger").onclick = (e) => {
            e.stopPropagation();
            toggleDropdown("partySpecDropdown");
        };
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".dropdown")) closeAllDropdowns();
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") closeAllDropdowns();
        });

        renderClassTrigger();
        renderSpecTrigger();
        renderClassList();
        renderSpecList();
    }

    function removePartyAt(idx) {
        if (party.length <= 1) return;
        party.splice(idx, 1);
        saveParty();
        renderParty();
        renderRoutes();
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
            chip.style.setProperty("--cls-color", cls.color);

            const canRemove = party.length > 1;
            chip.title = canRemove ? "Удалить" : "В группе должен остаться хотя бы один спек";
            chip.classList.toggle("removable", canRemove);

            const labels = document.createElement("span");
            labels.className = "chip-labels";

            const label = document.createElement("span");
            label.className = "chip-label";
            label.textContent = `${cls.name}: ${spec.name}`;
            labels.appendChild(label);

            const delLabel = document.createElement("span");
            delLabel.className = "chip-delete";
            delLabel.textContent = "Удалить";
            labels.appendChild(delLabel);

            chip.appendChild(labels);

            if (canRemove) {
                chip.onclick = (e) => {
                    e.stopPropagation();
                    removePartyAt(idx);
                };
            }

            wrap.appendChild(chip);
        });
    }

    function addToParty() {
        if (party.length >= MAX_PARTY) {
            alert("В группе уже максимум 5 человек.");
            return;
        }
        if (party.some((p) => p.cls === selectedClass && p.spec === selectedSpec)) {
            alert("Этот классоспек уже в группе.");
            return;
        }
        party.push({ cls: selectedClass, spec: selectedSpec });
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
        initDropdowns();
        document.getElementById("addPartyBtn").onclick = addToParty;
        renderParty();
        renderRoutes();

        window.__onProgressChanged = renderRoutes;
    }

    return { init, renderRoutes };
})();
