// Prenos stanja uloge izmedju napredne (index.html) i jednostavne (simple.html) stranice.
// Pri prelasku stranica cela uloga (napredni JSON) ide u localStorage, a nova stranica
// je pri ucitavanju preuzima i brise iz localStorage-a.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Storage = {
  key: 'roleBuilder.handoff',

  save(role) {
    localStorage.setItem(this.key, JSON.stringify(role));
  },

  // Vraca sacuvanu ulogu (ili null) i brise je, da osvezavanje stranice ne bi
  // ponovo ucitalo staro stanje preko novih izmena.
  take() {
    const text = localStorage.getItem(this.key);
    localStorage.removeItem(this.key);
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  },

  // Povezuje link za prelazak: pre odlaska sacuva trenutno stanje.
  bindSwitch(link, collect) {
    link.addEventListener('click', event => {
      event.preventDefault();
      try {
        this.save(collect());
      } catch (error) {
        alert(`Stanje nije moglo da se prenese: ${error.message}`);
        return;
      }
      window.location.href = link.href;
    });
  }
};
