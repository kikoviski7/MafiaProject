# Social Deduction Calculator & Game Maker

Demo aplikacije prema specifikaciji: pravljenje **setova** (kombinacija pravila) i **engine** za automatsko izračunavanje odluka posle night phase (ko je mrtav, zaštićen, blokiran, ko dobija info).

## Pokretanje

```bash
npm install
npm run dev
```

Otvori URL koji Vite ispiše (obično `http://localhost:5173`).

## Šta demo pokazuje

1. **Tri sample seta** — Salem Lite, One Night Hybrid, Klasična Mafija
2. **Pregled seta** — timovi, faze, uloge, akcije (atomi + custom combo ubistvo)
3. **Narator sesija** — unos noćnih akcija → `resolveNight` → javni summary + privatne poruke + engine log

## Struktura

- `src/types/game.ts` — model Set / Uloga / Akcija
- `src/engine/resolveNight.ts` — prioriteti, block, defense vs attack, investigate
- `src/data/sampleSets.ts` — primer setova
- `src/components/` — UI
