
// ====================================
// DRIVEPROJECT - NAVIGATION SYSTEM
// ====================================

let activeRoute = null;
let destinationMarker = null;
let routeLoading = false;
let routeVersion = 0;

const destinationInput =
    document.getElementById("destination-input");

const searchButton =
    document.getElementById("search-destination");

const searchResults =
    document.getElementById("search-results");

const routeInfo =
    document.getElementById("route-info");


// ====================================
// ROTA HESAPLAMA
// ====================================

async function calculateRoute(latitude, longitude) {

    if (!currentLocation) {

        alert("Önce GPS konumunun alınması gerekiyor.");
        return;

    }

    if (routeLoading) return;

    routeLoading = true;

    const requestVersion = ++routeVersion;

    searchButton.disabled = true;
    searchButton.textContent = "...";

    try {

        const start = currentLocation;

        const coordinates =
            start[1] + "," + start[0] + ";" +
            longitude + "," + latitude;

        const url =
            "https://router.project-osrm.org/route/v1/driving/" +
            coordinates +
            "?overview=full&geometries=geojson&steps=true";

        const response = await fetch(url, {
            signal: AbortSignal.timeout(20000)
        });

        if (!response.ok) {

            throw new Error(
                "Rota servisi şu anda kullanılamıyor."
            );

        }

        const data = await response.json();

        if (requestVersion !== routeVersion) return;

        if (data.code !== "Ok" || !data.routes?.length) {

            throw new Error("Uygun rota bulunamadı.");

        }

        const route = data.routes[0];


        // Eski rotayı kaldır

        if (activeRoute) {

            map.removeLayer(activeRoute);

        }

        if (destinationMarker) {

            map.removeLayer(destinationMarker);

        }


        // Yeni rota çizgisi

        activeRoute = L.geoJSON(
            route.geometry,
            {
                style: {

                    color: "#3987ff",
                    weight: 7,
                    opacity: 0.95,
                    lineCap: "round",
                    lineJoin: "round"

                }
            }
        ).addTo(map);


        // Hedef işareti

        destinationMarker = L.marker(
            [latitude, longitude]
        ).addTo(map);

        destinationMarker
            .bindPopup("Hedef")
            .openPopup();


        // Otomatik konum takibini geçici durdur

        followLocation = false;


        // Mesafe ve süre

        const distance =
            (route.distance / 1000).toFixed(1);

        const duration =
            Math.round(route.duration / 60);

        const arrival =
            new Date(
                Date.now() + route.duration * 1000
            );

        document.getElementById("route-distance")
            .textContent = distance;

        document.getElementById("route-duration")
            .textContent = duration;

        document.getElementById("arrival-time")
            .textContent = arrival.toLocaleTimeString(
                "tr-TR",
                {
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

        routeInfo.hidden = false;
        
        startGuidance(route);

        searchResults.hidden = true;


        // Rotanın tamamını ekrana sığdır

        map.invalidateSize();

        map.fitBounds(
            activeRoute.getBounds(),
            {
                padding: [30, 30]
            }
        );

        console.log(
            "Rota oluşturuldu:",
            distance + " km",
            duration + " dakika"
        );

    } catch (error) {

        if (requestVersion === routeVersion) {

            console.error("Navigasyon:", error);

            alert("Rota hesaplanamadı: " + error.message);

        }

    } finally {

        routeLoading = false;

        searchButton.disabled = false;

        searchButton.textContent = "Ara";

    }

}


// ====================================
// HARITADAN HEDEF SECME
// ====================================

map.on("click", event => {

    if (routeLoading) return;

    const latitude = event.latlng.lat;
    const longitude = event.latlng.lng;

    const popupContent =
        document.createElement("div");

    const routeButton =
        document.createElement("button");

    routeButton.textContent = "Buraya rota oluştur";

    routeButton.style.cssText = `
        background: #0a84ff;
        color: white;
        border: none;
        padding: 12px;
        border-radius: 10px;
        font-weight: 600;
        cursor: pointer;
    `;

    popupContent.appendChild(routeButton);

    routeButton.addEventListener("click", () => {

        map.closePopup();

        calculateRoute(latitude, longitude);

    });

    L.popup()
        .setLatLng(event.latlng)
        .setContent(popupContent)
        .openOn(map);

});


// ====================================
// KOORDINAT ILE HEDEF ARAMA
// ====================================


// ====================================
// GERCEK ADRES ARAMA SISTEMI
// ====================================

const GEOCODING_URL = "https://photon.komoot.io/api/";

let searchLoading = false;
let lastSearchTime = 0;

const searchCache = new Map();


async function searchDestination() {

    const query = destinationInput.value.trim();

    if (!query || searchLoading || routeLoading) return;

    // Koordinat ile arama destegi

    const parts = query.split(",");

    if (
        parts.length === 2 &&
        parts.every(part => part.trim() !== "")
    ) {

        const latitude = Number(parts[0]);
        const longitude = Number(parts[1]);

        if (
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            Math.abs(latitude) <= 90 &&
            Math.abs(longitude) <= 180
        ) {

            searchResults.hidden = true;

            calculateRoute(latitude, longitude);

            return;
        }
    }


    if (query.length < 3) {

        alert("En az 3 karakter yazmalisin.");
        return;
    }


    // Tekrarlanan aramalarda onbellek kullan

    const cacheKey = query.toLocaleLowerCase("tr-TR");

    if (searchCache.has(cacheKey)) {

        showSearchResults(searchCache.get(cacheKey));
        return;
    }


    // Gereksiz API isteklerini engelle

    if (Date.now() - lastSearchTime < 1500) return;

    lastSearchTime = Date.now();
    searchLoading = true;

    searchButton.disabled = true;
    searchButton.textContent = "...";

    searchResults.hidden = false;
    searchResults.textContent = "Konum aranıyor...";


    try {

        const params = new URLSearchParams({
            q: query,
            limit: "6"
        });


        // Yakindaki sonuclara oncelik ver

        if (currentLocation) {

            params.set("lat", currentLocation[0]);
            params.set("lon", currentLocation[1]);

        }


        const response = await fetch(
            GEOCODING_URL + "?" + params.toString(),
            {
                signal: AbortSignal.timeout(15000)
            }
        );


        if (!response.ok) {

            throw new Error(
                "Arama servisi şu anda kullanılamıyor."
            );

        }


        const data = await response.json();

        const results = data.features || [];

        searchCache.set(cacheKey, results);

        showSearchResults(results);


    } catch (error) {

        searchResults.textContent =
            "Arama başarısız. Tekrar deneyin.";

        console.error("Adres arama:", error);

    } finally {

        searchLoading = false;

        searchButton.disabled = false;
        searchButton.textContent = "Ara";

    }

}


// ====================================
// ARAMA SONUCLARINI GOSTER
// ====================================

function showSearchResults(results) {

    searchResults.replaceChildren();
    searchResults.hidden = false;


    if (!results.length) {

        searchResults.textContent =
            "Sonuç bulunamadı.";

        return;
    }


    results.forEach(result => {

        const properties = result.properties;

        const coordinates =
            result.geometry.coordinates;

        const longitude = coordinates[0];
        const latitude = coordinates[1];


        const name =
            properties.name ||
            properties.street ||
            properties.city ||
            "Bilinmeyen konum";


        const address = [

            properties.street,
            properties.housenumber,
            properties.district,
            properties.city,
            properties.state,
            properties.country

        ].filter(Boolean);


        const uniqueAddress = [...new Set(address)]
            .filter(part => part !== name)
            .join(", ");


        // Sonuc butonu

        const button =
            document.createElement("button");

        button.className = "search-result";


        const pin =
            document.createElement("span");

        pin.className = "result-pin";
        pin.textContent = "◎";


        const details =
            document.createElement("div");

        details.className = "result-details";


        const title =
            document.createElement("strong");

        title.textContent = name;


        const description =
            document.createElement("small");

        description.textContent = uniqueAddress;


        details.appendChild(title);
        details.appendChild(description);


        const arrow =
            document.createElement("span");

        arrow.className = "result-arrow";
        arrow.textContent = "›";


        button.appendChild(pin);
        button.appendChild(details);
        button.appendChild(arrow);


        button.addEventListener("click", () => {

            destinationInput.value = name;

            searchResults.hidden = true;

            calculateRoute(latitude, longitude);

        });


        searchResults.appendChild(button);

    });


    const attribution =
        document.createElement("small");

    attribution.className = "search-attribution";

    attribution.textContent =
        "Photon · © OpenStreetMap contributors";

    searchResults.appendChild(attribution);

}


searchButton.addEventListener(
    "click",
    searchDestination
);

destinationInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        searchDestination();

    }

});


// ====================================
// ROTAYI IPTAL ET
// ====================================

document.getElementById("cancel-route")
    .addEventListener("click", () => {

        routeVersion++;

        if (activeRoute) {

            map.removeLayer(activeRoute);
            activeRoute = null;

        }

        if (destinationMarker) {

            map.removeLayer(destinationMarker);
            destinationMarker = null;

        }

        routeInfo.hidden = true;
        stopGuidance();

        destinationInput.value = "";

        followLocation = true;

        map.invalidateSize();

        if (currentLocation) {

            map.setView(currentLocation, 16);

        }

    });


console.log("Navigasyon sistemi başlatıldı!");
