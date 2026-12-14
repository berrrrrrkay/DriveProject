
function updateClock() {

    const now = new Date();

    const time = now.toLocaleTimeString("tr-TR", {
        hour: "2-digit",
        minute: "2-digit"
    });

    document.getElementById("clock").textContent = time;
}

updateClock();

setInterval(updateClock, 1000);


// Ekran geçişleri

function showScreen(screenId) {

    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const selectedScreen = document.getElementById(screenId);

    if (selectedScreen) {
        selectedScreen.classList.add("active");
    }
}


document.querySelectorAll("[data-screen]").forEach(button => {

    button.addEventListener("click", () => {

        showScreen(button.dataset.screen);

    });

});


console.log("DriveProject başarıyla başlatıldı!");

// ====================================
// CANLI HARİTA VE GPS SİSTEMİ
// ====================================

const map = L.map("map", {
    zoomControl: true
}).setView([39.9334, 32.8597], 13);


// OpenStreetMap harita katmanı

L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 19,
        attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }
).addTo(map);


// GPS değişkenleri

let userMarker = null;
let accuracyCircle = null;
let currentLocation = null;
let watchId = null;
let followLocation = true;

const gpsStatus = document.getElementById("gps-status");
const speedDisplay = document.getElementById("speed");


// Konum ikonumuz

const gpsIcon = L.divIcon({
    className: "gps-marker",
    iconSize: [22, 22],
    iconAnchor: [11, 11]
});


// Konum güncelleme

function updateLocation(position) {
    if (typeof updateGuidance === "function") {

    updateGuidance(position);

}

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy = position.coords.accuracy;

    currentLocation = [latitude, longitude];

    if (!userMarker) {

        userMarker = L.marker(currentLocation, {
            icon: gpsIcon
        }).addTo(map);

        map.setView(currentLocation, 16);

        accuracyCircle = L.circle(currentLocation, {
            radius: accuracy,
            color: "#3478f6",
            fillColor: "#3478f6",
            fillOpacity: 0.12,
            weight: 1
        }).addTo(map);

    } else {

        userMarker.setLatLng(currentLocation);

        accuracyCircle.setLatLng(currentLocation);
        accuracyCircle.setRadius(accuracy);

        if (followLocation) {
            map.panTo(currentLocation);
        }

    }

    gpsStatus.textContent =
        "GPS aktif · ±" + Math.round(accuracy) + " m";

    gpsStatus.style.color = "#1ed760";


    // Hızı km/sa cinsine dönüştür

    if (position.coords.speed !== null) {

        const speed = position.coords.speed * 3.6;

        speedDisplay.textContent = Math.round(speed);

    } else {

        speedDisplay.textContent = "--";

    }

}


// GPS hataları

function locationError(error) {

    gpsStatus.textContent = "GPS kullanılamıyor";
    gpsStatus.style.color = "#ff6464";

    speedDisplay.textContent = "--";

    console.log("GPS hatası:", error.message);

}


// GPS takibini başlat

function startGPS() {

    if (!navigator.geolocation) {

        gpsStatus.textContent = "GPS desteklenmiyor";
        return;

    }

    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
    }

    gpsStatus.textContent = "Konum aranıyor...";
    gpsStatus.style.color = "#a1a1aa";

    watchId = navigator.geolocation.watchPosition(
        updateLocation,
        locationError,
        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 2000
        }
    );

}


// Harita elle hareket ettirilirse takibi duraklat

map.on("dragstart", () => {
    followLocation = false;
});


// Konumum butonu

document
    .getElementById("locate-button")
    .addEventListener("click", () => {

        followLocation = true;

        if (currentLocation) {

            map.setView(currentLocation, 16);

        } else {

            startGPS();

        }

    });


// Menüden haritaya dönüldüğünde boyutu düzelt

document.querySelectorAll("[data-screen]").forEach(button => {

    button.addEventListener("click", () => {

        if (button.dataset.screen === "dashboard") {

            setTimeout(() => {
                map.invalidateSize();
            }, 100);

        }

    });

});


// Ekran boyutu değiştiğinde haritayı güncelle

window.addEventListener("resize", () => {

    map.invalidateSize();

});


// GPS sistemini başlat

startGPS();

console.log("Harita ve GPS sistemi başlatıldı!");
