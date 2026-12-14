
// ====================================
// DRIVEPROJECT - SETTINGS SYSTEM
// ====================================

let selectedTheme =
    localStorage.getItem("drive_theme") || "dark";

if (!["light", "dark", "auto"].includes(selectedTheme)) {
    selectedTheme = "dark";
}


// ====================================
// OTOMATIK GECE VE GUNDUZ MODU
// ====================================

function getAutomaticTheme() {

    const hour = new Date().getHours();

    // 07:00 - 18:59 Gunduz
    // 19:00 - 06:59 Gece

    if (hour >= 7 && hour < 19) {

        return "light";

    }

    return "dark";

}


// ====================================
// TEMAYI UYGULA
// ====================================

function applyTheme() {

    const appearance =
        selectedTheme === "auto"
            ? getAutomaticTheme()
            : selectedTheme;

    document.documentElement.dataset.appearance =
        appearance;


    // Tarayici tema rengi

    const themeMeta =
        document.querySelector('meta[name="theme-color"]');

    if (themeMeta) {

        themeMeta.content =
            appearance === "light"
                ? "#e5e5ea"
                : "#08090b";

    }


    // Secili tema kartini isaretle

    document.querySelectorAll(".theme-option")
        .forEach(button => {

            const isSelected =
                button.dataset.theme === selectedTheme;

            button.classList.toggle(
                "selected",
                isSelected
            );

            button.setAttribute(
                "aria-pressed",
                String(isSelected)
            );

        });


    // Aktif tema bilgisi

    document.getElementById("active-theme")
        .textContent =
            appearance === "light"
                ? "Gündüz"
                : "Gece";

}


// ====================================
// TEMA SECIMI
// ====================================

document.querySelectorAll(".theme-option")
    .forEach(button => {

        button.addEventListener("click", () => {

            selectedTheme = button.dataset.theme;

            localStorage.setItem(
                "drive_theme",
                selectedTheme
            );

            applyTheme();

        });

    });


// ====================================
// OTOMATIK TEMAYI GUNCELLE
// ====================================

setInterval(() => {

    if (selectedTheme === "auto") {

        applyTheme();

    }

}, 30000);


document.addEventListener("visibilitychange", () => {

    if (!document.hidden) {

        applyTheme();

    }

});


// ====================================
// SISTEMI BASLAT
// ====================================

applyTheme();

console.log("Ayarlar ve tema sistemi baslatildi!");
