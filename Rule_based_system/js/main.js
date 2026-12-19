// Ulazna tacka aplikacije: povezivanje forme i inicijalizacija modula.
window.RoleBuilder = window.RoleBuilder || {};
(() => {
  const RB = window.RoleBuilder;
  RB.form = document.getElementById('roleForm');
  RB.container = document.getElementById('actionsContainer');
  RB.template = document.getElementById('actionTemplate');
  RB.roleTeam = document.getElementById('roleTeam');
  RB.roleCategory = document.getElementById('roleCategory');

  const categoriesByTeam = { Good: ['Townsfolk', 'Outsider'], Evil: ['Demon', 'Minion'] };
  function syncCategories() {
    const selectedTeam = RB.roleTeam.value;
    const previousCategory = RB.roleCategory.value;
    RB.roleCategory.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = selectedTeam ? 'Izaberi kategoriju' : 'Prvo izaberi tim';
    RB.roleCategory.appendChild(placeholder);
    (categoriesByTeam[selectedTeam] || []).forEach(category => {
      const option = document.createElement('option'); option.value = category; option.textContent = category;
      RB.roleCategory.appendChild(option);
    });
    if ((categoriesByTeam[selectedTeam] || []).includes(previousCategory)) RB.roleCategory.value = previousCategory;
    RB.Summary.update();
  }

  RB.roleTeam.addEventListener('change', syncCategories);
  document.getElementById('addAction').addEventListener('click', () => RB.Actions.add());
  document.getElementById('downloadJson').addEventListener('click', () => RB.Export.download());
  RB.form.addEventListener('input', () => RB.Summary.update());
  RB.form.addEventListener('change', () => RB.Summary.update());
  RB.form.addEventListener('reset', () => {
    setTimeout(() => {
      RB.container.innerHTML = '';
      syncCategories();
      RB.Actions.add();
      RB.Summary.update();
    }, 0);
  });

  syncCategories();
  RB.Actions.add();
  RB.Summary.update();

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
