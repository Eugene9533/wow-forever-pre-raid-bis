/* ==================== ТАБЛИЦА ЭКИПИРОВКИ ==================== */
const GearUI = (function () {
    const LS_PROGRESS = "preRaidProgress";
    const LS_ACTIVE = "preRaidActiveSpec";

    let progress = {};
    let activeClass = "druid";
    let activeSpec = "bear";

    /* Тёмные варианты цветов классов (для hover/active) */
    const CLASS_DARK_COLORS = {
        druid: "#C25E00",
        warrior: "#96714A",
        paladin: "#C25A86",
        hunter: "#7FA84B",
        rogue: "#C7BC33",
        priest: "#BDBDBD",
        shaman: "#0056A8",
        mage: "#3E9FC4",
        warlock: "#6B5B99",
    };
    window.CLASS_DARK_COLORS = CLASS_DARK_COLORS;

    function loadProgress() {
        try {
            progress = JSON.parse(localStorage.getItem(LS_PROGRESS)) || {};
        } catch {
            progress = {};
        }
    }
    function saveProgress() {
        localStorage.setItem(LS_PROGRESS, JSON.stringify(progress));
    }
    function loadActive() {
        try {
            const a = JSON.parse(localStorage.getItem(LS_ACTIVE));
            if (a && GEAR_DATA[a.cls] && GEAR_DATA[a.cls].specs[a.spec]) {
                activeClass = a.cls;
                activeSpec = a.spec;
            }
        } catch {}
    }
    function saveActive() {
        localStorage.setItem(LS_ACTIVE, JSON.stringify({ cls: activeClass, spec: activeSpec }));
    }

    function keyFor(cls, spec, slotId) {
        return `${cls}.${spec}.${slotId}`;
    }
    function isDone(cls, spec, slotId) {
        return !!progress[keyFor(cls, spec, slotId)];
    }
    function setDone(cls, spec, slotId, val) {
        const k = keyFor(cls, spec, slotId);
        if (val) progress[k] = true;
        else delete progress[k];
        saveProgress();
    }

    function sameItem(a, b) {
        if (!a || !b) return false;
        if (a.itemId && b.itemId) return a.itemId === b.itemId;
        return (a.name || "").trim().toLowerCase() === (b.name || "").trim().toLowerCase();
    }

    function renderClassBar() {
        const bar = document.getElementById("classBar");
        bar.innerHTML = "";
        Object.entries(GEAR_DATA).forEach(([clsKey, cls]) => {
            const btn = document.createElement("button");
            btn.className = "class-btn" + (clsKey === activeClass ? " active" : "");
            btn.textContent = cls.name;
            btn.dataset.cls = clsKey;
            btn.style.background = cls.color;
            btn.style.setProperty("--cls-color", cls.color);
            btn.style.setProperty("--cls-color-dark", CLASS_DARK_COLORS[clsKey] || cls.color);
            btn.dataset.baseColor = cls.color;
            btn.onclick = () => selectClass(clsKey);
            bar.appendChild(btn);
        });
    }

    function renderSpecBar() {
        const panel = document.getElementById("specPanel");
        const bar = document.getElementById("specBar");
        const cls = GEAR_DATA[activeClass];
        bar.innerHTML = "";

        Object.entries(cls.specs).forEach(([specKey, spec]) => {
            const btn = document.createElement("button");
            btn.className = "spec-btn" + (specKey === activeSpec ? " active" : "");
            btn.textContent = spec.name;
            btn.onclick = () => selectSpec(specKey);
            bar.appendChild(btn);
        });
        panel.classList.add("open");
    }

    function selectClass(clsKey) {
        activeClass = clsKey;
        const specs = GEAR_DATA[clsKey].specs;
        activeSpec = Object.keys(specs)[0];
        saveActive();
        renderClassBar();
        renderSpecBar();
        renderTable();
    }
    function selectSpec(specKey) {
        activeSpec = specKey;
        saveActive();
        renderSpecBar();
        renderTable();
    }

    function renderTable() {
        const cls = GEAR_DATA[activeClass];
        const spec = cls.specs[activeSpec];
        const body = document.getElementById("gearBody");
        const title = document.getElementById("tableTitle");

        title.textContent = `${cls.name} — ${spec.name}`;
        title.style.color = cls.color;

        body.innerHTML = "";

        spec.slots.forEach((slot) => {
            const tr = document.createElement("tr");
            const done = isDone(activeClass, activeSpec, slot.id);
            if (done) tr.classList.add("done");

            const tdCheck = document.createElement("td");
            tdCheck.className = "check-cell";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "check";
            cb.checked = done;
            cb.onchange = () => {
                setDone(activeClass, activeSpec, slot.id, cb.checked);
                tr.classList.toggle("done", cb.checked);
                if (typeof window.__onProgressChanged === "function") {
                    window.__onProgressChanged();
                }
            };
            tdCheck.appendChild(cb);
            tr.appendChild(tdCheck);

            const tdSlot = document.createElement("td");
            tdSlot.className = "slot-name";
            tdSlot.textContent = slot.slot;
            tr.appendChild(tdSlot);

            const showAlt = slot.alt && !sameItem(slot.bis, slot.alt);

            const tdItems = document.createElement("td");
            tdItems.appendChild(itemRow(slot.bis, false));
            if (showAlt) {
                tdItems.appendChild(sep());
                tdItems.appendChild(itemRow(slot.alt, true));
            }
            tr.appendChild(tdItems);

            const tdSrc = document.createElement("td");
            tdSrc.appendChild(sourceRow(slot.bis, false));
            if (showAlt) {
                tdSrc.appendChild(sep());
                tdSrc.appendChild(sourceRow(slot.alt, true));
            }
            tr.appendChild(tdSrc);

            const tdEnch = document.createElement("td");
            tdEnch.className = "enchant-cell";
            tdEnch.appendChild(enchantRow(slot));
            tr.appendChild(tdEnch);

            body.appendChild(tr);
        });

        if (window.$WowheadPower && typeof window.$WowheadPower.refreshLinks === "function") {
            window.$WowheadPower.refreshLinks();
        }
    }

    function itemRow(item, isAlt) {
        const wrap = document.createElement("div");
        wrap.className = "item-line";

        const link = document.createElement("a");
        link.className = "item-name item-link" + (isAlt ? " alt" : "");
        link.textContent = item.name;
        if (item.itemId) {
            link.href = `https://www.wowhead.com/forever/ru/item=${item.itemId}`;
            link.target = "_blank";
            link.rel = "noopener";
            link.dataset.wowhead = `item=${item.itemId}`;
        }
        wrap.appendChild(link);
        return wrap;
    }

    function sourceRow(item, isAlt) {
        const div = document.createElement("div");
        div.className = "item-source" + (isAlt ? " alt" : "");

        const srcText = item.source || "—";
        const dungeon = item.dungeon || "";
        const alreadyInText = dungeon && srcText.toLowerCase().includes(dungeon.toLowerCase());

        div.appendChild(document.createTextNode(srcText));
        if (dungeon && !alreadyInText) {
            div.appendChild(document.createTextNode(" · " + dungeon));
        }
        return div;
    }

    function enchantRow(slot) {
        const wrap = document.createElement("div");
        const txt = (slot.enchant || "—").trim();

        if (!txt || txt === "—") {
            wrap.textContent = "—";
            return wrap;
        }

        const fullUrl = typeof getEnchantUrl === "function" ? getEnchantUrl(txt) : null;
        if (fullUrl) {
            const a = document.createElement("a");
            a.className = "item-link";
            a.href = fullUrl;
            a.target = "_blank";
            a.rel = "noopener";
            a.textContent = txt;
            wrap.appendChild(a);
            return wrap;
        }

        const parts = txt
            .split(/\s+или\s+|;\s*|,\s*/g)
            .map((p) => p.trim())
            .filter(Boolean);
        parts.forEach((part, i) => {
            if (i > 0) wrap.appendChild(document.createTextNode(" / "));
            const url = typeof getEnchantUrl === "function" ? getEnchantUrl(part) : null;
            if (url) {
                const a = document.createElement("a");
                a.className = "item-link";
                a.href = url;
                a.target = "_blank";
                a.rel = "noopener";
                a.textContent = part;
                wrap.appendChild(a);
            } else {
                wrap.appendChild(document.createTextNode(part));
            }
        });
        return wrap;
    }

    function sep() {
        const s = document.createElement("div");
        s.className = "sep-space";
        return s;
    }

    function resetCurrent() {
        const spec = GEAR_DATA[activeClass].specs[activeSpec];
        spec.slots.forEach((s) => setDone(activeClass, activeSpec, s.id, false));
        renderTable();
        if (typeof window.__onProgressChanged === "function") {
            window.__onProgressChanged();
        }
    }

    function initModeSwitch() {
        const pre = document.getElementById("modePreRaid");
        const raid = document.getElementById("modeRaid");
        if (!pre || !raid) return;
        raid.disabled = true;
        pre.onclick = () => {};
    }

    function init() {
        loadProgress();
        loadActive();
        renderClassBar();
        renderSpecBar();
        renderTable();
        document.getElementById("resetBtn").onclick = resetCurrent;
        initModeSwitch();
    }

    window.__isSlotDone = function (cls, spec, slotId) {
        return isDone(cls, spec, slotId);
    };

    return { init, renderTable };
})();
