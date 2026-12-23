// Ulazna tacka aplikacije: povezivanje forme i inicijalizacija modula.
window.RoleBuilder = window.RoleBuilder || {};
(() => {
  const RB = window.RoleBuilder;
  RB.form = document.getElementById('roleForm');
  RB.container = document.getElementById('actionsContainer');
  RB.template = document.getElementById('actionTemplate');
  RB.roleTeam = document.getElementById('roleTeam');
  RB.roleCharacterType = document.getElementById('roleCharacterType');

  const characterTypesByTeam = { Good: ['Townsfolk', 'Outsider'], Evil: ['Demon', 'Minion'] };
  function syncCharacterTypes() {
    const selectedTeam = RB.roleTeam.value;
    const previousCharacterType = RB.roleCharacterType.value;
    RB.roleCharacterType.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = selectedTeam ? 'Izaberi Character Type' : 'Prvo izaberi tim';
    RB.roleCharacterType.appendChild(placeholder);
    (characterTypesByTeam[selectedTeam] || []).forEach(characterType => {
      const option = document.createElement('option'); option.value = characterType; option.textContent = characterType;
      RB.roleCharacterType.appendChild(option);
    });
    if ((characterTypesByTeam[selectedTeam] || []).includes(previousCharacterType)) RB.roleCharacterType.value = previousCharacterType;
    RB.Summary.update();
  }

  RB.roleTeam.addEventListener('change', syncCharacterTypes);
  document.getElementById('addAction').addEventListener('click', () => RB.Actions.add());
  document.getElementById('downloadJson').addEventListener('click', () => RB.Export.download());
  RB.form.addEventListener('input', () => RB.Summary.update());
  RB.form.addEventListener('change', () => RB.Summary.update());
  // VAL-12: promena polja u nekoj akciji se prenosi na povezana polja ispod.
  RB.container.addEventListener('change', () => RB.Links.sync());
  RB.form.addEventListener('reset', () => {
    setTimeout(() => {
      RB.container.innerHTML = '';
      syncCharacterTypes();
      RB.Actions.add();
      RB.Summary.update();
    }, 0);
  });

  syncCharacterTypes();
  RB.Actions.add();
  RB.Summary.update();
  RB.Components.init();

  document.getElementById('importJson').addEventListener('click', () => {
  document.getElementById('importJsonFile').click();
});

document.getElementById('importJsonFile').addEventListener('change', async event => {
  const file = event.target.files[0];

  if (file) {
    await window.RoleBuilder.Import.load(file);
  }

  event.target.value = '';
});

  // NAV-01 / NAV-02: prelazak na jednostavnu stranicu i preuzimanje stanja sa nje.
  RB.Storage.bindSwitch(document.getElementById('switchMode'), () => RB.Export.collect());

  const handoff = RB.Storage.take();
  if (handoff) {
    try {
      RB.Import.apply(handoff);
    } catch (error) {
      alert(`Uloga sa jednostavne stranice nije mogla da se učita: ${error.message}`);
    }
  }
})();
