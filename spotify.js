
// ====================================
// DRIVEPROJECT - SPOTIFY SYSTEM
// ====================================

const SPOTIFY_CLIENT_ID = "b4cc3a131c23442683d6b4c74606d92b";

const SPOTIFY_REDIRECT_URI =
    window.location.origin + window.location.pathname;

const SPOTIFY_SCOPE =
    "user-read-playback-state " +
    "user-read-currently-playing " +
    "user-modify-playback-state";

let spotifyPlaying = false;
let spotifyRefreshing = false;
let tokenRefreshPromise = null;
let spotifyTimer = null;
let retryAfterTime = 0;

const spotifyLogin =
    document.getElementById("spotify-login");

const spotifyStatus =
    document.getElementById("spotify-status");

const spotifyControls = [
    document.getElementById("previous-track"),
    document.getElementById("play-pause"),
    document.getElementById("next-track")
];


// ====================================
// GUVENLI YETKILENDIRME - PKCE
// ====================================

function generateRandomString(length) {

    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ" +
        "abcdefghijklmnopqrstuvwxyz" +
        "0123456789";

    const values =
        crypto.getRandomValues(new Uint8Array(length));

    return Array.from(values)
        .map(value => characters[value % characters.length])
        .join("");
}


async function generateChallenge(verifier) {

    const data = new TextEncoder().encode(verifier);

    const digest = await crypto.subtle.digest(
        "SHA-256",
        data
    );

    return btoa(
        String.fromCharCode(...new Uint8Array(digest))
    )
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}


// Spotify giris ekrani

async function loginSpotify() {

    const verifier = generateRandomString(64);
    const state = generateRandomString(32);
    const challenge = await generateChallenge(verifier);

    sessionStorage.setItem("spotify_verifier", verifier);
    sessionStorage.setItem("spotify_state", state);

    const params = new URLSearchParams({

        client_id: SPOTIFY_CLIENT_ID,
        response_type: "code",
        redirect_uri: SPOTIFY_REDIRECT_URI,
        scope: SPOTIFY_SCOPE,
        code_challenge_method: "S256",
        code_challenge: challenge,
        state: state

    });

    window.location.href =
        "https://accounts.spotify.com/authorize?" +
        params.toString();

}


spotifyLogin.addEventListener("click", () => {

    loginSpotify().catch(error => {

        spotifyStatus.textContent = error.message;

    });

});


// ====================================
// TOKEN SISTEMI
// ====================================

function saveSpotifyTokens(data) {

    localStorage.setItem(
        "spotify_access_token",
        data.access_token
    );

    if (data.refresh_token) {

        localStorage.setItem(
            "spotify_refresh_token",
            data.refresh_token
        );

    }

    localStorage.setItem(
        "spotify_expires_at",
        String(Date.now() + data.expires_in * 1000)
    );

}


async function exchangeSpotifyCode(code) {

    const verifier =
        sessionStorage.getItem("spotify_verifier");

    const response = await fetch(
        "https://accounts.spotify.com/api/token",
        {

            method: "POST",

            headers: {
                "Content-Type":
                    "application/x-www-form-urlencoded"
            },

            body: new URLSearchParams({

                client_id: SPOTIFY_CLIENT_ID,
                grant_type: "authorization_code",
                code: code,
                redirect_uri: SPOTIFY_REDIRECT_URI,
                code_verifier: verifier

            })

        }
    );

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data.error_description ||
            data.error ||
            "Spotify baglanti hatasi"
        );

    }

    saveSpotifyTokens(data);

}


async function refreshSpotifyToken() {

    const refreshToken =
        localStorage.getItem("spotify_refresh_token");

    if (!refreshToken) {

        return null;

    }

    const response = await fetch(
        "https://accounts.spotify.com/api/token",
        {

            method: "POST",

            headers: {
                "Content-Type":
                    "application/x-www-form-urlencoded"
            },

            body: new URLSearchParams({

                client_id: SPOTIFY_CLIENT_ID,
                grant_type: "refresh_token",
                refresh_token: refreshToken

            })

        }
    );

    const data = await response.json();

    if (!response.ok) {

        if (data.error === "invalid_grant") {

            localStorage.removeItem("spotify_access_token");
            localStorage.removeItem("spotify_refresh_token");
            localStorage.removeItem("spotify_expires_at");

            return null;

        }

        throw new Error("Spotify token yenileme hatasi");

    }

    saveSpotifyTokens(data);

    return data.access_token;

}


async function getSpotifyToken() {

    const token =
        localStorage.getItem("spotify_access_token");

    const expiresAt = Number(
        localStorage.getItem("spotify_expires_at") || 0
    );

    if (token && Date.now() < expiresAt - 60000) {

        return token;

    }

    if (!tokenRefreshPromise) {

        tokenRefreshPromise =
            refreshSpotifyToken().finally(() => {

                tokenRefreshPromise = null;

            });

    }

    return tokenRefreshPromise;

}


// ====================================
// SPOTIFY API
// ====================================


async function spotifyRequest(endpoint, method = "GET") {

    if (Date.now() < retryAfterTime) {
        throw new Error("Spotify gecici istek siniri");
    }

    const token = await getSpotifyToken();

    if (!token) {
        spotifyLogin.hidden = false;
        throw new Error("Spotify hesabina baglan");
    }

    const response = await fetch(
        "https://api.spotify.com/v1" + endpoint,
        {
            method: method,
            headers: {
                Authorization: "Bearer " + token
            }
        }
    );

    if (response.status === 204) {
        return null;
    }

    if (response.status === 429) {

        const seconds = Number(
            response.headers.get("Retry-After") || 30
        );

        retryAfterTime = Date.now() + seconds * 1000;

        throw new Error("Spotify istek siniri. Bekleniyor...");
    }

    if (response.status === 401) {

        localStorage.removeItem("spotify_expires_at");

        throw new Error("Oturum yenileniyor...");
    }

    if (response.status === 403) {

        const errorDetails = await response.text();

        console.error("Spotify 403:", errorDetails);

        throw new Error("Spotify 403: " + errorDetails);
    }

    if (response.status === 404) {
        throw new Error("Spotify'da bir sarki baslat");
    }

    if (!response.ok) {
        throw new Error("Spotify hatasi: " + response.status);
    }

    const text = await response.text();

    return text ? JSON.parse(text) : null;
}



// ====================================
// MUZIK BILGILERI
// ====================================

function formatSpotifyTime(ms) {

    const seconds = Math.floor((ms || 0) / 1000);

    const minutes = Math.floor(seconds / 60);

    const remaining = seconds % 60;

    return minutes + ":" +
        String(remaining).padStart(2, "0");

}


async function updateSpotify() {

    if (spotifyRefreshing || document.hidden) return;

    spotifyRefreshing = true;

    try {

        const token = await getSpotifyToken();

        if (!token) {

            spotifyLogin.hidden = false;

            spotifyStatus.textContent =
                "Spotify baglantisi bekleniyor";

            spotifyControls.forEach(button => {

                button.disabled = true;

            });

            if (spotifyTimer) {

                clearInterval(spotifyTimer);
                spotifyTimer = null;

            }

            return;

        }

        spotifyLogin.hidden = true;

        const data = await spotifyRequest("/me/player");

        if (!data || !data.item) {

            spotifyStatus.textContent =
                "Spotify'da bir sarki baslat";

            document.getElementById("track-name")
                .textContent = "Muzik calismiyor";

            document.getElementById("artist-name")
                .textContent = "";

            const cover =
                document.getElementById("album-cover");

            cover.style.backgroundImage = "";
            cover.textContent = "♫";

            document.getElementById("progress-fill")
                .style.width = "0%";

            document.getElementById("current-time")
                .textContent = "0:00";

            document.getElementById("total-time")
                .textContent = "0:00";

            spotifyControls.forEach(button => {

                button.disabled = true;

            });

            return;

        }

        const track = data.item;

        spotifyPlaying = data.is_playing;

        document.getElementById("track-name")
            .textContent = track.name;

        document.getElementById("artist-name")
            .textContent = track.artists
                ?.map(artist => artist.name)
                .join(", ") || track.show?.name || "";

        const cover =
            document.getElementById("album-cover");

        const image =
            track.album?.images?.[0]?.url ||
            track.images?.[0]?.url;

        cover.style.backgroundImage =
            image ? `url("${image}")` : "";

        cover.textContent = image ? "" : "♫";


        // Oynatma suresi

        const progress = data.progress_ms || 0;

        const duration = track.duration_ms || 0;

        const percentage = duration
            ? Math.min(100, progress / duration * 100)
            : 0;

        document.getElementById("progress-fill")
            .style.width = percentage + "%";

        document.getElementById("current-time")
            .textContent = formatSpotifyTime(progress);

        document.getElementById("total-time")
            .textContent = formatSpotifyTime(duration);


        // Oynat / Duraklat butonu

        document.getElementById("play-pause")
            .textContent = spotifyPlaying ? "Ⅱ" : "▶";


        spotifyStatus.textContent =
            spotifyPlaying
                ? "● Spotify bagli"
                : "Muzik duraklatildi";

        spotifyStatus.style.color = "#1ed760";

        spotifyControls.forEach(button => {

            button.disabled = false;

        });

    } catch (error) {

        spotifyStatus.textContent = error.message;
        spotifyStatus.style.color = "#ff6464";

        console.error("Spotify:", error);

    } finally {

        spotifyRefreshing = false;

    }

}


// ====================================
// MUZIK KONTROLLERI
// ====================================

async function spotifyCommand(endpoint, method) {

    spotifyControls.forEach(button => {

        button.disabled = true;

    });

    try {

        await spotifyRequest(endpoint, method);

        setTimeout(updateSpotify, 800);

    } catch (error) {

        spotifyStatus.textContent = error.message;

        console.error(error);

        spotifyControls.forEach(button => {

            button.disabled = false;

        });

    }

}


document.getElementById("previous-track")
    .addEventListener("click", () => {

        spotifyCommand("/me/player/previous", "POST");

    });


document.getElementById("next-track")
    .addEventListener("click", () => {

        spotifyCommand("/me/player/next", "POST");

    });


document.getElementById("play-pause")
    .addEventListener("click", () => {

        const endpoint = spotifyPlaying
            ? "/me/player/pause"
            : "/me/player/play";

        spotifyCommand(endpoint, "PUT");

    });


// ====================================
// SPOTIFY SISTEMINI BASLAT
// ====================================

async function initializeSpotify() {

    const params =
        new URLSearchParams(window.location.search);

    const code = params.get("code");

    if (params.has("error")) {

        spotifyStatus.textContent =
            "Spotify girisi iptal edildi";

        history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

        return;

    }

    if (code) {

        const state = params.get("state");

        const savedState =
            sessionStorage.getItem("spotify_state");

        history.replaceState(
            {},
            document.title,
            window.location.pathname
        );

        if (!savedState || state !== savedState) {

            spotifyStatus.textContent =
                "Guvenlik dogrulamasi basarisiz";

            return;

        }

        try {

            await exchangeSpotifyCode(code);

        } catch (error) {

            spotifyStatus.textContent = error.message;

            return;

        } finally {

            sessionStorage.removeItem("spotify_state");
            sessionStorage.removeItem("spotify_verifier");

        }

    }

    await updateSpotify();

    if (localStorage.getItem("spotify_refresh_token")) {

        spotifyTimer =
            setInterval(updateSpotify, 5000);

    }

}


document.addEventListener("visibilitychange", () => {

    if (!document.hidden) {

        updateSpotify();

    }

});


initializeSpotify().catch(error => {

    spotifyStatus.textContent = error.message;

});

console.log("Spotify sistemi baslatildi!");
