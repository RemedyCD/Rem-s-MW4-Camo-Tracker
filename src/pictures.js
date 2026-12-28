const pictures = {
  gun: id => `pics/gun-${id}.webp`,
  load() {},
};

document.head.append(Object.assign(document.createElement('style'), {
  textContent: Object.entries(ART).map(([name, file]) => `i.${name}{background-image:url("pics/${file}.webp")!important}`).join('\n'),
}));
