// Formiranje i preuzimanje JSON konfiguracije uloge.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Export = {
  // Cita naprednu formu (index.html) u objekat uloge.
  collect() {
    const RB = window.RoleBuilder;
    const data = {
      name: document.getElementById('roleName').value,
      team: RB.roleTeam.value,
      characterType: RB.roleCharacterType.value,
      winCondition: document.getElementById('winCondition').value,
      actions: [...RB.container.querySelectorAll('.action')].map(card => RB.Actions.read(card)),
      buffs: document.getElementById('buffs').value,
      debuffs: document.getElementById('debuffs').value
    };
    if (RB.Actions.getNonTrigger().length > 1) {
      data.simultaneous = RB.form.querySelector('[name="simultaneous"]:checked')?.value || 'no';
    }
    return data;
  },

  download() {
    this.save(this.collect());
  },

  // Preuzima dati objekat uloge kao .json fajl (koriste obe stranice).
  save(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (data.name || 'role').trim().replace(/[^a-z0-9-_]+/gi, '_') + '.json';
    link.click();
    URL.revokeObjectURL(url);
  }
};
