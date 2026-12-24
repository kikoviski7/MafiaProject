#!/usr/bin/env node
// Prevodi JSON fajlove uloga iz starih zapisa u trenutni format, po pravilima iz
// migrations.json. Aplikacija (index.html, simple.html) ovo ne koristi: ne prihvata
// stare zapise, nego ih odbija pri uvozu (IMP-09).
//
// Upotreba:
//   node migrations/migrate.js <fajl.json>...          prevede fajlove na mestu
//   node migrations/migrate.js --check <fajl.json>...  samo prijavi šta bi se promenilo
//
// Pravilo se primenjuje na ulogu (scope "role") ili na svaku akciju (scope "action")
// za koju važe sva polja iz `when` (bez `when` važi uvek), ako bilo šta menja:
//   rename:  preimenuje ključ, na istom mestu u redosledu ključeva
//   set:     postavlja vrednosti polja
//   prepend: dodaje vrednost na početak liste (bez duplikata); ako lista ne postoji,
//            pravi je odmah posle polja `after`, da redosled ključeva bude kao u izvozu forme.
//   insert:  dodaje polje odmah posle polja `after`, samo ako ga akcija još nema
//            (`after` može biti i polje koje dodaje prethodni insert istog pravila).
'use strict';

const fs = require('fs');
const path = require('path');

const { migrations } = JSON.parse(fs.readFileSync(path.join(__dirname, 'migrations.json'), 'utf8'));

function matches(action, when) {
  return Object.entries(when || {}).every(([key, value]) => action[key] === value);
}

function renameKeys(object, renames) {
  const result = {};
  Object.entries(object).forEach(([key, value]) => {
    result[key in renames && !(renames[key] in object) ? renames[key] : key] = value;
  });
  return result;
}

// Ubacuje novi ključ odmah posle `after` (na kraj ako `after` ne postoji).
function insertAfter(result, key, value, after) {
  const ordered = {};
  Object.entries(result).forEach(([k, v]) => {
    ordered[k] = v;
    if (k === after) ordered[key] = value;
  });
  if (!(key in ordered)) ordered[key] = value;
  Object.keys(result).forEach(k => delete result[k]);
  Object.assign(result, ordered);
}

function applyToAction(action, migration) {
  const result = { ...renameKeys(action, migration.rename || {}), ...(migration.set || {}) };

  Object.entries(migration.prepend || {}).forEach(([key, { value, after }]) => {
    const list = [value, ...(Array.isArray(action[key]) ? action[key] : []).filter(v => v !== value)];
    if (key in result) result[key] = list;
    else insertAfter(result, key, list, after);
  });

  Object.entries(migration.insert || {}).forEach(([key, { value, after }]) => {
    if (!(key in result)) insertAfter(result, key, value, after);
  });

  return result;
}

// Primenjuje pravilo ako važi `when` i ako zaista nešto menja.
function tryApply(object, migration, applied, where) {
  if (!matches(object, migration.when)) return object;
  const result = applyToAction(object, migration);
  if (JSON.stringify(result) === JSON.stringify(object)) return object;
  applied.push(where ? `${migration.id} (${where})` : migration.id);
  return result;
}

function migrateRole(role) {
  const applied = [];
  let current = role;
  migrations.filter(m => m.scope === 'role').forEach(migration => {
    const { actions, ...rest } = current;
    current = { ...tryApply(rest, migration, applied, ''), actions };
  });
  // Ključ actions ostaje na istom mestu u redosledu ključeva.
  const ordered = {};
  const actions = (role.actions || []).map((action, index) => {
    let result = action;
    migrations.filter(m => m.scope === 'action').forEach(migration => {
      result = tryApply(result, migration, applied, `akcija ${index + 1}`);
    });
    return result;
  });
  const renames = Object.assign({}, ...migrations.filter(m => m.scope === 'role').map(m => m.rename || {}));
  Object.keys(role).forEach(key => {
    const target = key in renames && !(renames[key] in role) ? renames[key] : key;
    ordered[target] = key === 'actions' ? actions : current[target];
  });
  Object.keys(current).forEach(key => { if (!(key in ordered)) ordered[key] = current[key]; });
  return { role: ordered, applied };
}

const args = process.argv.slice(2);
const checkOnly = args[0] === '--check';
const files = checkOnly ? args.slice(1) : args;

if (!files.length) {
  console.error('Upotreba: node migrations/migrate.js [--check] <fajl.json>...');
  process.exit(2);
}

let changed = 0;
files.forEach(file => {
  const text = fs.readFileSync(file, 'utf8');
  const { role, applied } = migrateRole(JSON.parse(text));
  if (!applied.length) return;
  changed += 1;
  console.log(`${file}: ${applied.join(', ')}`);
  if (!checkOnly) {
    const trailingNewline = text.endsWith('\n') ? '\n' : '';
    fs.writeFileSync(file, JSON.stringify(role, null, 2) + trailingNewline);
  }
});

console.log(`${checkOnly ? 'Za promenu' : 'Promenjeno'}: ${changed} od ${files.length} fajlova.`);
