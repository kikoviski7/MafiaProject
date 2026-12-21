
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

      // Kada uloga bira sebe, broj meta nema smisla (VIS-11); "Ko bira metu?" se sinhronizuje
      // u syncChooser (VIS-11, VIS-19).
      targetCountField.hidden = isSelf;
      neighbors.hidden = !needsNeighbors;

      window.RoleBuilder.Targets.syncRestrictionOptions(card);

      if (!needsNeighbors) {
        card.querySelector('[data-key="direction"]').value = 'Levo';
        card.querySelector('[data-key="distance"]').value = '';
        card.querySelector('[data-key="neighborRange"]').selectedIndex = 0;
        card.querySelector('[data-key="neighborAliveOnly"]').checked = false;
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

        card.querySelectorAll('.targetException').forEach(box => { box.checked = false; });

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

    // Domet suseda menja dozvoljene izuzetke (VAL-07, VAL-09) i broj meta (VAL-02).
    [
      'direction', 'distance', 'neighborRange', 'neighborAliveOnly',
      'exceptNeighborDistance', 'exceptNeighborRange'
    ].forEach(key => {
      const element = card.querySelector(`[data-key="${key}"]`);
      const sync = () => window.RoleBuilder.Targets.syncExceptions(card);
      element.addEventListener('input', sync);
      element.addEventListener('change', sync);
    });

    targetCount.addEventListener('input', () => {
      window.RoleBuilder.Targets.syncCountLimit(card);
      window.RoleBuilder.Summary.update();
    });

    // Štikle izuzetaka se dodaju i brišu (OPT-05), pa se sluša ceo spisak.
    card.querySelector('.targetExceptions').addEventListener('change', () => {
      window.RoleBuilder.Targets.syncExceptions(card);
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

  field(card, key) {
    return card.querySelector(`[data-key="${key}"]`);
  },

  isNeighbors(card) {
    return this.field(card, 'targetWho').value === 'Igrače na susednim mestima';
  },

  // Broj igrača u dometu: (2 za "Oba smera", inače 1) × (udaljenost za "do te udaljenosti", inače 1).
  // Prazna udaljenost se računa kao 1.
  reach(sides, distance, upTo) {
    return sides * (upTo ? (Number(distance) || 1) : 1);
  },

  // VAL-02: koliko igrača je u dometu suseda; null kad nije "Igrače na susednim mestima".
  // Izuzeti susedi (VIS-18) se oduzimaju; ostali izuzeci ne smanjuju granicu.
  neighborCount(card) {
    if (!this.isNeighbors(card)) return null;
    const sides = this.field(card, 'direction').value === 'Oba smera' ? 2 : 1;
    let count = this.reach(sides, this.field(card, 'distance').value,
      this.field(card, 'neighborRange').selectedIndex === 0);
    const box = card.querySelector('.targetException[value="neighbors"]');
    if (box.checked) {
      count -= this.reach(sides, this.field(card, 'exceptNeighborDistance').value,
        this.field(card, 'exceptNeighborRange').selectedIndex === 0);
    }
    return Math.max(count, 1);
  },

  // VAL-11: broj meta je ceo broj od 0 do 15.
  maxTargets: 15,

  // VAL-01 / VAL-02 / VAL-11: "Sebe" = tačno 1 meta; susedi = najviše onoliko koliko ih ima u dometu;
  // inače 0–15.
  syncCountLimit(card) {
    const targetCount = this.field(card, 'targetCount');
    targetCount.min = '0';

    if (this.field(card, 'targetWho').value === 'Sebe') {
      targetCount.value = '1';
      targetCount.max = '1';
      targetCount.readOnly = true;
    } else {
      targetCount.readOnly = false;
      const max = Math.min(this.neighborCount(card) || this.maxTargets, this.maxTargets);
      targetCount.max = String(max);
      if (targetCount.value !== '') {
        const value = Math.trunc(Number(targetCount.value));
        targetCount.value = String(Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0);
      }
    }

    this.syncChooser(card);
  },

  // VIS-19: mete su određene (nema izbora) kad uloga bira sve igrače u dometu suseda,
  // npr. Empath: oba smera, 1 mesto, tačno 2 mete.
  targetsForced(card) {
    const count = this.field(card, 'targetCount').value;
    return this.isNeighbors(card) && count !== '' && Number(count) === this.neighborCount(card);
  },

  // VIS-11 / VIS-19 / VAL-03: uz "Sebe" i uz određene mete "Ko bira metu?" se ne prikazuje
  // i vraća se na "Igrač" (ne izvozi se, EXP-01).
  syncChooser(card) {
    const chooser = this.field(card, 'chooser');
    const hide = this.field(card, 'targetWho').value === 'Sebe' || this.targetsForced(card);
    card.querySelector('.chooserField').hidden = hide;
    if (hide && chooser.value !== 'Igrač') {
      chooser.value = 'Igrač';
      chooser.dispatchEvent(new Event('change'));
    }
  },

  // VIS-16 / VAL-07: koji izuzeci imaju smisla uz koji tip biranja.
  // Izuzetak iste vrste kao tip biranja je suvišan ili prazan (npr. "Žive" sem "Mrtvih");
  // uz "Sebe" imaju smisla team i Character Type (bira sebe samo dok je Good / dok nije Demon);
  // susedi nikad ne uključuju samu ulogu, pa "Sebe" tu nije ponuđeno.
  // Susedi sem suseda ("bira na 2 do 3 mesta od sebe") imaju dodatne uslove (VAL-09).
  allowedExceptions: {
    'Sve': ['self', 'alive', 'dead', 'neighbors', 'team', 'characterType', 'targetAction'],
    'Sebe': ['team', 'characterType'],
    'Samo određeni team': ['self', 'alive', 'dead', 'neighbors', 'characterType', 'targetAction'],
    'Samo određeni Character Type': ['self', 'alive', 'dead', 'neighbors', 'team', 'targetAction'],
    'Žive': ['self', 'neighbors', 'team', 'characterType', 'targetAction'],
    'Mrtve': ['self', 'neighbors', 'team', 'characterType', 'targetAction'],
    'Igrače na susednim mestima': ['alive', 'dead', 'neighbors', 'team', 'characterType', 'targetAction']
  },

  // VIS-17: polja sa vrednošću izuzetka, i njihove podrazumevane vrednosti.
  exceptionFields: {
    team: ['.exceptTeamField', { exceptTeam: '' }],
    characterType: ['.exceptCharacterTypeField', { exceptCharacterType: '' }],
    neighbors: ['.exceptNeighborFields', {
      exceptNeighborDirection: 'Levo', exceptNeighborDistance: '',
      exceptNeighborRange: 'Bilo koga do te udaljenosti', exceptNeighborAliveOnly: false
    }]
  },

  reset(card, defaults) {
    Object.entries(defaults).forEach(([key, initial]) => {
      const element = this.field(card, key);
      if (element.type === 'checkbox') element.checked = initial;
      else element.value = initial;
    });
  },

  exceptionKind(value) {
    return value.startsWith('targetAction:') ? 'targetAction' : value;
  },

  // Izuzeci se ne prikazuju kad je meta već određena referencom "Meta je osoba iz akcije #n".
  // Nedozvoljene štikle ostaju vidljive, ali onemogućene i poništene.
  syncExceptions(card) {
    const field = card.querySelector('.targetExceptionsField');
    const who = this.field(card, 'targetWho').value;
    const chooser = this.field(card, 'chooser').value;
    const allowed = chooser.startsWith('targetAction:') ? [] : (this.allowedExceptions[who] || []);
    field.hidden = !allowed.length;

    const boxes = [...field.querySelectorAll('.targetException')];
    const byValue = value => boxes.find(box => box.value === value);

    const neighbors = this.isNeighbors(card);
    const baseDistance = Number(this.field(card, 'distance').value) || 1;
    const baseUpTo = this.field(card, 'neighborRange').selectedIndex === 0;
    const aliveOnly = neighbors && this.field(card, 'neighborAliveOnly').checked;

    boxes.forEach(box => {
      let enabled = allowed.includes(this.exceptionKind(box.value));
      // VAL-08: "Žive" i "Mrtve" se međusobno isključuju.
      if (box.value === 'alive' && byValue('dead').checked) enabled = false;
      if (box.value === 'dead' && byValue('alive').checked) enabled = false;
      // VAL-10: kad se susedi broje samo preko živih, meta je uvek živa.
      if ((box.value === 'alive' || box.value === 'dead') && aliveOnly) enabled = false;
      // VAL-09: susedi sem suseda imaju smisla samo kad biranje pokriva više od jednog mesta.
      if (box.value === 'neighbors' && neighbors && !(baseUpTo && baseDistance >= 2)) enabled = false;
      box.disabled = !enabled;
      if (!enabled) box.checked = false;
      box.closest('label').classList.toggle('disabled', !enabled);
    });

    Object.entries(this.exceptionFields).forEach(([value, [selector, defaults]]) => {
      const group = card.querySelector(selector);
      group.hidden = !byValue(value).checked;
      if (group.hidden) this.reset(card, defaults);
    });

    // VIS-18 / VAL-09: susedi sem suseda nasleđuju pravac i računanje udaljenosti,
    // a izuzeta udaljenost mora biti manja od udaljenosti biranja.
    const inherit = neighbors && byValue('neighbors').checked;
    card.querySelector('.exceptNeighborDirectionField').hidden = inherit;
    card.querySelector('.exceptNeighborAliveOnlyField').hidden = inherit;
    card.querySelector('.exceptNeighborInheritHint').hidden = !inherit;
    const exceptDistance = this.field(card, 'exceptNeighborDistance');
    if (inherit) {
      this.reset(card, { exceptNeighborDirection: 'Levo', exceptNeighborAliveOnly: false });
      exceptDistance.max = String(baseDistance - 1);
      if (Number(exceptDistance.value) > baseDistance - 1) exceptDistance.value = String(baseDistance - 1);
    } else {
      exceptDistance.removeAttribute('max');
    }

    this.syncCountLimit(card);
  },

  // Izuzeci u JSON obliku, redom kako stoje u formi (IMP-08 nabraja dozvoljene vrednosti).
  readExceptions(card) {
    return [...card.querySelectorAll('.targetException:checked')].map(box => box.value);
  },

  exceptionLabels: {
    self: 'Sebe', alive: 'Žive', dead: 'Mrtve', neighbors: 'Igrače na susednim mestima',
    team: 'Određeni team', characterType: 'Određeni Character Type'
  },
};
