# Role Builder

## Pokretanje

Otvori `index.html` u modernom pregledaču. JavaScript fajlovi se učitavaju kao klasični skriptovi preko `defer`, tako da nije potreban build alat.

Komponente (sposobnosti jednostavne verzije) čuvaju se u pregledaču i dostupne su pri svakom otvaranju.
U novom pregledaču biblioteka je prazna: u naprednoj verziji, u „06 · Biblioteka komponenti",
klikni „Uvezi biblioteku" i izaberi `components/osnovne.json`.

## Struktura

- `index.html` — HTML struktura forme i `<template>` za jednu akciju.
- `css/style.css` — svi stilovi.
- `js/main.js` — inicijalizacija aplikacije, povezivanje forme, tim i Character Type, reset.
- `js/actions.js` — dodavanje, podešavanje i čitanje akcija.
- `js/targets.js` — izbor mete, ograničenja i pravila ponavljanja.
- `js/triggers.js` — trigger događaji i skrivanje faznih polja za trigger akcije.
- `js/summary.js` — automatski pregled unetih podataka.
- `js/export.js` — JSON izvoz.
- `simple.html` — jednostavna verzija: uloga kao lista gotovih sposobnosti.
- `js/simple.js` — logika jednostavne stranice.
- `js/translator.js` — prevođenje naprednog JSON-a u sposobnosti (komponente) i nazad.
- `js/library.js` — biblioteka komponenti u `localStorage` (format komponente je opisan u fajlu).
- `js/components.js` — napredna stranica: režim „Napravi komponentu" i panel biblioteke.
- `components/` — fajlovi biblioteke za uvoz; `osnovne.json` sadrži Washerwoman komponentu.
- `js/storage.js` — prenos uloge između stranica preko `localStorage`.
- `migrations/` — poseban alat za prevođenje JSON fajlova iz starih zapisa; aplikacija ga ne koristi.
  Pravila su u `migrations/migrations.json`. Pokretanje: `node migrations/migrate.js [--check] roles_*/*.json`.

Moduli komuniciraju preko zajedničkog objekta `window.RoleBuilder`. Redosled učitavanja skripti u `index.html` je nameran.

## Napomena

Ovo je razdvajanje postojećeg prototipa u fajlove, a ne potpuna promena modela podataka. HTML šablon akcije ostaje u `index.html`, dok se njegova logika nalazi u JavaScript modulima.
