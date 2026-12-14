
// ========================================
// DRIVEPROJECT - LIVE GUIDANCE SYSTEM
// ========================================

let guidanceSteps = [];
let guidanceSegments = [];
let guidanceTotalDistance = 0;
let guidanceTotalDuration = 0;
let guidanceProgress = 0;
let guidanceActive = false;

const guidancePanel =
    document.getElementById("guidance-panel");


// ========================================
// DONUS TALIMATLARI
// ========================================

function getManeuverInstruction(step) {

    const type = step.maneuver.type;
    const modifier = step.maneuver.modifier;

    if (type === "arrive") {
        return ["⚑", "Hedefe ulaşacaksınız"];
    }

    if (type === "depart") {
        return ["↑", "Rotayı takip edin"];
    }

    if (type.includes("roundabout") ||
        type.includes("rotary")) {

        const exit = step.maneuver.exit;

        return [
            "↻",
            exit
                ? "Kavşakta " + exit + ". çıkış"
                : "Dönel kavşağı takip edin"
        ];
    }

    const instructions = {

        "right": ["↱", "Sağa dönün"],

        "left": ["↰", "Sola dönün"],

        "slight right": ["↗", "Hafif sağa yönelin"],

        "slight left": ["↖", "Hafif sola yönelin"],

        "sharp right": ["↱", "Keskin sağa dönün"],

        "sharp left": ["↰", "Keskin sola dönün"],

        "uturn": ["↶", "U dönüşü yapın"],

        "straight": ["↑", "Düz devam edin"]

    };

    return instructions[modifier] ||
        ["↑", "Rotayı takip edin"];

}


// ========================================
// MESAFE BICIMLENDIRME
// ========================================

function formatGuidanceDistance(distance) {

    distance = Math.max(0, distance);

    if (distance >= 1000) {

        return (distance / 1000)
            .toFixed(1)
            .replace(".", ",") + " km";

    }

    return Math.round(distance / 10) * 10 + " m";

}


// ========================================
// ROTA VERILERINI HAZIRLA
// ========================================

function startGuidance(route) {

    stopGuidance();

    guidanceSteps =
        route.legs.flatMap(leg => leg.steps);

    guidanceTotalDistance = route.distance;
    guidanceTotalDuration = route.duration;

    let cumulativeDistance = 0;

    guidanceSteps.forEach(step => {

        step.startDistance = cumulativeDistance;

        const coordinates =
            step.geometry?.coordinates || [];

        let segments = [];
        let geometryLength = 0;

        for (let i = 0;
             i < coordinates.length - 1;
             i++) {

            const a = L.latLng(
                coordinates[i][1],
                coordinates[i][0]
            );

            const b = L.latLng(
                coordinates[i + 1][1],
                coordinates[i + 1][0]
            );

            const length = a.distanceTo(b);

            if (length === 0) continue;

            segments.push({ a, b, length });

            geometryLength += length;

        }

        let offset = 0;

        segments.forEach(segment => {

            const scaledLength =
                geometryLength > 0
                    ? segment.length /
                      geometryLength *
                      step.distance
                    : 0;

            guidanceSegments.push({

                a: segment.a,

                b: segment.b,

                start: cumulativeDistance + offset,

                length: scaledLength

            });

            offset += scaledLength;

        });

        cumulativeDistance += step.distance;

    });

    guidanceActive = true;
    guidanceProgress = 0;

    guidancePanel.hidden = false;

    renderGuidance(0);

    map.invalidateSize();

    console.log(
        "Görsel navigasyon başlatıldı."
    );

}


// ========================================
// GPS KONUMUNU ROTAYA YANSIT
// ========================================

function updateGuidance(position) {

    if (!guidanceActive) return;

    const accuracy = position.coords.accuracy;

    if (accuracy > 50) {

        guidancePanel.classList.add("warning");

        document.getElementById(
            "maneuver-instruction"
        ).textContent = "GPS doğruluğu düşük";

        return;

    }

    const location = L.latLng(
        position.coords.latitude,
        position.coords.longitude
    );

    const point = map.project(location, 18);

    let best = null;

    guidanceSegments.forEach(segment => {

        // Rotanin uzak kisimlarina
        // yanlislikla atlamayi engelle

        if (
            segment.start + segment.length <
            guidanceProgress - 100
        ) return;

        if (
            segment.start >
            guidanceProgress + 500
        ) return;

        const a = map.project(segment.a, 18);
        const b = map.project(segment.b, 18);

        const dx = b.x - a.x;
        const dy = b.y - a.y;

        const lengthSquared = dx * dx + dy * dy;

        if (!lengthSquared) return;

        const t = Math.max(0, Math.min(1,

            (
                (point.x - a.x) * dx +
                (point.y - a.y) * dy
            ) / lengthSquared

        ));

        const projected = L.point(
            a.x + t * dx,
            a.y + t * dy
        );

        const snapped =
            map.unproject(projected, 18);

        const distance =
            location.distanceTo(snapped);

        if (!best || distance < best.distance) {

            best = {

                distance,

                progress:
                    segment.start +
                    segment.length * t

            };

        }

    });

    if (!best ||
        best.distance > Math.max(60, accuracy * 2)) {

        guidancePanel.classList.add("warning");

        document.getElementById(
            "maneuver-instruction"
        ).textContent = "Rota dışında olabilirsiniz";

        return;

    }

    guidancePanel.classList.remove("warning");

    guidanceProgress = Math.max(
        guidanceProgress,
        best.progress
    );

    renderGuidance(guidanceProgress);

}


// ========================================
// CANLI NAVIGASYON BILGILERI
// ========================================

function renderGuidance(progress) {

    const remainingDistance = Math.max(
        0,
        guidanceTotalDistance - progress
    );

    const nextStep = guidanceSteps.find(step =>

        step.startDistance > progress + 15

    ) || guidanceSteps[guidanceSteps.length - 1];

    if (!nextStep) return;

    const distanceToTurn = Math.max(
        0,
        nextStep.startDistance - progress
    );

    const [icon, instruction] =
        getManeuverInstruction(nextStep);

    document.getElementById("maneuver-icon")
        .textContent = icon;

    document.getElementById("maneuver-distance")
        .textContent =
            formatGuidanceDistance(distanceToTurn);

    document.getElementById("maneuver-instruction")
        .textContent = instruction;

    document.getElementById("maneuver-street")
        .textContent =
            nextStep.name || nextStep.ref || "";


    // Kalan sureyi rota adimlarina gore hesapla

    let remainingDuration = 0;

    guidanceSteps.forEach(step => {

        const end =
            step.startDistance + step.distance;

        if (end <= progress) return;

        if (step.startDistance >= progress) {

            remainingDuration += step.duration;

        } else if (step.distance > 0) {

            remainingDuration += step.duration *
                ((end - progress) / step.distance);

        }

    });


    document.getElementById("route-distance")
        .textContent =
            (remainingDistance / 1000).toFixed(1);

    document.getElementById("route-duration")
        .textContent =
            Math.ceil(remainingDuration / 60);

    const arrival = new Date(
        Date.now() + remainingDuration * 1000
    );

    document.getElementById("arrival-time")
        .textContent =
            arrival.toLocaleTimeString("tr-TR", {
                hour: "2-digit",
                minute: "2-digit"
            });

}


// ========================================
// NAVIGASYONU DURDUR
// ========================================

function stopGuidance() {

    guidanceActive = false;

    guidanceSteps = [];
    guidanceSegments = [];

    guidanceProgress = 0;

    guidancePanel.hidden = true;

    guidancePanel.classList.remove("warning");

}


console.log("Görsel navigasyon sistemi hazır!");
