/* Thú cưng trang trí: capybara, hải cẩu, mèo (SVG vẽ tay).
 * Gắn vào mọi phần tử có data-critter="capy|seal|cat". */

const LINE = "#4a3428";

const CRITTERS = {
  // Capybara ngồi, đội quả quýt
  capy: `
<svg class="critter-svg capy" viewBox="0 0 170 130" aria-hidden="true" focusable="false">
  <g stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <rect x="38" y="94" width="16" height="26" rx="8" fill="#a8774c"/>
    <rect x="94" y="94" width="16" height="26" rx="8" fill="#a8774c"/>
    <ellipse class="capy-body" cx="72" cy="84" rx="58" ry="32" fill="#c69466"/>
    <rect x="56" y="100" width="18" height="22" rx="9" fill="#b9875a"/>
    <rect x="112" y="96" width="16" height="24" rx="8" fill="#b9875a"/>
    <ellipse class="capy-ear" cx="108" cy="40" rx="7" ry="6" fill="#a8774c"/>
    <path d="M96 54 Q100 34 124 34 Q150 34 156 56 Q160 72 150 80 Q138 88 118 86 Q98 84 96 68 Z" fill="#c69466"/>
    <ellipse cx="146" cy="66" rx="13" ry="14" fill="#a8774c"/>
    <ellipse cx="152" cy="60" rx="2" ry="1.5" fill="${LINE}" stroke="none"/>
    <path d="M147 74 q-4 3 -8 0" fill="none" stroke-width="2.4"/>
    <ellipse cx="127" cy="68" rx="6" ry="4" fill="#f2a3a0" stroke="none" opacity="0.75"/>
    <circle class="critter-eye" cx="124" cy="53" r="3.4" fill="#2b1d16" stroke="none"/>
    <g class="capy-orange">
      <circle cx="122" cy="25" r="11" fill="#f6a04d"/>
      <path d="M122 14 q7 -9 14 -4 q-5 7 -14 4z" fill="#7cc47f" stroke-width="2.4"/>
      <circle cx="118" cy="22" r="2.4" fill="#ffd3a1" stroke="none"/>
    </g>
  </g>
</svg>`,

  // Hải cẩu con nằm dài
  seal: `
<svg class="critter-svg seal" viewBox="0 0 170 100" aria-hidden="true" focusable="false">
  <g stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="150" cy="70" rx="13" ry="6" transform="rotate(-25 150 70)" fill="#b7c3cc"/>
    <ellipse cx="152" cy="84" rx="13" ry="6" transform="rotate(20 152 84)" fill="#b7c3cc"/>
    <ellipse class="seal-body" cx="96" cy="76" rx="56" ry="19" fill="#dfe7ee"/>
    <circle cx="104" cy="70" r="3" fill="#c5d0d8" stroke="none"/>
    <circle cx="119" cy="77" r="2.5" fill="#c5d0d8" stroke="none"/>
    <circle cx="90" cy="83" r="2" fill="#c5d0d8" stroke="none"/>
    <ellipse class="seal-flipper" cx="76" cy="90" rx="13" ry="6" transform="rotate(15 76 90)" fill="#c5d0d8"/>
    <circle cx="50" cy="56" r="30" fill="#e9eff4"/>
    <ellipse cx="34" cy="63" rx="5" ry="3" fill="#f2a3a0" stroke="none" opacity="0.7"/>
    <ellipse cx="66" cy="63" rx="5" ry="3" fill="#f2a3a0" stroke="none" opacity="0.7"/>
    <g class="critter-eye">
      <circle cx="40" cy="51" r="5" fill="#2b2b33" stroke="none"/>
      <circle cx="41.6" cy="49.4" r="1.7" fill="#fff" stroke="none"/>
    </g>
    <g class="critter-eye">
      <circle cx="60" cy="51" r="5" fill="#2b2b33" stroke="none"/>
      <circle cx="61.6" cy="49.4" r="1.7" fill="#fff" stroke="none"/>
    </g>
    <ellipse cx="50" cy="60" rx="4" ry="3" fill="#2b2b33" stroke="none"/>
    <path d="M44 66 q3 3 6 0 q3 3 6 0" fill="none" stroke-width="2.2"/>
    <circle cx="41" cy="64" r="1" fill="${LINE}" stroke="none"/>
    <circle cx="38" cy="67" r="1" fill="${LINE}" stroke="none"/>
    <circle cx="59" cy="64" r="1" fill="${LINE}" stroke="none"/>
    <circle cx="62" cy="67" r="1" fill="${LINE}" stroke="none"/>
  </g>
</svg>`,

  // Mèo cam ló đầu qua mép
  cat: `
<svg class="critter-svg cat" viewBox="0 0 120 88" aria-hidden="true" focusable="false">
  <g stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <g class="cat-ear cat-ear-l">
      <path d="M24 42 L22 8 L50 26 Z" fill="#f2b880"/>
      <path d="M29 33 L28 17 L42 26 Z" fill="#f5a3a8" stroke="none"/>
    </g>
    <g class="cat-ear cat-ear-r">
      <path d="M96 42 L98 8 L70 26 Z" fill="#f2b880"/>
      <path d="M91 33 L92 17 L78 26 Z" fill="#f5a3a8" stroke="none"/>
    </g>
    <path d="M14 82 Q12 22 60 20 Q108 22 106 82 Z" fill="#f2b880"/>
    <path d="M52 24 l2 9 M60 22 v10 M68 24 l-2 9" stroke="#d98c4a" stroke-width="3"/>
    <ellipse cx="34" cy="62" rx="6" ry="3.5" fill="#f5a3a8" stroke="none" opacity="0.8"/>
    <ellipse cx="86" cy="62" rx="6" ry="3.5" fill="#f5a3a8" stroke="none" opacity="0.8"/>
    <ellipse class="critter-eye" cx="44" cy="51" rx="4" ry="5" fill="#2b1d16" stroke="none"/>
    <ellipse class="critter-eye" cx="76" cy="51" rx="4" ry="5" fill="#2b1d16" stroke="none"/>
    <path d="M57 58 h6 l-3 3.5 z" fill="#e98b8b" stroke-width="1.6"/>
    <path d="M60 61.5 q-3 4 -7 2 M60 61.5 q3 4 7 2" fill="none" stroke-width="2.2"/>
    <path d="M30 60 h-14 M30 65 l-13 3 M90 60 h14 M90 65 l13 3" stroke-width="2"/>
    <ellipse cx="36" cy="80" rx="12" ry="7" fill="#f2b880"/>
    <ellipse cx="84" cy="80" rx="12" ry="7" fill="#f2b880"/>
    <path d="M32 80 v4 M40 80 v4 M80 80 v4 M88 80 v4" stroke-width="2"/>
  </g>
</svg>`,
};

export function mountCritters(root = document) {
  root.querySelectorAll("[data-critter]").forEach((el) => {
    const svg = CRITTERS[el.dataset.critter];
    if (!svg || el.dataset.mounted) return;
    el.innerHTML = svg;
    el.dataset.mounted = "1";
    el.setAttribute("aria-hidden", "true");
  });
}

mountCritters();
