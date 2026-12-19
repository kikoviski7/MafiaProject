# Role Builder

## Pokretanje

Otvori `index.html` u modernom pregledaču. JavaScript fajlovi se učitavaju kao klasični skriptovi preko `defer`, tako da nije potreban build alat.

## Struktura

- `index.html` — HTML struktura forme i `<template>` za jednu akciju.
- `css/style.css` — svi stilovi.
- `js/main.js` — inicijalizacija aplikacije, povezivanje forme, tim i kategorija, reset.
- `js/actions.js` — dodavanje, podešavanje i čitanje akcija.
- `js/targets.js` — izbor mete, ograničenja i pravila ponavljanja.
- `js/triggers.js` — trigger događaji i skrivanje faznih polja za trigger akcije.
- `js/summary.js` — automatski pregled unetih podataka.
- `js/export.js` — JSON izvoz.
- `simple.html` — jednostavna verzija: uloga kao lista gotovih sposobnosti.
- `js/simple.js` — logika jednostavne stranice.
- `js/translator.js` — prevođenje naprednog JSON-a u sposobnosti i nazad (obrasci).
- `js/storage.js` — prenos uloge između stranica preko `localStorage`.

Moduli komuniciraju preko zajedničkog objekta `window.RoleBuilder`. Redosled učitavanja skripti u `index.html` je nameran.

## Napomena

Ovo je razdvajanje postojećeg prototipa u fajlove, a ne potpuna promena modela podataka. HTML šablon akcije ostaje u `index.html`, dok se njegova logika nalazi u JavaScript modulima.
