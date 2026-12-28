// A soft fade between pages and a small link back. Used by every page in this repo.
{
  const me = document.currentScript, root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const css = document.createElement('style');
  css.textContent = `
    .way-veil{position:fixed;inset:0;z-index:2147483646;background:#221e1e;pointer-events:none;opacity:0;transition:opacity .28s ease}
    .way-veil.shut{opacity:1}
    .way-veil.open{transition:opacity .8s cubic-bezier(.22,1,.36,1)}
    .way-back{position:fixed;z-index:2147483645;left:clamp(16px,2.4vw,34px);top:78px;display:inline-flex;align-items:center;gap:9px;min-height:44px;padding:0 18px 0 15px;border-radius:22px;background:#221e1ecc;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff!important;font:400 15px/1 Inter,"Helvetica Neue",Arial,sans-serif;letter-spacing:0;text-decoration:none!important;transition:opacity .4s,transform .5s cubic-bezier(.22,1,.36,1)}
    .way-back.mid{top:auto;bottom:22px;left:50%;translate:-50% 0}
    .way-back.low{top:auto;bottom:84px}
    .way-back.under{top:132px}
    @media(max-width:620px){.way-back.mid{bottom:auto;top:46%;left:auto;right:16px;translate:none}.way-back.up{top:78px;bottom:auto}}
    .way-back i{font-style:normal;transition:transform .5s cubic-bezier(.22,1,.36,1)}
    .way-back:hover i{transform:translateX(-4px)}
    .way-back:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .way-back.away:not(:focus-visible){opacity:0;transform:translateY(-14px);pointer-events:none}
    @media(prefers-reduced-motion:reduce){.way-veil,.way-back,.way-back i{transition:none!important}}`;
  document.head.append(css);

  const veil = document.createElement('div');
  veil.className = 'way-veil' + (calm.matches ? '' : ' shut');
  veil.setAttribute('aria-hidden', 'true');
  root.append(veil);
  const open = () => { veil.classList.add('open'); requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('shut'))); };
  addEventListener('pageshow', open);
  document.addEventListener('DOMContentLoaded', () => {
    open();
    if (!me.dataset.to) return;
    const a = document.createElement('a');
    a.className = 'way-back' + (me.dataset.place ? ' ' + me.dataset.place : '');
    a.href = me.dataset.to;
    a.innerHTML = '<i aria-hidden="true">←</i>';
    a.append(me.dataset.label);
    document.body.append(a);
    // Out of the way while reading down, back again on the way up.
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      if (Math.abs(y - last) < 6) return;
      a.classList.toggle('away', y > last && y > 60);
      last = y;
    }, {passive: true});
  });

  // Fade out before opening another page in this tab.
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || calm.matches || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const to = new URL(a.href);
    if (!/^https?:$/.test(to.protocol) || (to.pathname === location.pathname && to.origin === location.origin)) return;
    e.preventDefault();
    veil.classList.remove('open');
    veil.classList.add('shut');
    setTimeout(() => { location.href = a.href; }, 280);
  });
}
