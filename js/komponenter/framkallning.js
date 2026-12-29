// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
const ANDEL = 0.25;

function starta(el) {
  const ytor = [...el.querySelectorAll('[data-raster="beraknad"]')];
  if (!ytor.length || !('IntersectionObserver' in window)) return () => {};
  el.dataset.framkallning = '';
  const vakt = new IntersectionObserver((poster) => {
    poster.filter((post) => post.isIntersecting).forEach(({ target }) => {
      target.dataset.framkallad = '';
      vakt.unobserve(target);
    });
  }, { threshold: ANDEL });
  ytor.forEach((yta) => vakt.observe(yta));

  return () => {
    vakt.disconnect();
    delete el.dataset.framkallning;
    ytor.forEach((yta) => delete yta.dataset.framkallad);
  };
}

export default { namn: 'framkallning', starta };
