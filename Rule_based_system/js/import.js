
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

    document.getElementById('buffs').value = data.buffs ?? '';
    document.getElementById('debuffs').value = data.debuffs ?? '';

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

      Object.entries(actionData).forEach(([key, value]) => {
        if (key === 'chooser') return;
        if (key === 'triggerEvent' && String(value).startsWith('actionFinished:')) return;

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
      ['targetRestriction', 'triggerTargetCharacterType', 'neighborRange'].forEach(key => {
        const value = data.actions[index][key];
        const element = card.querySelector(`[data-key="${key}"]`);
        if (value === undefined || value === '' || element.closest('[hidden]')) return;
        if (element.value !== String(value)) {
          throw new Error(`Akcija ${index + 1}: „${value}" nije ponuđena vrednost za ${key}.`);
        }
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
