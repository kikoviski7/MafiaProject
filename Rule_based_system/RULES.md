# Pravila forme (Role Builder)

Spisak svih pravila po kojima jedno polje forme utiče na drugo.
Svako novo pravilo upisati ovde **u istom formatu**.

## Format

Pravila su zapisana kao *production rules* (IF–THEN / KADA–ONDA):

```
ID       PREFIKS-NN  (ID se ne menja i ne koristi ponovo, ni kad se pravilo obriše)
KADA     uslov nad poljima (I / ILI / NIJE)
ONDA     posledica (PRIKAŽI, SAKRIJ, POSTAVI, OGRANIČI, DODAJ OPCIJE, ODBIJ...)
INAČE    šta važi kad uslov nije ispunjen (ako nije očigledno)
GDE      fajl i funkcija u kojoj je pravilo implementirano
```

Prefiksi:

| Prefiks | Vrsta pravila |
|---|---|
| `VIS` | prikazivanje / skrivanje polja |
| `OPT` | menjanje ponuđenih opcija |
| `VAL` | zaključavanje ili automatsko menjanje vrednosti |
| `EXP` | izvoz u JSON |
| `IMP` | provere pri uvozu JSON-a |

Opšte pravilo za sve `VIS` pravila: **kad se polje sakrije, njegova vrednost se briše**
(ili vraća na podrazumevanu), i skriveno polje se ne izvozi (`EXP-01`).

Nazivi polja su u formatu `Labela` (`data-key`).

---

## VIS — prikazivanje / skrivanje

### VIS-01
- **KADA** `Tip akcije` (`type`) = „Dobijanje informacije"
- **ONDA** PRIKAŽI sekciju „Informacije koje akcija daje"
- **INAČE** SAKRIJ je; `corrupted` = ne
- **GDE** `js/actions.js` → `syncInformation`

### VIS-02
- **KADA** `Tip akcije` (`type`) je izabran I NIJE „Dobijanje informacije"
- **ONDA** PRIKAŽI `Koliko traje efekat akcije?` (`effectDuration`)
- **GDE** `js/actions.js` → `syncSpecificFields`

### VIS-03
- **KADA** `Tip akcije` (`type`) = „Menjanje tima"
- **ONDA** PRIKAŽI `U koji tim se menja uloga?` (`changeTeam`)
- **GDE** `js/actions.js` → `syncSpecificFields`

### VIS-04
- **KADA** `Da li je akcija trigger?` (`trigger`) je štiklirano
- **ONDA** PRIKAŽI `Trigger event` (`triggerEvent`);
  SAKRIJ `Faza korišćenja` (`phase`), `Pravilo faze / parnost` (`phaseRule`), `Vrednost N` (`phaseN`)
- **INAČE** obrnuto; `phaseN` se tada prikazuje po pravilu VIS-06
- **GDE** `js/triggers.js` → `syncTrigger`

### VIS-05
- **KADA** `trigger` je štiklirano I `Trigger event` (`triggerEvent`) = „Target je određeni team ili kategorija"
- **ONDA** PRIKAŽI `Team targeta` (`triggerTargetTeam`) i `Kategorija targeta` (`triggerTargetCategory`)
- **GDE** `js/triggers.js` → `syncEvent`

### VIS-06
- **KADA** `trigger` NIJE štiklirano I `Pravilo faze` (`phaseRule`) ∈ {„Svaka N-ta faza", „Sve osim prvih N faza"}
- **ONDA** PRIKAŽI `Vrednost N / broj faza` (`phaseN`)
- **GDE** `js/actions.js` → `syncPhaseRule`

### VIS-07
- **KADA** `Broj korišćenja u toku igre` (`uses`) = „Više puta"
- **ONDA** PRIKAŽI `Koliko puta uloga može da koristi akciju?` (`usesCount`)
- **GDE** `js/actions.js` → `syncUses`

### VIS-08
- **KADA** `Da li uloga bira metu?` (`targetType`) = „Da" (`chooses`)
- **ONDA** PRIKAŽI blok ograničenja izbora i „Broj meta i način izbora"
- **INAČE** SAKRIJ ga; obriši `targetCount`, `chooser`, `targetRestriction`, `repeatLimit`, `repeatCooldown`, `distance`
- **GDE** `js/targets.js` → `syncType`
- **NAPOMENA** grupa „Ograničenje ponavljanja mete" je u HTML-u van ovog bloka, pa ostaje vidljiva i kad je „Ne" (vrednosti se ipak brišu)

### VIS-09
- **KADA** `Koga može da odabere?` (`targetWho`) ∈ {„Samo određeni team", „Samo određenu category"}
- **ONDA** PRIKAŽI `Team / category ograničenje` (`targetRestriction`)
- **GDE** `js/targets.js` → `syncWho`

### VIS-10
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** PRIKAŽI `Pravac biranja suseda` (`direction`) i `Udaljenost` (`distance`)
- **INAČE** `direction` = „Levo", `distance` = prazno
- **GDE** `js/targets.js` → `syncWho`

### VIS-11
- **KADA** `targetWho` = „Sebe"
- **ONDA** SAKRIJ `Koliko meta uloga mora da odabere?` (`targetCount`) i `Ko bira metu?` (`chooser`)
- **GDE** `js/targets.js` → `syncWho`

### VIS-12
- **KADA** `Vrsta informacije` (`infoType`) = „Broj parova team/category"
- **ONDA** PRIKAŽI `O kom team/category ili čemu?` (`infoScope`)
- **GDE** `js/actions.js` → `syncInfoScope`

### VIS-13
- **KADA** `type` = „Dobijanje informacije" I `Korumpiranje informacije` (`corrupted`) je štiklirano
- **ONDA** PRIKAŽI `Kako se određuje lažna informacija?` (`corruptionMethod`) i `Lažna informacija / rezultat` (`falseInfo`)
- **INAČE** `corruptionMethod` = „Narator određuje", `falseInfo` = prazno
- **GDE** `js/actions.js` → `syncCorruption`

### VIS-14
- **KADA** broj akcija koje NISU trigger > 1
- **ONDA** PRIKAŽI sekciju „03 · Istovremeno korišćenje akcija"
- **GDE** `js/summary.js` → `update`

---

## OPT — ponuđene opcije

### OPT-01
- **KADA** `Tim` (`team`) se promeni
- **ONDA** `Kategorija` (`category`) nudi: Good → Townsfolk, Outsider; Evil → Demon, Minion; bez tima → ništa
- **INAČE** izabrana kategorija ostaje samo ako je i dalje ponuđena
- **GDE** `js/main.js` → `syncCategories`

### OPT-02
- **KADA** postoji prethodna akcija #n sa `targetType` = „Da"
- **ONDA** DODAJ u `Ko bira metu?` (`chooser`) opciju „Meta je osoba iz akcije #n" (`targetAction:n`)
- **OSVEŽAVA SE** pri dodavanju i brisanju akcije i pri promeni `targetType` bilo koje akcije
- **GDE** `js/actions.js` → `updateReferences`; `js/targets.js` → listener na `targetType`

### OPT-03
- **KADA** postoji prethodna akcija #n (bilo koja)
- **ONDA** DODAJ u `Trigger event` (`triggerEvent`) opciju „Kada se završila akcija #n" (`actionFinished:n`)
- **GDE** `js/actions.js` → `updateFinishedActionOptions`

---

## VAL — vrednosti

### VAL-01
- **KADA** `targetWho` = „Sebe"
- **ONDA** POSTAVI `targetCount` = 1, max = 1, samo za čitanje
- **GDE** `js/targets.js` → `syncWho`, listener na `targetCount`

### VAL-02
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** OGRANIČI `targetCount` na najviše 2 (veća vrednost se smanjuje na 2, i pri kucanju)
- **GDE** `js/targets.js` → `syncWho`, listener na `targetCount`

### VAL-03
- **KADA** `targetWho` = „Sebe"
- **ONDA** POSTAVI `chooser` = „Igrač"
- **GDE** `js/targets.js` → `syncWho`

### VAL-04
- **KADA** akcija na koju pokazuje `chooser` (`targetAction:n`) se obriše, pomeri ili više ne bira metu
- **ONDA** referenca prati istu akciju i broj se ažurira; ako akcija ne postoji ili ne bira metu → `chooser` = „Igrač"
- **GDE** `js/actions.js` → `updateReferences`

### VAL-05
- **KADA** akcija na koju pokazuje `triggerEvent` (`actionFinished:n`) se obriše ili pomeri
- **ONDA** referenca prati istu akciju i broj se ažurira; ako akcija ne postoji → `triggerEvent` = „Početak faze"
- **GDE** `js/actions.js` → `updateFinishedActionOptions`

---

## EXP — izvoz

### EXP-01
- **KADA** polje je skriveno (bilo koje `VIS` pravilo)
- **ONDA** polje se NE izvozi
- **GDE** `js/actions.js` → `read` (`hiddenGroups`)

### EXP-02
- **KADA** `trigger` je štiklirano
- **ONDA** `phase`, `phaseRule`, `phaseN` se NE izvoze
- **GDE** `js/actions.js` → `read`

---

## IMP — uvoz

### IMP-01
- **KADA** `targetType` NIJE ∈ {`chooses`, `none`}
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-02
- **KADA** `actionMode` NIJE ∈ {`active`, `passive`}
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-03
- **KADA** `chooser` = `targetAction:n` I n NIJE redni broj neke akcije iznad
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-04
- **KADA** `chooser` = `targetAction:n` I akcija #n NEMA `targetType` = `chooses`
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-05
- **KADA** `triggerEvent` = `actionFinished:n` I n NIJE redni broj neke akcije iznad
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-06
- **KADA** referenca (`chooser` ili `triggerEvent`) posle učitavanja nije prihvaćena u formi
- **ONDA** prekini uvoz sa greškom
- **GDE** `js/import.js` → `load`
