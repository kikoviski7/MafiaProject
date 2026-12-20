
// Logika za izbor mete i dodatna ogranicenja.
window.RoleBuilder = window.RoleBuilder || {};

window.RoleBuilder.Targets = {

  setup(card) {
    const targetType = card.querySelector('[data-key="targetType"]');
    const fields = card.querySelector('.targetSelectionFields');
    const targetWho = card.querySelector('[data-key="targetWho"]');
    const targetCount = card.querySelector('[data-key="targetCount"]');
    const chooser = card.querySelector('[data-key="chooser"]');
    const targetCountField = card.querySelector('.targetCountField');
    const chooserField = card.querySelector('.chooserField');

    const restriction = card.querySelector('.targetRestrictionField');
    const neighbors = card.querySelector('.neighborFields');

    function syncWho() {
      const value = targetWho.value;

      const needsRestriction =
        value === 'Samo određeni team' ||
        value === 'Samo određeni Character Type';

      const needsNeighbors =
        value === 'Igrače na susednim mestima';

      const isSelf = value === 'Sebe';

      restriction.hidden = !needsRestriction;

      // Kada uloga bira sebe, broj meta i ko bira metu nemaju smisla.
      targetCountField.hidden = isSelf;
      chooserField.hidden = isSelf;

      if (isSelf && chooser.value !== 'Igrač') {
        chooser.value = 'Igrač';
        chooser.dispatchEvent(new Event('change'));
      }
      neighbors.hidden = !needsNeighbors;

      window.RoleBuilder.Targets.syncRestrictionOptions(card);

      if (!needsNeighbors) {
        card.querySelector('[data-key="direction"]').value = 'Levo';
        card.querySelector('[data-key="distance"]').value = '';
      }

      targetCount.min = '1';

      if (isSelf) {
        targetCount.value = '1';
        targetCount.max = '1';
        targetCount.readOnly = true;
      } else {
        targetCount.readOnly = false;

        if (needsNeighbors) {
          targetCount.max = '2';

          if (Number(targetCount.value) > 2) {
            targetCount.value = '2';
          }
        } else {
          targetCount.removeAttribute('max');
        }
      }

      window.RoleBuilder.Targets.syncExceptions(card);
      window.RoleBuilder.Summary.update();
    }

    function syncType() {
      const hasTarget = targetType.value === 'chooses';

      fields.hidden = !hasTarget;

      if (!hasTarget) {
        [
          'targetCount',
          'chooser',
          'targetRestriction',
          'repeatLimit',
          'repeatCooldown',
          'distance'
        ].forEach(key => {
          const element = card.querySelector(`[data-key="${key}"]`);
          if (element) element.value = '';
        });

        targetCount.readOnly = false;
        targetCount.removeAttribute('max');

        card._targetActionCard = null;
      }

      syncWho();
    }

    targetType.addEventListener('change', () => {
      syncType();
      // Naredne akcije nude "Meta je osoba iz akcije #n" samo za akcije koje biraju metu.
      window.RoleBuilder.Actions.updateReferences();
    });
    targetWho.addEventListener('change', syncWho);

    targetCount.addEventListener('input', () => {
      if (
        targetWho.value === 'Igrače na susednim mestima' &&
        Number(targetCount.value) > 2
      ) {
        targetCount.value = '2';
      }

      if (targetWho.value === 'Sebe') {
        targetCount.value = '1';
      }

      window.RoleBuilder.Summary.update();
    });

    chooser.addEventListener('change', () => {
      const value = chooser.value;

      if (value.startsWith('targetAction:')) {
        const actionNumber = Number(value.split(':')[1]);

        const cards = [
          ...window.RoleBuilder.container.querySelectorAll('.action')
        ];

        card._targetActionCard = cards[actionNumber - 1] || null;
      } else {
        card._targetActionCard = null;
      }

      window.RoleBuilder.Targets.syncExceptions(card);
      window.RoleBuilder.Summary.update();
    });

    syncType();
  },

  // OPT-06: ograničenje je izbor, ne slobodan tekst; opcije zavise od targetWho.
  restrictionOptions: {
    'Samo određeni team': ['Good', 'Evil'],
    'Samo određeni Character Type': ['Townsfolk', 'Outsider', 'Minion', 'Demon']
  },

  syncRestrictionOptions(card) {
    const who = card.querySelector('[data-key="targetWho"]').value;
    const select = card.querySelector('[data-key="targetRestriction"]');
    const previous = select.value;
    const options = this.restrictionOptions[who] || [];
    select.innerHTML = '';
    select.appendChild(new Option(options.length ? 'Izaberi' : '', ''));
    options.forEach(value => select.appendChild(new Option(value, value)));
    select.value = options.includes(previous) ? previous : '';
  },

  // VIS-16: izuzeci postoje samo uz izbore iz grupe igrača; ne uz "Sebe" i susede,
  // i ne kad je meta već određena referencom "Meta je osoba iz akcije #n".
  // Skriveni izuzeci se poništavaju.
  exceptionTargets: ['Sve', 'Žive', 'Mrtve', 'Samo određeni team', 'Samo određeni Character Type'],

  syncExceptions(card) {
    const field = card.querySelector('.targetExceptionsField');
    const who = card.querySelector('[data-key="targetWho"]').value;
    const chooser = card.querySelector('[data-key="chooser"]').value;
    field.hidden = !this.exceptionTargets.includes(who) || chooser.startsWith('targetAction:');
    if (field.hidden) {
      field.querySelectorAll('.targetException').forEach(box => { box.checked = false; });
    }
  },

  // Izuzeci u JSON obliku: "self" i "targetAction:n", redom kako stoje u formi.
  readExceptions(card) {
    return [...card.querySelectorAll('.targetException:checked')].map(box => box.value);
  },
};
