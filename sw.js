
// ====================================
// DRIVEPROJECT - SERVICE WORKER
// ====================================

const CACHE_NAME = "driveproject-v1.2";

const APP_FILES = [

    "./index.html",
    "./style.css",
    "./app.js",
    "./spotify.js",
    "./navigation.js",
    "./guidance.js",
    "./favorites.js",
    "./settings.js",
    "./phone.js",
    "./manifest.json",
    "./icons/icons.js",
    "./icons/app-icon-180.png",
"./icons/app-icon-192.png",
"./icons/app-icon-512.png",
    "./themes/carplay.css",
    "./themes/light.css"

];


// ====================================
// UYGULAMA DOSYALARINI KAYDET
// ====================================

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())

    );

});


// ====================================
// ESKI ONBELLEKLERI TEMIZLE
// ====================================

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys().then(keys => {

            return Promise.all(

                keys
                    .filter(key =>
                        key.startsWith("driveproject-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))

            );

        }).then(() => self.clients.claim())

    );

});


// ====================================
// INTERNET VE ONBELLEK YONETIMI
// ====================================

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Harici servisleri onbellege alma

    if (url.origin !== self.location.origin) {
        return;
    }

    // Spotify yetkilendirme adreslerini saklama

    if (
        url.searchParams.has("code") ||
        url.searchParams.has("state")
    ) {
        return;
    }

    event.respondWith(

        fetch(request).catch(async () => {

            const cached =
                await caches.match(request);

            if (cached) return cached;

            if (request.mode === "navigate") {

                const page =
                    await caches.match("./index.html");

                if (page) return page;

            }

            return Response.error();

        })

    );

});
