
// Ucitavanje i popunjavanje konfiguracije uloge iz JSON fajla.
window.RoleBuilder = window.RoleBuilder || {};

window.RoleBuilder.Import = {

  async load(file) {
    if (!file) return;

    try {
      const text = await file.text();
      this.apply(JSON.parse(text));
    } catch (error) {
      alert(`Neuspešno učitavanje JSON fajla: ${error.message}`);
    }
  },


  // Popunjava naprednu formu iz objekta uloge. Baca grešku ako uloga nije ispravna.
  apply(data) {
    const RB = window.RoleBuilder;

    // Provera JSON strukture pre menjanja forme.
    this.validate(data);

    // Osnovne informacije.
    document.getElementById('roleName').value = data.name ?? '';

    RB.roleTeam.value = data.team ?? '';
    RB.roleTeam.dispatchEvent(new Event('change'));

    RB.roleCharacterType.value = data.characterType ?? '';
    document.getElementById('winCondition').value = data.winCondition ?? '';

    // Istovremeno korišćenje akcija.
    const simultaneous = RB.form.querySelectorAll('[name="simultaneous"]');

    simultaneous.forEach(radio => {
      radio.checked = radio.value === (data.simultaneous ?? 'no');
    });

    // Uklanjanje postojećih akcija.
    RB.container.innerHTML = '';

    // FAZA 1: Kreiranje svih kartica.
    data.actions.forEach(() => {
      RB.Actions.add();
    });

    const cards = [...RB.container.querySelectorAll('.action')];

    // FAZA 2: Popunjavanje polja, osim referenci na druge akcije.
    cards.forEach((card, index) => {
      const actionData = data.actions[index];

      // Opcije za targetRestriction zavise od targetWho (OPT-06), pa targetWho ide prvi.
      if (actionData.targetWho !== undefined) {
        const who = card.querySelector('[data-key="targetWho"]');
        who.value = actionData.targetWho;
        who.dispatchEvent(new Event('change'));
      }
      // Opcije za returnType, countWhat i infoScopeKind zavise od infoType (OPT-10 – OPT-12).
      if (actionData.infoType !== undefined) {
        card.querySelector('[data-key="infoType"]').value = actionData.infoType;
        card._syncReturn();
      }

      Object.entries(actionData).forEach(([key, value]) => {
        if (key === 'chooser') return;
        if (key === 'triggerEvent' && String(value).startsWith('actionFinished:')) return;
        // Reference na akcije iznad se upisuju posle updateReferences (IMP-12).
        if (key === 'triggerSubject' || key === 'changeRole') return;

        const element = card.querySelector(`[data-key="${key}"]`);

        if (!element) return;

        if (element.type === 'checkbox') {
          element.checked = Boolean(value);
        } else {
          element.value = value;
        }
      });
    });

    // Sinhronizacija vidljivosti i zavisnih polja.
    cards.forEach(card => {
      card.querySelectorAll('[data-key]').forEach(element => {
        element.dispatchEvent(new Event('change'));
      });
    });

    // IMP-10: vrednosti koje padajući meni ne nudi (npr. stari slobodan tekst) se ne prihvataju.
    cards.forEach((card, index) => {
      ['targetRestriction', 'triggerTargetCharacterType', 'neighborRange', 'infoType', 'returnType', 'countWhat',
        'boolRule', 'infoScopeKind', 'infoScopeTeam', 'effectDuration', 'effectDurationPhases'].forEach(key => {
        const value = data.actions[index][key];
        const element = card.querySelector(`[data-key="${key}"]`);
        if (value === undefined || value === '' || element.closest('[hidden]')) return;
        if (element.value !== String(value)) {
          throw new Error(`Akcija ${index + 1}: „${value}" nije ponuđena vrednost za ${key}.`);
        }
      });
    });

    // IMP-15: Character Type-ovi koje informacija broji (VIS-24); forma ih prihvata samo ako su prikazani (VAL-15).
    cards.forEach((card, index) => {
      (data.actions[index].infoScopeCharacterTypes || []).forEach(value => {
        const box = [...card.querySelectorAll('.infoScopeCharacterType')].find(b => b.value === value);
        if (!box || box.closest('[hidden]') || box.disabled) {
          throw new Error(`Akcija ${index + 1}: Character Type „${value}" ne može biti izabran (najviše 3, uz „Character Type").`);
        }
        box.checked = true;
        card._syncInfoScope();
      });
    });

    // FAZA 3: Generisanje opcija za reference između akcija.
    RB.Actions.updateReferences();

    // Sada opcije targetAction:n postoje i možemo ih postaviti.
    cards.forEach((card, index) => {
      const chooser = card.querySelector('[data-key="chooser"]');
      const importedValue = data.actions[index].chooser;

      if (!chooser || importedValue === undefined) return;

      // IMP-11: "Ko bira metu?" ne postoji uz "Sebe" i kad su mete određene (VIS-11, VIS-19).
      if (chooser.closest('[hidden]')) {
        if (importedValue === 'Igrač') return;
        throw new Error(
          `Akcija ${index + 1}: „Ko bira metu?" (${importedValue}) ne postoji kad uloga bira sebe ` +
          'ili kad su mete određene (bira sve igrače u dometu suseda).'
        );
      }

      chooser.value = importedValue;
      chooser.dispatchEvent(new Event('change'));

      // Provera da li je vrednost zaista prihvaćena.
      if (chooser.value !== importedValue) {
        throw new Error(
          `Neispravna referenca u akciji ${index + 1}.`
        );
      }
    });

    // Trigger event "Kada se završila akcija #n".
    cards.forEach((card, index) => {
      const triggerEvent = card.querySelector('[data-key="triggerEvent"]');
      const importedValue = data.actions[index].triggerEvent;

      if (!triggerEvent || !String(importedValue || '').startsWith('actionFinished:')) return;

      triggerEvent.value = importedValue;
      triggerEvent.dispatchEvent(new Event('change'));

      if (triggerEvent.value !== importedValue) {
        throw new Error(
          `Neispravna trigger referenca u akciji ${index + 1}.`
        );
      }
    });

    // IMP-12: "Na čiju metu se odnosi trigger?" i "U koju ulogu se menja meta?".
    // Opcije "... iz akcije #n" postoje tek posle updateReferences; vrednost koju forma
    // ne nudi (ili polje koje nije prikazano) prekida uvoz.
    cards.forEach((card, index) => {
      [['triggerSubject', 'self'], ['changeRole', '']].forEach(([key, empty]) => {
        const value = data.actions[index][key];
        if (value === undefined || value === empty) return;
        const element = card.querySelector(`[data-key="${key}"]`);
        if (element.closest('[hidden]')) {
          throw new Error(`Akcija ${index + 1}: polje ${key} ne postoji uz ova podešavanja.`);
        }
        element.value = value;
        element.dispatchEvent(new Event('change'));
        if (element.value !== String(value)) {
          throw new Error(`Akcija ${index + 1}: „${value}" nije ponuđena vrednost za ${key}.`);
        }
      });
      // changeRoleName je obrisan dok changeRole nije bio postavljen (VIS-22).
      const roleName = data.actions[index].changeRoleName;
      if (roleName !== undefined) {
        const element = card.querySelector('[data-key="changeRoleName"]');
        if (element.closest('[hidden]')) {
          throw new Error(`Akcija ${index + 1}: changeRoleName postoji samo uz „Određena uloga".`);
        }
        element.value = roleName;
      }
    });

    // Izuzeci: opcije "Meta iz akcije #n" postoje tek posle updateReferences.
    // Štikla koju forma ne nudi (skrivena ili onemogućena, VIS-16 / VAL-07 / VAL-08) prekida uvoz.
    cards.forEach((card, index) => {
      const actionData = data.actions[index];
      const imported = actionData.targetExceptions || [];
      imported.forEach(value => {
        const box = [...card.querySelectorAll('.targetException')].find(b => b.value === value);
        if (!box || box.closest('[hidden]') || box.disabled) {
          throw new Error(`Neispravan izuzetak „${value}" u akciji ${index + 1}.`);
        }
        box.checked = true;
        RB.Targets.syncExceptions(card);
      });

      // Vrednosti izuzetaka (VIS-17) su obrisane dok štikle nisu bile štiklirane, pa se upisuju sada.
      const keys = Object.values(RB.Targets.exceptionFields).flatMap(([, defaults]) => Object.keys(defaults))
        .filter(key => actionData[key] !== undefined);
      const write = (element, value) => {
        if (element.type === 'checkbox') element.checked = Boolean(value);
        else element.value = value;
      };
      const read = element => (element.type === 'checkbox' ? element.checked : element.value);
      keys.forEach(key => {
        const element = card.querySelector(`[data-key="${key}"]`);
        if (element.closest('[hidden]')) {
          throw new Error(`Akcija ${index + 1}: polje ${key} ne postoji uz ova podešavanja izuzetaka (VIS-17, VIS-18).`);
        }
        write(element, actionData[key]);
      });
      RB.Targets.syncExceptions(card);
      // IMP-10 / VAL-09: forma prihvata samo ponuđene vrednosti i dozvoljenu udaljenost.
      keys.forEach(key => {
        const element = card.querySelector(`[data-key="${key}"]`);
        const value = actionData[key];
        if (String(read(element)) !== String(element.type === 'checkbox' ? Boolean(value) : value)) {
          throw new Error(`Akcija ${index + 1}: „${value}" nije dozvoljena vrednost za ${key}.`);
        }
      });
    });

    RB.Actions.updateReferences();

    // IMP-13: povezana polja se vezuju tek kad su sve vrednosti upisane.
    cards.forEach((card, index) => {
      Object.entries(data.actions[index].linkedFields || {}).forEach(([key, number]) => {
        RB.Links.link(card, key, number);
      });
    });

    RB.Summary.update();
  },


  validate(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('JSON mora predstavljati objekat uloge.');
    }

    if (!Array.isArray(data.actions)) {
      throw new Error('Nedostaje lista akcija.');
    }

    const validTargetTypes = ['chooses', 'none'];
    const validTargetWho = [
      'Sve', 'Sebe', 'Samo određeni team', 'Samo određeni Character Type',
      'Žive', 'Mrtve', 'Igrače na susednim mestima'
    ];
    const validActionModes = ['active', 'passive'];

    data.actions.forEach((action, index) => {
      if (!action || typeof action !== 'object' || Array.isArray(action)) {
        throw new Error(`Akcija ${index + 1} nije validna.`);
      }

      if (
        action.targetType !== undefined &&
        !validTargetTypes.includes(action.targetType)
      ) {
        throw new Error(`Akcija ${index + 1} ima nepoznat tip biranja mete.`);
      }

      // Provera reference na prethodnu akciju.
      if (
        action.chooser &&
        action.chooser.startsWith('targetAction:')
      ) {
        const referencedActionNumber = Number(
          action.chooser.split(':')[1]
        );

        if (
          !Number.isInteger(referencedActionNumber) ||
          referencedActionNumber < 1 ||
          referencedActionNumber > index
        ) {
          throw new Error(
            `Akcija ${index + 1} ima neispravnu referencu na drugu akciju.`
          );
        }

        const referencedAction = data.actions[referencedActionNumber - 1];

        if (referencedAction.targetType !== 'chooses') {
          throw new Error(
            `Akcija ${index + 1} referencira akciju koja ne bira metu.`
          );
        }
      }

      // Provera reference "Kada se završila akcija #n".
      if (
        typeof action.triggerEvent === 'string' &&
        action.triggerEvent.startsWith('actionFinished:')
      ) {
        const referencedActionNumber = Number(
          action.triggerEvent.split(':')[1]
        );

        if (
          !Number.isInteger(referencedActionNumber) ||
          referencedActionNumber < 1 ||
          referencedActionNumber > index
        ) {
          throw new Error(
            `Akcija ${index + 1} ima neispravan trigger na drugu akciju.`
          );
        }
      }

      // IMP-09: samo opcije koje forma nudi (stari zapisi se prevode alatom iz migrations/).
      if (action.targetWho !== undefined && !validTargetWho.includes(action.targetWho)) {
        throw new Error(
          `Akcija ${index + 1} ima nepoznatu opciju „${action.targetWho}" za izbor mete. ` +
          'Ako je fajl u starom zapisu, prevedi ga sa migrations/migrate.js.'
        );
      }

      // IMP-08: izuzeci su lista vrsta izuzetaka i "targetAction:n" (akcija iznad koja bira metu).
      if (action.targetExceptions !== undefined) {
        if (!Array.isArray(action.targetExceptions)) {
          throw new Error(`Akcija ${index + 1}: izuzeci moraju biti lista.`);
        }
        action.targetExceptions.forEach(value => {
          if (['self', 'alive', 'dead', 'neighbors', 'team', 'characterType'].includes(value)) return;
          const match = /^targetAction:(\d+)$/.exec(String(value));
          const number = match ? Number(match[1]) : NaN;
          if (!match || number < 1 || number > index) {
            throw new Error(`Akcija ${index + 1} ima neispravan izuzetak „${value}".`);
          }
          if (data.actions[number - 1].targetType !== 'chooses') {
            throw new Error(`Akcija ${index + 1} ima izuzetak za akciju koja ne bira metu.`);
          }
        });
      }

      // IMP-14: stari slobodan tekst „infoScope" je zamenjen sa infoScopeKind / infoScopeTeam / infoScopeCharacterTypes.
      if (action.infoScope !== undefined) {
        const value = String(action.infoScope);
        throw new Error(['Good', 'Evil'].includes(value)
          ? `Akcija ${index + 1} ima staro polje „infoScope" („${value}"). Prevedi fajl sa migrations/migrate.js.`
          : `Akcija ${index + 1} ima staro polje „infoScope" („${value}"), koje migrations/migrate.js ne prevodi ` +
            '(samo Good i Evil). Zameni ga ručno: "infoScopeKind": "team" + "infoScopeTeam", ili ' +
            '"infoScopeKind": "characterType" + "infoScopeCharacterTypes": [...].'
        );
      }
      // IMP-16: akcija koja daje informaciju mora da kaže šta vraća; stari zapisi se prevode alatom.
      if (action.type === 'Dobijanje informacije' && action.returnType === undefined) {
        throw new Error(
          `Akcija ${index + 1} nema polje „returnType" (šta akcija vraća). ` +
          'Ako je fajl u starom zapisu, prevedi ga sa migrations/migrate.js.'
        );
      }
      if (action.infoScopeCharacterTypes !== undefined && !Array.isArray(action.infoScopeCharacterTypes)) {
        throw new Error(`Akcija ${index + 1}: infoScopeCharacterTypes mora biti lista.`);
      }

      // IMP-12: "Meta iz akcije #n" / "Uloga mete iz akcije #n" pokazuju na akciju iznad koja bira metu.
      [['triggerSubject', 'targetAction:'], ['changeRole', 'targetRole:']].forEach(([key, prefix]) => {
        const value = String(action[key] ?? '');
        if (!value.startsWith(prefix)) return;
        const number = Number(value.slice(prefix.length));
        if (!Number.isInteger(number) || number < 1 || number > index) {
          throw new Error(`Akcija ${index + 1} ima neispravnu referencu „${value}" u polju ${key}.`);
        }
        if (data.actions[number - 1].targetType !== 'chooses') {
          throw new Error(`Akcija ${index + 1}: ${key} pokazuje na akciju koja ne bira metu.`);
        }
      });

      // IMP-13: linkedFields je { polje: redni broj akcije iznad }.
      if (action.linkedFields !== undefined) {
        const linked = action.linkedFields;
        if (!linked || typeof linked !== 'object' || Array.isArray(linked)) {
          throw new Error(`Akcija ${index + 1}: linkedFields mora biti objekat.`);
        }
        Object.entries(linked).forEach(([key, number]) => {
          if (!window.RoleBuilder.Links.fields.includes(key)) {
            throw new Error(`Akcija ${index + 1}: polje ${key} ne može biti povezano.`);
          }
          if (!Number.isInteger(number) || number < 1 || number > index) {
            throw new Error(`Akcija ${index + 1}: polje ${key} mora biti povezano sa akcijom iznad.`);
          }
        });
      }

      if (
        action.actionMode !== undefined &&
        !validActionModes.includes(action.actionMode)
      ) {
        throw new Error(
          `Akcija ${index + 1} ima nepoznat tip aktivacije.`
        );
      }

    });
  }
};
