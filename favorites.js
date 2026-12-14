
// ====================================
// DRIVEPROJECT - FAVORITES SYSTEM
// ====================================

const favoritePlaces = {

    home: localStorage.getItem("favorite_home") || "",

    work: localStorage.getItem("favorite_work") || ""

};


// ====================================
// KAYITLI ADRESLERI GOSTER
// ====================================

function renderFavorites() {

    document.getElementById("home-address")
        .textContent =
            favoritePlaces.home ||
            "Adres kaydedilmedi";

    document.getElementById("work-address")
        .textContent =
            favoritePlaces.work ||
            "Adres kaydedilmedi";

}


// ====================================
// FAVORI ADRES KAYDET
// ====================================

function saveFavorite(type) {

    const label = type === "home"
        ? "Ev"
        : "İş";

    const address = prompt(

        label + " adresini gir:",

        favoritePlaces[type]

    );

    if (address === null) return;

    favoritePlaces[type] = address.trim();

    localStorage.setItem(

        "favorite_" + type,

        favoritePlaces[type]

    );

    renderFavorites();

}


// ====================================
// HARITAYA GEC VE ADRES ARA
// ====================================

function openFavoriteSearch(query) {

    if (!query) {

        alert("Önce bir adres kaydetmelisin.");

        return;

    }

    showScreen("dashboard");

    destinationInput.value = query;

    setTimeout(() => {

        map.invalidateSize();

        searchDestination();

    }, 200);

}


// ====================================
// FAVORI ADRESE GIT
// ====================================

function navigateFavorite(type) {

    openFavoriteSearch(

        favoritePlaces[type]

    );

}


// ====================================
// BUTON BAGLANTILARI
// ====================================

document.getElementById("save-home")
    .addEventListener("click", () => {

        saveFavorite("home");

    });


document.getElementById("save-work")
    .addEventListener("click", () => {

        saveFavorite("work");

    });


document.getElementById("go-home")
    .addEventListener("click", () => {

        navigateFavorite("home");

    });


document.getElementById("go-work")
    .addEventListener("click", () => {

        navigateFavorite("work");

    });


// ====================================
// HIZLI KONUM ARAMA
// ====================================

document.querySelectorAll(".quick-search")
    .forEach(button => {

        button.addEventListener("click", () => {

            openFavoriteSearch(

                button.dataset.query

            );

        });

    });


// ====================================
// SISTEMI BASLAT
// ====================================

renderFavorites();

console.log("Favoriler sistemi baslatildi!");
