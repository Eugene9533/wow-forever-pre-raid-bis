/* ==================== ТОЧКА ВХОДА ==================== */
(function () {
    const LS_THEME = "preRaidTheme";
    const LS_FONT_SCALE = "preRaidFontScaleIndex";

    const SCALES = [
        { label: "A мал.", value: 1.0 },
        { label: "A ср.", value: 1.15 },
        { label: "A круп.", value: 1.3 },
    ];

    function applyTheme(theme) {
        document.body.dataset.theme = theme;
        const btn = document.getElementById("themeToggle");
        if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
        localStorage.setItem(LS_THEME, theme);
    }

    function initTheme() {
        /* При первом запуске ключа нет — ставим тёмную.
       Если пользователь ранее выбрал светлую — восстановим её. */
        const saved = localStorage.getItem(LS_THEME);
        const initial = saved === "light" || saved === "dark" ? saved : "dark";
        applyTheme(initial);

        const btn = document.getElementById("themeToggle");
        if (btn) {
            btn.onclick = () => {
                const cur = document.body.dataset.theme;
                applyTheme(cur === "dark" ? "light" : "dark");
            };
        }
    }

    function applyFontScaleIndex(index) {
        const i = Math.max(0, Math.min(SCALES.length - 1, parseInt(index, 10) || 0));
        const scale = SCALES[i].value;
        document.documentElement.style.setProperty("--font-scale", String(scale));
        localStorage.setItem(LS_FONT_SCALE, String(i));

        const radio = document.getElementById("fs" + i);
        if (radio) radio.checked = true;
    }

    function initFontScale() {
        const saved = localStorage.getItem(LS_FONT_SCALE);
        const initialIndex = saved !== null ? parseInt(saved, 10) : 0;
        applyFontScaleIndex(initialIndex);

        for (let i = 0; i < SCALES.length; i++) {
            const radio = document.getElementById("fs" + i);
            if (radio) {
                radio.onchange = () => {
                    if (radio.checked) applyFontScaleIndex(i);
                };
            }
        }
    }

    /* Подгоняем --topbar-h под реальную высоту верхней панели */
    function initTopbarHeight() {
        const topBar = document.getElementById("topBar");
        if (!topBar) return;

        function update() {
            const h = Math.ceil(topBar.getBoundingClientRect().height);
            if (h > 0) {
                document.documentElement.style.setProperty("--topbar-h", h + "px");
            }
        }

        update();

        /* После загрузки картинки логотипа — пересчитать */
        const logoImg = topBar.querySelector(".logo-img");
        if (logoImg) {
            if (logoImg.complete) update();
            else logoImg.addEventListener("load", update);
        }

        /* Когда шапка меняет размер (шрифт, картинка, перенос строк) */
        if (typeof ResizeObserver !== "undefined") {
            new ResizeObserver(update).observe(topBar);
        }

        window.addEventListener("resize", update);
    }

    /* Когда панель роутов доходит до нижней кромки верхней шапки:
     - body.route-joined (для фона/линии/тени шапки)
     - контейнеру с карточками напрямую ставим padding-top: 50px */
    function initRouteJoin() {
        const topBar = document.getElementById("topBar");
        const partySticky = document.getElementById("partySticky");
        if (!topBar || !partySticky) return;

        let routeContainer = partySticky.nextElementSibling;
        if (!routeContainer || !routeContainer.classList.contains("container")) {
            routeContainer =
                document.querySelector("#route-section .party-sticky + .container") ||
                partySticky.parentElement.querySelector(".container");
        }
        const isContainer = !!(routeContainer && routeContainer.classList.contains("container"));

        let ticking = false;
        function update() {
            const topRect = topBar.getBoundingClientRect();
            const routeRect = partySticky.getBoundingClientRect();
            const joined = routeRect.top <= topRect.bottom + 1;

            document.body.classList.toggle("route-joined", joined);

            if (isContainer) {
                routeContainer.style.paddingTop = joined ? "50px" : "0px";
            }
            ticking = false;
        }

        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        update();
    }

    function boot() {
        initTheme();
        initFontScale();
        initTopbarHeight();
        initRouteJoin();
        GearUI.init();
        PartyUI.init();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
