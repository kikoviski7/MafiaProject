
// Ucitavanje i popunjavanje konfiguracije uloge iz JSON fajla.
window.RoleBuilder = window.RoleBuilder || {};

window.RoleBuilder.Import = {

  async load(file) {
    const RB = window.RoleBuilder;

    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      // Provera JSON strukture pre menjanja forme.
      this.validate(data);

      // Osnovne informacije.
      document.getElementById('roleName').value = data.name ?? '';

      RB.roleTeam.value = data.team ?? '';
      RB.roleTeam.dispatchEvent(new Event('change'));

      RB.roleCategory.value = data.category ?? '';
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

      // FAZA 3: Generisanje opcija za reference između akcija.
      RB.Actions.updateReferences();

      // Sada opcije targetAction:n postoje i možemo ih postaviti.
      cards.forEach((card, index) => {
        const chooser = card.querySelector('[data-key="chooser"]');
        const importedValue = data.actions[index].chooser;

        if (!chooser || importedValue === undefined) return;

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

      RB.Actions.updateReferences();
      RB.Summary.update();

    } catch (error) {
      alert(`Neuspešno učitavanje JSON fajla: ${error.message}`);
    }
  },


  validate(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('JSON mora predstavljati objekat uloge.');
    }

    if (!Array.isArray(data.actions)) {
      throw new Error('Nedostaje lista akcija.');
    }

    const validTargetTypes = ['chooses', 'none'];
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
