
// ====================================
// DRIVEPROJECT - SVG ICON SYSTEM
// ====================================

const driveIcons = {

    maps: `
        <svg viewBox="0 0 24 24" fill="none">
            <path d="M21 3L14 21L10 14L3 10L21 3Z"
                  fill="currentColor"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linejoin="round"/>
        </svg>
    `,

    spotify: `
        <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="11"
                    fill="#111111"/>
            <path d="M5 9 Q12 6 19 10
                     M6.5 13 Q12 10.5 17.5 13.5
                     M8 16.5 Q12 15 16 17"
                  fill="none"
                  stroke="#1ed760"
                  stroke-width="1.8"
                  stroke-linecap="round"/>
        </svg>
    `,

    phone: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round"
             stroke-linejoin="round">

            <path d="M22 16.9v3a2 2 0 0 1-2.2 2
                     19.8 19.8 0 0 1-8.6-3.1
                     19.5 19.5 0 0 1-6-6
                     19.8 19.8 0 0 1-3.1-8.7
                     A2 2 0 0 1 4.1 2h3
                     a2 2 0 0 1 2 1.7
                     c.1 1 .4 2 .7 2.9
                     a2 2 0 0 1-.5 2.1L8 10
                     a16 16 0 0 0 6 6l1.3-1.3
                     a2 2 0 0 1 2.1-.5
                     c.9.3 1.9.6 2.9.7
                     a2 2 0 0 1 1.7 2z"/>
        </svg>
    `,

    settings: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round">

            <circle cx="12" cy="12" r="4"/>
            <circle cx="12" cy="12" r="9"/>

            <path d="M12 1v4 M12 19v4
                     M1 12h4 M19 12h4
                     M4 4l3 3 M17 17l3 3
                     M20 4l-3 3 M7 17l-3 3"/>
        </svg>
    `,

    menu: `
        <svg viewBox="0 0 24 24"
             fill="currentColor">

            <rect x="2" y="2" width="8" height="8" rx="2"/>
            <rect x="14" y="2" width="8" height="8" rx="2"/>
            <rect x="2" y="14" width="8" height="8" rx="2"/>
            <rect x="14" y="14" width="8" height="8" rx="2"/>
        </svg>
    `

};


// Sol menü ikonları

document.querySelector(".app-button.maps")
    .innerHTML = driveIcons.maps;

document.querySelector(".app-button.spotify")
    .innerHTML = driveIcons.spotify;

document.querySelector(".app-button.phone")
    .innerHTML = driveIcons.phone;

document.querySelector(".menu-button")
    .innerHTML = driveIcons.menu;


// Uygulama menüsü ikonları

const screenIcons = {

    dashboard: "maps",
    music: "spotify",
    phone: "phone",
    settings: "settings"

};

document.querySelectorAll(".app-grid button")
    .forEach(button => {

        const iconName = screenIcons[button.dataset.screen];

        const iconContainer = button.querySelector("span");

        if (iconName && iconContainer) {

            iconContainer.innerHTML = driveIcons[iconName];

        }

    });


// Erişilebilir buton isimleri

document.querySelector(".app-button.maps")
    .setAttribute("aria-label", "Haritalar");

document.querySelector(".app-button.spotify")
    .setAttribute("aria-label", "Spotify");

document.querySelector(".app-button.phone")
    .setAttribute("aria-label", "Telefon");

document.querySelector(".menu-button")
    .setAttribute("aria-label", "Ana menü");


console.log("Profesyonel ikon sistemi baslatildi!");
