// Biblioteka komponenti: trajni imenovani skupovi akcija, koje jednostavna stranica
// prikazuje kao jednu sposobnost (CMP pravila u RULES.md).
//
// Biblioteka se čuva u localStorage (`roleBuilder.components`) i učitava pri svakom
// otvaranju obe stranice (CMP-01). Prenosi se kao JSON fajl (uvoz / izvoz).
//
// Format biblioteke:
//   { "components": [ komponenta, ... ] }
// Format komponente:
//   {
//     "id": "c-...",                 jedinstven, ne menja se
//     "name": "...",                 naziv; jedino što simple mod prikazuje o komponenti
//     "params": [ { "name", "action", "field", "label", "input": "select"|"number", "options"?: [...],
//                   "min"?: broj, "max"?: broj } ],   min/max samo za "number" (podrazumevano min 0, bez max)
//     "actions": [ ... ]             napredne akcije; reference (#n) broje se od 1 unutar komponente
//   }
// `action` u parametru je redni broj akcije u komponenti (od 1), `field` je data-key polja.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Library = (() => {
  const key = 'roleBuilder.components';
  const listeners = [];

  // CMP-03: polja koja ne smeju biti promenljiva: menjaju vidljivost drugih polja,
  // pokazuju na druge akcije, ili su slobodan tekst.
  const forbiddenFields = [
    'type', 'trigger', 'triggerEvent', 'phaseRule', 'uses', 'targetType', 'targetWho',
    'chooser', 'infoType', 'corrupted', 'corruptionMethod', 'falseInfo', 'effectDuration', 'infoScopeKind',
    'returnType', 'boolRule', 'triggerSubject', 'changeRole', 'changeRoleName'
  ];

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{"components":[]}');
      return Array.isArray(data.components) ? data.components : [];
    } catch {
      return [];
    }
  }

  function write(components) {
    localStorage.setItem(key, JSON.stringify({ components }));
    listeners.forEach(listener => listener(components));
  }

  // CMP-06: provera komponente (pri čuvanju i pri uvozu biblioteke).
  function validate(component) {
    const where = `Komponenta „${component && component.name || '?'}"`;
    if (!component || typeof component !== 'object') throw new Error('Komponenta mora biti objekat.');
    if (!component.id || typeof component.id !== 'string') throw new Error(`${where} nema id.`);
    if (!String(component.name || '').trim()) throw new Error(`${where} nema naziv.`);
    if (!Array.isArray(component.actions) || !component.actions.length) {
      throw new Error(`${where} nema akcija.`);
    }
    if (!Array.isArray(component.params)) throw new Error(`${where}: params mora biti lista.`);

    // Reference smeju da pokazuju samo na akcije iste komponente.
    const T = window.RoleBuilder.Translator;
    component.actions.forEach((action, index) => {
      T.references(action).forEach(ref => {
        if (!Number.isInteger(ref) || ref < 1 || ref > index) {
          throw new Error(`${where}: akcija ${index + 1} pokazuje na akciju van komponente.`);
        }
      });
      // CMP-11: kao IMP-16, akcija koja daje informaciju mora imati returnType.
      if (action.type === 'Dobijanje informacije' && action.returnType === undefined) {
        throw new Error(`${where}: akcija ${index + 1} nema „returnType" (šta akcija vraća); napravi komponentu ponovo.`);
      }
    });

    const names = new Set();
    component.params.forEach(param => {
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(param.name || '')) {
        throw new Error(`${where}: neispravno ime parametra „${param.name}".`);
      }
      if (names.has(param.name)) throw new Error(`${where}: parametar „${param.name}" se ponavlja.`);
      names.add(param.name);
      if (forbiddenFields.includes(param.field)) {
        throw new Error(`${where}: polje ${param.field} ne može biti promenljivo.`);
      }
      const action = component.actions[param.action - 1];
      if (!action || !(param.field in action)) {
        throw new Error(`${where}: parametar „${param.name}" pokazuje na polje koje ne postoji.`);
      }
      // CMP-10: povezano polje prati izvor, pa ne može biti poseban parametar.
      if (action.linkedFields && param.field in action.linkedFields) {
        throw new Error(`${where}: polje ${param.field} u akciji ${param.action} je povezano, pa ne može biti parametar.`);
      }
      if (param.input === 'select') {
        if (!Array.isArray(param.options) || !param.options.length) {
          throw new Error(`${where}: parametar „${param.name}" nema opcije.`);
        }
      } else if (param.input !== 'number') {
        throw new Error(`${where}: parametar „${param.name}" ima nepoznat tip unosa.`);
      } else {
        const bound = value => value === undefined || (Number.isInteger(value) && value >= 0);
        if (!bound(param.min) || !bound(param.max) || (param.max !== undefined && param.max < (param.min ?? 0))) {
          throw new Error(`${where}: parametar „${param.name}" ima neispravan opseg.`);
        }
      }
    });
  }

  function newId() {
    return `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  return {
    forbiddenFields,
    validate,
    newId,

    all: read,

    get(id) {
      return read().find(component => component.id === id) || null;
    },

    add(component) {
      validate(component);
      write([...read().filter(c => c.id !== component.id), component]);
    },

    remove(id) {
      write(read().filter(component => component.id !== id));
    },

    // CMP-07: uvoz dodaje komponente; komponenta sa istim id-jem se zamenjuje.
    // Vraća broj uvezenih komponenti. Ako je bilo koja neispravna, ne uvozi se ništa.
    importData(data) {
      const list = Array.isArray(data) ? data : data && data.components;
      if (!Array.isArray(list)) throw new Error('Fajl biblioteke mora imati listu "components".');
      list.forEach(validate);
      const ids = new Set(list.map(c => c.id));
      write([...read().filter(c => !ids.has(c.id)), ...list]);
      return list.length;
    },

    exportData() {
      return { components: read() };
    },

    onChange(listener) {
      listeners.push(listener);
    }
  };
})();
