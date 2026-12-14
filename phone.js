
// ====================================
// DRIVEPROJECT - PHONE SYSTEM
// ====================================

let phoneContacts = [];

try {

    phoneContacts = JSON.parse(
        localStorage.getItem("drive_contacts") || "[]"
    );

    if (!Array.isArray(phoneContacts)) {
        phoneContacts = [];
    }

} catch {

    phoneContacts = [];

}

let dialNumber = "";

const contactColors = [
    "#3478f6",
    "#af52de",
    "#ff9f0a",
    "#ff375f",
    "#30b0c7",
    "#34c759"
];


// ====================================
// KISILERI KAYDET
// ====================================

function savePhoneContacts() {

    localStorage.setItem(
        "drive_contacts",
        JSON.stringify(phoneContacts)
    );

    renderPhoneContacts();

}


// ====================================
// TELEFON NUMARASI KONTROLU
// ====================================

function normalizePhoneNumber(number) {

    const cleaned = number
        .trim()
        .replace(/[\s().-]/g, "");

    if (!/^\+?\d{3,15}$/.test(cleaned)) {
        return null;
    }

    return cleaned;

}


// ====================================
// YENI KISI EKLE
// ====================================

function addPhoneContact() {

    const name = prompt("Kişinin adını gir:");

    if (!name || !name.trim()) return;

    const number = prompt("Telefon numarasını gir:");

    if (number === null) return;

    const validNumber = normalizePhoneNumber(number);

    if (!validNumber) {

        alert("Geçerli bir telefon numarası gir.");

        return;

    }

    phoneContacts.push({

        id: Date.now(),

        name: name.trim(),

        number: validNumber,

        color: contactColors[
            phoneContacts.length % contactColors.length
        ]

    });

    savePhoneContacts();

}


// ====================================
// KISI DUZENLE VE SIL
// ====================================

function editPhoneContact(contactId) {

    const contact = phoneContacts.find(
        person => person.id === contactId
    );

    if (!contact) return;

    const action = prompt(

        "1 - Kişiyi düzenle\n" +
        "2 - Kişiyi sil",

        "1"

    );

    if (action === "2") {

        if (!confirm(
            contact.name + " silinsin mi?"
        )) return;

        phoneContacts = phoneContacts.filter(
            person => person.id !== contactId
        );

        savePhoneContacts();

        return;

    }

    if (action !== "1") return;

    const name = prompt(
        "Kişinin adı:",
        contact.name
    );

    if (!name || !name.trim()) return;

    const number = prompt(
        "Telefon numarası:",
        contact.number
    );

    if (number === null) return;

    const validNumber = normalizePhoneNumber(number);

    if (!validNumber) {

        alert("Geçersiz telefon numarası.");

        return;

    }

    contact.name = name.trim();
    contact.number = validNumber;

    savePhoneContacts();

}


// ====================================
// FAVORI KISILERI GOSTER
// ====================================

function renderPhoneContacts() {

    const list =
        document.getElementById("contacts-list");

    list.replaceChildren();

    if (!phoneContacts.length) {

        const empty = document.createElement("p");

        empty.className = "empty-contacts";

        empty.textContent =
            "Henüz favori kişi eklenmedi.";

        list.appendChild(empty);

        return;

    }

    phoneContacts.forEach(contact => {

        const card = document.createElement("div");
        card.className = "contact-card";


        // Kisi avatari

        const avatar = document.createElement("div");

        avatar.className = "contact-avatar";

        avatar.style.background = contact.color;

        avatar.textContent =
            contact.name.charAt(0)
                .toLocaleUpperCase("tr-TR");


        // Kisi bilgileri

        const details = document.createElement("div");
        details.className = "contact-details";

        const name = document.createElement("h3");
        name.textContent = contact.name;

        const number = document.createElement("p");
        number.textContent = contact.number;

        details.append(name, number);


        // Arama butonu

        const callButton = document.createElement("a");

        callButton.className = "contact-call";

        callButton.href = "tel:" + contact.number;

        callButton.innerHTML = driveIcons.phone;

        callButton.setAttribute(
            "aria-label",
            contact.name + " kişisini ara"
        );


        // Duzenleme butonu

        const editButton =
            document.createElement("button");

        editButton.className = "contact-edit";

        editButton.textContent = "⋯";

        editButton.setAttribute(
            "aria-label",
            contact.name + " kişisini düzenle"
        );

        editButton.addEventListener("click", () => {

            editPhoneContact(contact.id);

        });


        card.append(
            avatar,
            details,
            callButton,
            editButton
        );

        list.appendChild(card);

    });

}


// ====================================
// TELEFON SEKMELERI
// ====================================

function showPhoneTab(tab) {

    const contactsSelected = tab === "contacts";

    document.getElementById("contacts-view")
        .hidden = !contactsSelected;

    document.getElementById("keypad-view")
        .hidden = contactsSelected;

    document.getElementById("contacts-tab")
        .classList.toggle(
            "selected",
            contactsSelected
        );

    document.getElementById("keypad-tab")
        .classList.toggle(
            "selected",
            !contactsSelected
        );

}


// ====================================
// TUS TAKIMI
// ====================================

function renderDialNumber() {

    document.getElementById("dial-number")
        .textContent =
            dialNumber || "Numara gir";

    document.getElementById("dial-call")
        .disabled =
            !normalizePhoneNumber(dialNumber);

}

document.querySelectorAll("[data-number]")
    .forEach(button => {

        button.addEventListener("click", () => {

            const value = button.dataset.number;

            if (dialNumber.length >= 16) return;

            if (value === "+" && dialNumber.length) {
                return;
            }

            dialNumber += value;

            renderDialNumber();

        });

    });


document.getElementById("delete-number")
    .addEventListener("click", () => {

        dialNumber = dialNumber.slice(0, -1);

        renderDialNumber();

    });


document.getElementById("dial-call")
    .addEventListener("click", () => {

        const number =
            normalizePhoneNumber(dialNumber);

        if (number) {

            window.location.href = "tel:" + number;

        }

    });


// ====================================
// BUTON BAGLANTILARI
// ====================================

document.getElementById("add-contact")
    .addEventListener("click", addPhoneContact);

document.getElementById("contacts-tab")
    .addEventListener("click", () => {

        showPhoneTab("contacts");

    });

document.getElementById("keypad-tab")
    .addEventListener("click", () => {

        showPhoneTab("keypad");

    });


// ====================================
// SISTEMI BASLAT
// ====================================

renderPhoneContacts();

renderDialNumber();

console.log("Telefon sistemi baslatildi!");
