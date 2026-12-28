/* Talks to the Android side. */
const Bridge = { load: () => Phone.load(), save: s => Phone.save(s), build: () => Phone.build(), scan: () => Phone.scan(), label: () => Phone.label(), lookup: c => Phone.lookup(c), export: s => Phone.exportCopy(s), import: () => Phone.importCopy(), update: () => Phone.update(), theme: d => Phone.theme(d), awake: on => Phone.awake(on), link: u => Phone.link(u) };
