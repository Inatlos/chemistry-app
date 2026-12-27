// =====================================================================
//  Inatlos Universe — Virtual Chemistry Lab (app.js)
//  Fits index.html + style.css. Modules:
//  1) Atom, ion & crystal lattice   2) Lewis & 3D molecule geometry
//  3) Organic chemistry             4) Reactions & balancing
//  5) Stoichiometry                 6) Periodic table (118 elements)
// =====================================================================

const $ = (id) => document.getElementById(id);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const state = { speed: 1, paused: false, activeTab: null };

// ---------------------------- small helpers ----------------------------
const SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toSub = (s) => String(s).replace(/\d/g, (d) => SUB_DIGITS[+d]);
const toFa = (s) => String(s).replace(/\d/g, (d) => FA_DIGITS[+d]);
const sup = (s) => String(s).replace(/[0-9+-]/g, (c) => SUP_MAP[c] || c);
const chargeStr = (c) => (Math.abs(c) === 1 ? '' : SUP_MAP[String(Math.abs(c))]) + (c > 0 ? '⁺' : '⁻');
const ionLabel = (sym, charge) => (charge ? sym + chargeStr(charge) : sym);
const ROMAN_NUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const ANION_BASE_FA = { H: 'هیدرید', C: 'کاربید', N: 'نیترید', O: 'اکسید', F: 'فلوئورید', P: 'فسفید', S: 'سولفید', Cl: 'کلرید', Se: 'سلنید', Br: 'برمید', Te: 'تلورید', I: 'یدید', As: 'آرسنید', Si: 'سیلیسید', Au: 'آورید', At: 'آستاتید' };
// Persian name of an ion: یون سدیم، یون کلرید، یون نیترید، آهن(II)، ...
function ionNameFa(el, charge) {
  if (!charge) return `اتم ${el.fa}`;
  if (charge < 0) return 'یون ' + (ANION_BASE_FA[el.sym] || el.fa);
  const positives = (el.ions || []).filter((c) => c > 0);
  if (positives.length > 1) return `${el.fa}(${ROMAN_NUM[charge] || charge})`;
  return `یون ${el.fa}`;
}
const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const formulaHtml = (f) => escHtml(f).replace(/(\d+)/g, '<sub>$1</sub>');
const fracHtml = (num, den) => `<span class="frac-stack"><span class="num">${num}</span><span class="den">${den}</span></span>`;

function fmtNum(x, digits = 3) {
  if (x === null || x === undefined || !isFinite(x)) return '—';
  const abs = Math.abs(x);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e9)) return x.toExponential(3);
  const r = Number(x.toFixed(digits));
  return String(r);
}

// =====================================================================
//  ELEMENT DATA  [Z, symbol, Persian name, English name, mass, common ion charges]
// =====================================================================
const ELEMENTS_RAW = [
  [1, 'H', 'هیدروژن', 'Hydrogen', 1.008, [1, -1]],
  [2, 'He', 'هلیم', 'Helium', 4.0026, []],
  [3, 'Li', 'لیتیم', 'Lithium', 6.94, [1]],
  [4, 'Be', 'بریلیم', 'Beryllium', 9.0122, [2]],
  [5, 'B', 'بور', 'Boron', 10.81, []],
  [6, 'C', 'کربن', 'Carbon', 12.011, []],
  [7, 'N', 'نیتروژن', 'Nitrogen', 14.007, [-3]],
  [8, 'O', 'اکسیژن', 'Oxygen', 15.999, [-2]],
  [9, 'F', 'فلوئور', 'Fluorine', 18.998, [-1]],
  [10, 'Ne', 'نئون', 'Neon', 20.180, []],
  [11, 'Na', 'سدیم', 'Sodium', 22.990, [1]],
  [12, 'Mg', 'منیزیم', 'Magnesium', 24.305, [2]],
  [13, 'Al', 'آلومینیم', 'Aluminium', 26.982, [3]],
  [14, 'Si', 'سیلیسیم', 'Silicon', 28.085, []],
  [15, 'P', 'فسفر', 'Phosphorus', 30.974, [-3, 3, 5]],
  [16, 'S', 'گوگرد', 'Sulfur', 32.06, [-2, 4, 6]],
  [17, 'Cl', 'کلر', 'Chlorine', 35.45, [-1, 1, 5, 7]],
  [18, 'Ar', 'آرگون', 'Argon', 39.948, []],
  [19, 'K', 'پتاسیم', 'Potassium', 39.098, [1]],
  [20, 'Ca', 'کلسیم', 'Calcium', 40.078, [2]],
  [21, 'Sc', 'اسکاندیم', 'Scandium', 44.956, [3]],
  [22, 'Ti', 'تیتانیم', 'Titanium', 47.867, [2, 3, 4]],
  [23, 'V', 'وانادیم', 'Vanadium', 50.942, [2, 3, 4, 5]],
  [24, 'Cr', 'کروم', 'Chromium', 51.996, [2, 3, 6]],
  [25, 'Mn', 'منگنز', 'Manganese', 54.938, [2, 4, 7]],
  [26, 'Fe', 'آهن', 'Iron', 55.845, [2, 3]],
  [27, 'Co', 'کبالت', 'Cobalt', 58.933, [2, 3]],
  [28, 'Ni', 'نیکل', 'Nickel', 58.693, [2]],
  [29, 'Cu', 'مس', 'Copper', 63.546, [1, 2]],
  [30, 'Zn', 'روی', 'Zinc', 65.38, [2]],
  [31, 'Ga', 'گالیم', 'Gallium', 69.723, [3]],
  [32, 'Ge', 'ژرمانیم', 'Germanium', 72.630, [2, 4]],
  [33, 'As', 'آرسنیک', 'Arsenic', 74.922, [-3, 3, 5]],
  [34, 'Se', 'سلنیم', 'Selenium', 78.971, [-2, 4, 6]],
  [35, 'Br', 'برم', 'Bromine', 79.904, [-1, 1, 5]],
  [36, 'Kr', 'کریپتون', 'Krypton', 83.798, []],
  [37, 'Rb', 'روبیدیم', 'Rubidium', 85.468, [1]],
  [38, 'Sr', 'استرانسیم', 'Strontium', 87.62, [2]],
  [39, 'Y', 'ایتریم', 'Yttrium', 88.906, [3]],
  [40, 'Zr', 'زیرکونیم', 'Zirconium', 91.224, [4]],
  [41, 'Nb', 'نیوبیم', 'Niobium', 92.906, [3, 5]],
  [42, 'Mo', 'مولیبدن', 'Molybdenum', 95.95, [4, 6]],
  [43, 'Tc', 'تکنسیوم', 'Technetium', 98, [4, 7]],
  [44, 'Ru', 'روتنیوم', 'Ruthenium', 101.07, [3, 4]],
  [45, 'Rh', 'رودیم', 'Rhodium', 102.91, [3]],
  [46, 'Pd', 'پالادیم', 'Palladium', 106.42, [2, 4]],
  [47, 'Ag', 'نقره', 'Silver', 107.87, [1]],
  [48, 'Cd', 'کادمیم', 'Cadmium', 112.41, [2]],
  [49, 'In', 'ایندیم', 'Indium', 114.82, [3]],
  [50, 'Sn', 'قلع', 'Tin', 118.71, [2, 4]],
  [51, 'Sb', 'آنتیموان', 'Antimony', 121.76, [-3, 3, 5]],
  [52, 'Te', 'تلوریم', 'Tellurium', 127.60, [-2, 4, 6]],
  [53, 'I', 'ید', 'Iodine', 126.90, [-1, 1, 5, 7]],
  [54, 'Xe', 'زنون', 'Xenon', 131.29, []],
  [55, 'Cs', 'سزیم', 'Caesium', 132.91, [1]],
  [56, 'Ba', 'باریم', 'Barium', 137.33, [2]],
  [57, 'La', 'لانتان', 'Lanthanum', 138.91, [3]],
  [58, 'Ce', 'سریم', 'Cerium', 140.12, [3, 4]],
  [59, 'Pr', 'پرازئودیمیم', 'Praseodymium', 140.91, [3]],
  [60, 'Nd', 'نئودیمیم', 'Neodymium', 144.24, [3]],
  [61, 'Pm', 'پرومتیم', 'Promethium', 145, [3]],
  [62, 'Sm', 'ساماریم', 'Samarium', 150.36, [2, 3]],
  [63, 'Eu', 'یوروپیم', 'Europium', 151.96, [2, 3]],
  [64, 'Gd', 'گادولینیم', 'Gadolinium', 157.25, [3]],
  [65, 'Tb', 'تربیم', 'Terbium', 158.93, [3]],
  [66, 'Dy', 'دیسپروزیم', 'Dysprosium', 162.50, [3]],
  [67, 'Ho', 'هولمیم', 'Holmium', 164.93, [3]],
  [68, 'Er', 'اربیم', 'Erbium', 167.26, [3]],
  [69, 'Tm', 'تولیم', 'Thulium', 168.93, [3]],
  [70, 'Yb', 'ایتربیم', 'Ytterbium', 173.05, [2, 3]],
  [71, 'Lu', 'لوتسیم', 'Lutetium', 174.97, [3]],
  [72, 'Hf', 'هافنیم', 'Hafnium', 178.49, [4]],
  [73, 'Ta', 'تانتال', 'Tantalum', 180.95, [5]],
  [74, 'W', 'تنگستن', 'Tungsten', 183.84, [4, 6]],
  [75, 'Re', 'رنیم', 'Rhenium', 186.21, [4, 7]],
  [76, 'Os', 'اسمیم', 'Osmium', 190.23, [4, 8]],
  [77, 'Ir', 'ایریدیم', 'Iridium', 192.22, [3, 4]],
  [78, 'Pt', 'پلاتین', 'Platinum', 195.08, [2, 4]],
  [79, 'Au', 'طلا', 'Gold', 196.97, [1, 3]],
  [80, 'Hg', 'جیوه', 'Mercury', 200.59, [1, 2]],
  [81, 'Tl', 'تالیم', 'Thallium', 204.38, [1, 3]],
  [82, 'Pb', 'سرب', 'Lead', 207.2, [2, 4]],
  [83, 'Bi', 'بیسموت', 'Bismuth', 208.98, [3, 5]],
  [84, 'Po', 'پولونیم', 'Polonium', 209, [2, 4]],
  [85, 'At', 'آستاتین', 'Astatine', 210, [-1, 1]],
  [86, 'Rn', 'رادون', 'Radon', 222, []],
  [87, 'Fr', 'فرانسیم', 'Francium', 223, [1]],
  [88, 'Ra', 'رادیوم', 'Radium', 226, [2]],
  [89, 'Ac', 'اکتینیم', 'Actinium', 227, [3]],
  [90, 'Th', 'توریم', 'Thorium', 232.04, [4]],
  [91, 'Pa', 'پروتاکتینیم', 'Protactinium', 231.04, [5]],
  [92, 'U', 'اورانیم', 'Uranium', 238.03, [3, 4, 5, 6]],
  [93, 'Np', 'نپتونیم', 'Neptunium', 237, [3, 4, 5, 6]],
  [94, 'Pu', 'پلوتونیم', 'Plutonium', 244, [3, 4, 5, 6]],
  [95, 'Am', 'امریسیم', 'Americium', 243, [3]],
  [96, 'Cm', 'کوریم', 'Curium', 247, [3]],
  [97, 'Bk', 'برکلیم', 'Berkelium', 247, [3]],
  [98, 'Cf', 'کالیفرنیم', 'Californium', 251, [3]],
  [99, 'Es', 'اینشتینیم', 'Einsteinium', 252, [3]],
  [100, 'Fm', 'فرمیم', 'Fermium', 257, [3]],
  [101, 'Md', 'مندلیم', 'Mendelevium', 258, [2, 3]],
  [102, 'No', 'نوبلیم', 'Nobelium', 259, [2, 3]],
  [103, 'Lr', 'لارنسیم', 'Lawrencium', 266, [3]],
  [104, 'Rf', 'رادرفوردیم', 'Rutherfordium', 267, [4]],
  [105, 'Db', 'دوبنیم', 'Dubnium', 268, [5]],
  [106, 'Sg', 'سیبورگیم', 'Seaborgium', 269, [6]],
  [107, 'Bh', 'بوریوم', 'Bohrium', 270, [7]],
  [108, 'Hs', 'هاسیوم', 'Hassium', 269, [8]],
  [109, 'Mt', 'مایتنریوم', 'Meitnerium', 278, []],
  [110, 'Ds', 'دارمشتادیم', 'Darmstadtium', 281, []],
  [111, 'Rg', 'رونتگنیم', 'Roentgenium', 282, []],
  [112, 'Cn', 'کوپرنیکیم', 'Copernicium', 285, []],
  [113, 'Nh', 'نیهونیم', 'Nihonium', 286, []],
  [114, 'Fl', 'فلرویم', 'Flerovium', 289, []],
  [115, 'Mc', 'مسکوویم', 'Moscovium', 290, []],
  [116, 'Lv', 'لیورموریم', 'Livermorium', 293, []],
  [117, 'Ts', 'تنسین', 'Tennessine', 294, []],
  [118, 'Og', 'اوگانسون', 'Oganesson', 294, []],
];

const S_BLOCK = new Set([1, 2, 3, 4, 11, 12, 19, 20, 37, 38, 55, 56, 87, 88]);
function blockOf(Z) {
  if (S_BLOCK.has(Z)) return 's';
  if ((Z >= 57 && Z <= 71) || (Z >= 89 && Z <= 103)) return 'f';
  if ((Z >= 21 && Z <= 30) || (Z >= 39 && Z <= 48) || (Z >= 72 && Z <= 80) || (Z >= 104 && Z <= 112)) return 'd';
  return 'p';
}
function layoutOf(Z) {
  let period, group = null, row = null, col = null;
  if (Z === 1) { period = 1; group = 1; }
  else if (Z === 2) { period = 1; group = 18; }
  else if (Z <= 10) { period = 2; group = Z <= 4 ? Z - 2 : Z + 8; }
  else if (Z <= 18) { period = 3; group = Z <= 12 ? Z - 10 : Z; }
  else if (Z <= 36) { period = 4; group = Z - 18; }
  else if (Z <= 54) { period = 5; group = Z - 36; }
  else if (Z <= 71) { period = 6; group = 3; if (Z >= 57) { row = 8; col = Z - 57 + 3; } else group = Z - 54; }
  else if (Z <= 86) { period = 6; group = Z - 68; }
  else if (Z <= 103) { period = 7; group = 3; if (Z >= 89) { row = 9; col = Z - 89 + 3; } else group = Z - 86; }
  else { period = 7; group = Z - 100; }
  if (row === null) { row = period; col = group; }
  const block = blockOf(Z);
  let valence;
  let valenceApprox = false;
  if (block === 's') valence = Z === 2 ? 2 : group;
  else if (block === 'p') valence = group - 10;
  else {
    // d-block and f-block: the simple 2-dot electron-dot view is only an
    // approximate/illustrative value; the exact count comes from the configuration.
    valence = 2;
    valenceApprox = true;
  }
  return { period, group, row, col, block, valence, valenceApprox };
}

// Common monatomic ion charges (revised; these are NOT oxidation states).
const ION_CHARGE_OVERRIDES = {
  C: [-4], Si: [-4],
  N: [-3], P: [-3], As: [-3], O: [-2], S: [-2], Se: [-2], Te: [-2],
  F: [-1], Cl: [-1], Br: [-1], I: [-1], At: [-1],
  Cr: [2, 3], Mn: [2, 3], Mo: [4], Tc: [4], Ru: [3, 4], W: [4, 6], Re: [4], Os: [4],
  Pa: [4, 5], U: [3, 4], Np: [3, 4], Pu: [3, 4],
};
// Common oxidation states (charge-balance numbers; can differ from the charge of a monatomic ion).
const OX_STATES = {
  H: [-1, 1], Li: [1], Be: [2], B: [3], C: [-4, 2, 4], N: [-3, 3, 5], O: [-2], F: [-1],
  Na: [1], Mg: [2], Al: [3], Si: [-4, 4], P: [-3, 3, 5], S: [-2, 2, 4, 6], Cl: [-1, 1, 3, 5, 7],
  K: [1], Ca: [2], Sc: [3], Ti: [2, 3, 4], V: [2, 3, 4, 5], Cr: [2, 3, 6], Mn: [2, 3, 4, 6, 7],
  Fe: [2, 3, 6], Co: [2, 3], Ni: [2, 3], Cu: [1, 2], Zn: [2], Ga: [3], Ge: [2, 4],
  As: [-3, 3, 5], Se: [-2, 4, 6], Br: [-1, 1, 3, 5, 7], Rb: [1], Sr: [2], Y: [3], Zr: [4],
  Nb: [3, 5], Mo: [2, 3, 4, 5, 6], Tc: [4, 7], Ru: [2, 3, 4, 6, 8], Rh: [3], Pd: [2, 4],
  Ag: [1], Cd: [2], In: [3], Sn: [2, 4], Sb: [-3, 3, 5], Te: [-2, 4, 6], I: [-1, 1, 5, 7],
  Cs: [1], Ba: [2], La: [3], Ce: [3, 4], Pr: [3], Nd: [3], Pm: [3], Sm: [2, 3], Eu: [2, 3],
  Gd: [3], Tb: [3], Dy: [3], Ho: [3], Er: [3], Tm: [3], Yb: [2, 3], Lu: [3], Hf: [4],
  Ta: [5], W: [2, 3, 4, 5, 6], Re: [4, 6, 7], Os: [4, 8], Ir: [3, 4], Pt: [2, 4], Au: [1, 3],
  Hg: [1, 2], Tl: [1, 3], Pb: [2, 4], Bi: [3, 5], Po: [-2, 2, 4], At: [-1, 1],
  Fr: [1], Ra: [2], Ac: [3], Th: [4], Pa: [4, 5], U: [3, 4, 5, 6], Np: [3, 4, 5, 6],
  Pu: [3, 4, 5, 6], Am: [3, 4, 5, 6], Cm: [3, 4], Bk: [3, 4], Cf: [3], Es: [3], Fm: [3],
  Md: [2, 3], No: [2, 3], Lr: [3],
};
const ELEMENTS = ELEMENTS_RAW.map(([z, sym, fa, en, mass, ions]) => ({ z, sym, fa, en, mass, ions: ION_CHARGE_OVERRIDES[sym] || ions, ...layoutOf(z) }));
const ELEMENT_BY_Z = new Map(ELEMENTS.map((e) => [e.z, e]));
const ELEMENT_BY_SYM = new Map(ELEMENTS.map((e) => [e.sym, e]));

// Common / notable isotopes of every element, given as mass numbers (A).
// Neutron number is always computed as N = A − Z.
const ISOTOPES = {
  H: [1, 2, 3], He: [3, 4], Li: [6, 7], Be: [9], B: [10, 11], C: [12, 13, 14], N: [14, 15], O: [16, 17, 18],
  F: [19], Ne: [20, 21, 22], Na: [23], Mg: [24, 25, 26], Al: [27], Si: [28, 29, 30], P: [31], S: [32, 33, 34, 36],
  Cl: [35, 37], Ar: [36, 38, 40], K: [39, 40, 41], Ca: [40, 42, 44, 46], Sc: [45], Ti: [46, 47, 48, 49, 50], V: [50, 51],
  Cr: [50, 52, 53, 54], Mn: [55], Fe: [54, 56, 57, 58], Co: [59], Ni: [58, 60, 61, 62, 64], Cu: [63, 65], Zn: [64, 66, 67, 68],
  Ga: [69, 71], Ge: [70, 72, 73, 74], As: [75], Se: [74, 76, 77, 78, 80, 82], Br: [79, 81], Kr: [78, 80, 82, 83, 84, 86],
  Rb: [85, 87], Sr: [84, 86, 87, 88], Y: [89], Zr: [90, 91, 92, 94], Nb: [93], Mo: [92, 94, 95, 96, 97, 98, 100], Tc: [97, 98, 99],
  Ru: [96, 98, 99, 100, 101, 102, 104], Rh: [103], Pd: [102, 104, 105, 106, 108, 110], Ag: [107, 109], Cd: [106, 108, 110, 111, 112, 114],
  In: [113, 115], Sn: [112, 114, 115, 116, 117, 118, 119, 120, 122, 124], Sb: [121, 123], Te: [120, 122, 123, 124, 125, 126, 128, 130], I: [127],
  Xe: [124, 126, 128, 129, 130, 131, 132, 134, 136], Cs: [133], Ba: [130, 132, 134, 135, 136, 137, 138], La: [138, 139], Ce: [136, 138, 140, 142],
  Pr: [141], Nd: [142, 143, 144, 145, 146, 148, 150], Pm: [145, 147], Sm: [144, 147, 148, 149, 150, 152, 154], Eu: [151, 153],
  Gd: [152, 154, 155, 156, 157, 158, 160], Tb: [159], Dy: [156, 158, 160, 161, 162, 163, 164], Ho: [165], Er: [162, 164, 166, 167, 168, 170],
  Tm: [169], Yb: [168, 170, 171, 172, 173, 174, 176], Lu: [175, 176], Hf: [174, 176, 177, 178, 179, 180], Ta: [181], W: [180, 182, 183, 184, 186],
  Re: [185, 187], Os: [184, 186, 187, 188, 189, 190, 192], Ir: [191, 193], Pt: [190, 192, 194, 195, 196, 198], Au: [197],
  Hg: [196, 198, 199, 200, 201, 202, 204], Tl: [203, 205], Pb: [204, 206, 207, 208], Bi: [209], Po: [209, 210], At: [210, 211], Rn: [222],
  Fr: [223], Ra: [226], Ac: [227], Th: [232], Pa: [231], U: [234, 235, 238], Np: [237], Pu: [239, 244], Am: [241, 243], Cm: [243, 244, 247],
  Bk: [247], Cf: [251], Es: [252], Fm: [257], Md: [258], No: [259], Lr: [266], Rf: [267], Db: [268], Sg: [269], Bh: [270], Hs: [269], Mt: [278],
  Ds: [281], Rg: [282], Cn: [285], Nh: [286], Fl: [289], Mc: [290], Lv: [293], Ts: [294], Og: [294],
};
function isotopeList(el) {
  return ISOTOPES[el.sym] || [Math.round(el.mass)];
}
// N = A − Z for a chosen isotope; otherwise the mass-number estimate from the average atomic mass.
function neutronInfo(el, isotopeA) {
  if (isotopeA) {
    return { exact: true, A: isotopeA, neutrons: isotopeA - el.z, label: `${el.sym}-${isotopeA}` };
  }
  const A = Math.max(el.z, Math.round(el.mass));
  return { exact: false, A, neutrons: Math.max(0, A - el.z), label: 'میانگین/تخمینی' };
}

// ------------------------- chemistry utilities -------------------------
function parseFormula(formula) {
  let i = 0;
  function parseGroup() {
    const res = {};
    while (i < formula.length) {
      const ch = formula[i];
      if (ch === '(' || ch === '[') {
        i++;
        const sub = parseGroup();
        let num = '';
        while (i < formula.length && /\d/.test(formula[i])) num += formula[i++];
        const m = num ? +num : 1;
        for (const k in sub) res[k] = (res[k] || 0) + sub[k] * m;
      } else if (ch === ')' || ch === ']') {
        i++;
        return res;
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < formula.length && /[a-z]/.test(formula[i])) sym += formula[i++];
        let num = '';
        while (i < formula.length && /\d/.test(formula[i])) num += formula[i++];
        if (!ELEMENT_BY_SYM.has(sym)) return { __bad: sym };
        res[sym] = (res[sym] || 0) + (num ? +num : 1);
      } else {
        i++;
      }
    }
    return res;
  }
  const counts = parseGroup();
  return { counts, valid: !counts.__bad };
}
function molarMass(formula) {
  const { counts, valid } = parseFormula(formula);
  if (!valid) return NaN;
  let m = 0;
  for (const k in counts) m += ELEMENT_BY_SYM.get(k).mass * counts[k];
  return m;
}
function atomCounts(formula) {
  const { counts, valid } = parseFormula(formula);
  return valid ? counts : {};
}
function isGasFormula(f) {
  // C2H5OH (ethanol) is a liquid at ordinary conditions, so it is not in this list.
  const gases = new Set(['H2', 'O2', 'N2', 'Cl2', 'F2', 'CO', 'CO2', 'SO2', 'SO3', 'NO', 'NO2', 'N2O', 'NH3', 'CH4', 'C2H2', 'C2H4', 'C2H6', 'C3H8', 'C4H10', 'HCl', 'HF', 'HBr', 'HI', 'H2S', 'CS2', 'O3']);
  return gases.has(f) || (f.startsWith('C') && /^C\d*H\d+$/.test(f) && atomCounts(f).C <= 4);
}

const ORBITALS = [['1s', 2], ['2s', 2], ['2p', 6], ['3s', 2], ['3p', 6], ['4s', 2], ['3d', 10], ['4p', 6], ['5s', 2], ['4d', 10], ['5p', 6], ['6s', 2], ['4f', 14], ['5d', 10], ['6p', 6], ['7s', 2], ['5f', 14], ['6d', 10], ['7p', 6]];
// Known ground-state electron configuration exceptions (experimentally established).
// Each entry lists the subshell occupancies outside the largest noble-gas core below Z.
const CONFIG_EXCEPTIONS = {
  24: [['3d', 5], ['4s', 1]],                 // Cr
  29: [['3d', 10], ['4s', 1]],                // Cu
  41: [['4d', 4], ['5s', 1]],                 // Nb
  42: [['4d', 5], ['5s', 1]],                 // Mo
  44: [['4d', 7], ['5s', 1]],                 // Ru
  45: [['4d', 8], ['5s', 1]],                 // Rh
  46: [['4d', 10]],                           // Pd (empty 5s)
  47: [['4d', 10], ['5s', 1]],                // Ag
  57: [['5d', 1], ['6s', 2]],                 // La
  58: [['4f', 1], ['5d', 1], ['6s', 2]],      // Ce
  64: [['4f', 7], ['5d', 1], ['6s', 2]],      // Gd
  78: [['4f', 14], ['5d', 9], ['6s', 1]],     // Pt
  79: [['4f', 14], ['5d', 10], ['6s', 1]],    // Au
  89: [['6d', 1], ['7s', 2]],                 // Ac
  90: [['6d', 2], ['7s', 2]],                 // Th
  91: [['5f', 2], ['6d', 1], ['7s', 2]],      // Pa
  92: [['5f', 3], ['6d', 1], ['7s', 2]],      // U
  93: [['5f', 4], ['6d', 1], ['7s', 2]],      // Np
  96: [['5f', 7], ['6d', 1], ['7s', 2]],      // Cm
  103: [['5f', 14], ['7s', 2], ['7p', 1]],    // Lr
};
const NOBLE_CORE_ORDER = [86, 54, 36, 18, 10, 2];
function fillConfig(electrons) {
  const exc = CONFIG_EXCEPTIONS[electrons];
  if (exc) {
    const coreZ = NOBLE_CORE_ORDER.find((n) => n < electrons) || 0;
    const list = coreZ ? fillConfig(coreZ).map((o) => ({ label: o.label, e: o.e })) : [];
    for (const [label, e] of exc) {
      const found = list.find((o) => o.label === label);
      if (found) found.e = e;
      else if (e > 0) list.push({ label, e });
    }
    return list;
  }
  const out = [];
  let left = electrons;
  for (const [label, cap] of ORBITALS) {
    if (left <= 0) break;
    const take = Math.min(cap, left);
    out.push({ label, e: take });
    left -= take;
  }
  return out;
}
function sortSubshells(list) {
  const rank = { s: 0, p: 1, d: 2, f: 3 };
  return [...list].sort((a, b) => {
    const na = +a.label[0], nb = +b.label[0];
    if (na !== nb) return na - nb;
    return rank[a.label[1]] - rank[b.label[1]];
  });
}
function configText(list) { return sortSubshells(list).map((o) => o.label + sup(o.e)).join(' '); }
const NOBLE = [[2, 'He'], [10, 'Ne'], [18, 'Ar'], [36, 'Kr'], [54, 'Xe'], [86, 'Rn']];
// Electron configuration of an ion. Cations lose electrons from the highest shell first
// (for example Fe2+ loses 4s electrons before 3d electrons, giving [Ar] 3d6).
function ionConfigList(el, charge) {
  if (charge <= 0) return fillConfig(el.z - charge);
  const counts = new Map(fillConfig(el.z).map((o) => [o.label, o.e]));
  const rank = { s: 0, p: 1, d: 2, f: 3 };
  const order = [...counts.keys()].sort((a, b) => {
    const na = +a[0], nb = +b[0];
    if (na !== nb) return nb - na;
    return rank[b[1]] - rank[a[1]];
  });
  let remove = charge;
  for (const label of order) {
    if (remove <= 0) break;
    const have = counts.get(label) || 0;
    const take = Math.min(have, remove);
    counts.set(label, have - take);
    remove -= take;
  }
  return [...counts.entries()].filter(([, e]) => e > 0).map(([label, e]) => ({ label, e }));
}
function nobleCoreInfo(electrons, configList = null) {
  if (electrons <= 0) return { core: null, rem: [] };
  let core = null;
  for (const [z, sym] of NOBLE) if (z <= electrons) core = { z, sym };
  const full = configList || fillConfig(electrons);
  if (!core) return { core: null, rem: full };
  const coreMap = Object.fromEntries(fillConfig(core.z).map((o) => [o.label, o.e]));
  const rem = full.map((o) => ({ label: o.label, e: o.e - (coreMap[o.label] || 0) })).filter((o) => o.e > 0);
  return { core: core.sym, rem };
}
function nobleCoreText(electrons, configList = null) {
  const { core, rem } = nobleCoreInfo(electrons, configList);
  if (!core) return configText(rem) || '—';
  const s = configText(rem);
  return s ? `[${core}] ${s}` : `[${core}]`;
}
function shellsOfConfig(configList) {
  const shells = {};
  for (const o of configList) { const n = +o.label[0]; shells[n] = (shells[n] || 0) + o.e; }
  return shells;
}
function shellsOf(electrons) {
  return shellsOfConfig(fillConfig(electrons));
}

// =====================================================================
//  THREE.JS BOOTSTRAP + SCENE MANAGER
// =====================================================================
let THREE = null;
let OrbitControls = null;
const liveScenes = [];

async function loadThree() {
  try {
    const mod = await import('three');
    const addons = await import('three/addons/controls/OrbitControls.js');
    THREE = mod;
    OrbitControls = addons.OrbitControls;
    return true;
  } catch (err) {
    console.warn('Three.js could not be loaded:', err);
    return false;
  }
}

const ATOM_STYLE = {
  H: { color: 0xf1f5f9, r: 0.3 }, C: { color: 0x64748b, r: 0.42 }, N: { color: 0x3b82f6, r: 0.42 }, O: { color: 0xef4444, r: 0.42 },
  F: { color: 0x4ade80, r: 0.36 }, Cl: { color: 0x16a34a, r: 0.5 }, Br: { color: 0xb45309, r: 0.54 }, I: { color: 0x8b5cf6, r: 0.58 },
  S: { color: 0xeab308, r: 0.5 }, P: { color: 0xf97316, r: 0.48 }, Si: { color: 0x94a3b8, r: 0.45 }, Xe: { color: 0x38bdf8, r: 0.55 },
  B: { color: 0xfb7185, r: 0.4 },
};
const atomStyle = (el) => ATOM_STYLE[el] || { color: 0x94a3b8, r: 0.42 };

function failScene(container, msg = 'نمایش سه‌بعدی در دسترس نیست. برای بارگذاری Three.js به اتصال اینترنت نیاز است.') {
  if (container) container.innerHTML = `<div class="detail-placeholder" style="padding:1rem">${escHtml(msg)}</div>`;
}

function createThreeScene(container, { camPos = [0, 2.5, 8], fov = 45 } = {}) {
  if (!container) return null;
  if (!THREE) { failScene(container); return null; }
  if (container._rig) destroyRig(container._rig);
  const w = container.clientWidth || 600;
  const h = container.clientHeight || 400;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 300);
  camera.position.set(...camPos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 2;
  controls.maxDistance = 60;

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const d1 = new THREE.DirectionalLight(0xffffff, 1.25);
  d1.position.set(5, 8, 7);
  scene.add(d1);
  const d2 = new THREE.DirectionalLight(0x66e0ff, 0.6);
  d2.position.set(-6, -4, -5);
  scene.add(d2);
  const d3 = new THREE.DirectionalLight(0xfbbf24, 0.35);
  d3.position.set(0, -6, 4);
  scene.add(d3);

  const rig = {
    renderer, scene, camera, controls, container,
    update: null, time: 0,
    homePos: camera.position.clone(),
    homeTarget: new THREE.Vector3(0, 0, 0),
    resize() {
      const cw = container.clientWidth, ch = container.clientHeight;
      if (!cw || !ch) return;
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    },
    resetCamera() {
      camera.position.copy(rig.homePos);
      controls.target.copy(rig.homeTarget);
      controls.update();
    },
  };
  const ro = new ResizeObserver(() => rig.resize());
  ro.observe(container);
  rig.ro = ro;
  container._rig = rig;
  liveScenes.push(rig);
  return rig;
}

function destroyRig(rig) {
  if (!rig) return;
  const i = liveScenes.indexOf(rig);
  if (i >= 0) liveScenes.splice(i, 1);
  // 1) stop observers and remove every event listener (OrbitControls removes its
  //    pointer/wheel/contextmenu listeners from the canvas in dispose()).
  try { rig.ro.disconnect(); } catch (e) { /* ignore */ }
  try { rig.controls.dispose(); } catch (e) { /* ignore */ }
  // 2) free geometries, materials and all textures of the scene graph.
  const seenGeo = new Set();
  const seenMat = new Set();
  const textures = new Set();
  const TEX_SLOTS = ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'specularMap', 'envMap', 'aoMap', 'lightMap', 'gradientMap', 'displacementMap'];
  if (rig.scene) {
    rig.scene.traverse((obj) => {
      if (obj.geometry && !seenGeo.has(obj.geometry)) { seenGeo.add(obj.geometry); obj.geometry.dispose(); }
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        if (seenMat.has(m)) continue;
        seenMat.add(m);
        for (const key of TEX_SLOTS) {
          if (m[key] && m[key].isTexture && !textures.has(m[key])) { textures.add(m[key]); m[key].dispose(); }
        }
        m.dispose();
      }
      if (obj.isLight && obj.dispose) obj.dispose();
    });
    rig.scene.clear();
  }
  // 3) cached glow textures are shared between scenes; clear the cache so a rebuild makes fresh ones
  for (const k in _glowTexCache) { try { _glowTexCache[k].dispose(); } catch (e) { /* ignore */ } delete _glowTexCache[k]; }
  rig.update = null;
  // 4) release the WebGL context and detach the canvas
  try { rig.renderer.dispose(); } catch (e) { /* ignore */ }
  try { rig.renderer.forceContextLoss(); } catch (e) { /* ignore */ }
  try { rig.renderer.domElement.remove(); } catch (e) { /* ignore */ }
  if (rig.container && rig.container._rig === rig) delete rig.container._rig;
}

function resizeAllRigs() {
  for (const rig of liveScenes) {
    if (rig.container.isConnected && rig.container.clientWidth > 0) rig.resize();
  }
}

function makeLabelSprite(text, { color = '#e2f6ff', bg = 'rgba(6,20,38,0.78)', fontSize = 44, height = 0.42, border = 'rgba(56,232,255,0.5)' } = {}) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `700 ${fontSize}px "Vazirmatn", "Plus Jakarta Sans", sans-serif`;
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  const padX = 22, padY = 12;
  canvas.width = tw + padX * 2;
  canvas.height = fontSize + padY * 2;
  const c = canvas.getContext('2d');
  c.font = font;
  c.fillStyle = bg;
  const r = 14;
  const W = canvas.width, H = canvas.height;
  c.beginPath();
  c.moveTo(r, 0); c.lineTo(W - r, 0); c.quadraticCurveTo(W, 0, W, r); c.lineTo(W, H - r); c.quadraticCurveTo(W, H, W - r, H);
  c.lineTo(r, H); c.quadraticCurveTo(0, H, 0, H - r); c.lineTo(0, r); c.quadraticCurveTo(0, 0, r, 0); c.closePath();
  c.fill();
  if (border) { c.strokeStyle = border; c.lineWidth = 3; c.stroke(); }
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, W / 2, H / 2 + 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  const ratio = W / H;
  sprite.scale.set(height * ratio, height, 1);
  return sprite;
}

function makeSphere(radius, color, { emissive = 0x000000, emissiveIntensity = 0, roughness = 0.35, metalness = 0.1, opacity = 1 } = {}) {
  const geo = new THREE.SphereGeometry(radius, 28, 20);
  const mat = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness, metalness, transparent: opacity < 1, opacity });
  return new THREE.Mesh(geo, mat);
}

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse?.((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}

// ------------------------- global animation loop -------------------------
let lastTs = 0;
function masterLoop(ts) {
  const rawDt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  const dt = state.paused ? 0 : rawDt * state.speed;
  for (const rig of liveScenes) {
    if (!rig.container.isConnected || rig.container.clientWidth === 0 || rig.container.clientHeight === 0) continue;
    rig.time += dt;
    if (rig.update) rig.update(rig.time, dt, rawDt);
    rig.controls.update();
    rig.renderer.render(rig.scene, rig.camera);
  }
  requestAnimationFrame(masterLoop);
}

// ------------------------- splash + tabs -------------------------
function initShell() {
  const splash = $('splashScreen');
  const app = $('labApp');
  $('enterLabBtn')?.addEventListener('click', () => {
    splash.classList.add('fade-out');
    setTimeout(() => { splash.classList.add('hidden'); app.classList.remove('hidden'); }, 420);
    setTimeout(() => { resizeAllRigs(); }, 500);
  });

  // speed + pause
  $('animSpeedSelect')?.addEventListener('change', (e) => { state.speed = parseFloat(e.target.value) || 1; });
  const pauseBtn = $('togglePauseAnimBtn');
  pauseBtn?.addEventListener('click', () => {
    state.paused = !state.paused;
    pauseBtn.textContent = state.paused ? 'ادامه پویانمایی' : 'توقف پویانمایی';
    pauseBtn.classList.toggle('active', state.paused);
  });

  // tabs
  const navBtns = $$('.nav-btn');
  const activate = (tab) => {
    state.activeTab = tab;
    navBtns.forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
    // release the WebGL scenes of tabs that are now hidden: controls, listeners,
    // geometries, materials, textures and the ResizeObserver are all freed in destroyRig.
    const activePanel = $(`tab-${tab}`);
    for (const rig of [...liveScenes]) {
      const panel = rig.container.closest('.tab-panel');
      if (panel && panel !== activePanel) {
        if (atomState.ctx && atomState.ctx.rig === rig) atomState.ctx.rig = null;
        if (latticeState.rig === rig) latticeState.rig = null;
        destroyRig(rig);
      }
    }
    onTabShown(tab);
    setTimeout(resizeAllRigs, 60);
  };
  navBtns.forEach((b) => b.addEventListener('click', () => activate(b.dataset.tab)));
  const initial = navBtns.find((b) => b.classList.contains('active'))?.dataset.tab || 'stoichiometry-lab';
  state.activeTab = initial;
}
// =====================================================================
//  MODULE 1A — 3D ATOM MODEL (TRANSPARENT BOWL + SCHRÖDINGER CLOUD)
// =====================================================================
const ATOM_RADII = {
  H: 53, He: 31, Li: 167, Be: 112, B: 87, C: 77, N: 75, O: 73, F: 71, Ne: 58, Na: 190, Mg: 160, Al: 118, Si: 111, P: 98, S: 88, Cl: 99, Ar: 71,
  K: 243, Ca: 197, Sc: 162, Ti: 147, V: 134, Cr: 128, Mn: 127, Fe: 126, Co: 125, Ni: 124, Cu: 128, Zn: 134, Ga: 122, Ge: 122, As: 121, Se: 116, Br: 114, Kr: 88,
  Rb: 248, Sr: 215, Ag: 144, Cd: 151, I: 133, Cs: 265, Ba: 222, Au: 144, Hg: 151, Pb: 175,
};
function atomRadiusPm(el) {
  return ATOM_RADII[el.sym] || Math.round(55 + Object.keys(shellsOf(el.z)).length * 38 + el.z * 0.25);
}
const atomState = { z: 11, mode: 'bowl', labels: true, showElectrons: true, isotopeA: null };
const SUB_COLORS = { s: 0x22d3ee, p: 0x60a5fa, d: 0xa78bfa, f: 0xfb923c };
const SUB_HEX = { s: '#22d3ee', p: '#60a5fa', d: '#a78bfa', f: '#fb923c' };
const SUBSHELL_CAP = { s: 2, p: 6, d: 10, f: 14 };
const SUBSHELL_L = { s: 0, p: 1, d: 2, f: 3 };
const ATOM_MODE_NOTES = {
  bowl: 'مدل آرایش زیرلایه‌ای: هسته در مرکز است. هر حلقه یک لایه (n) است و الکترون‌ها به‌صورت گلوله‌های فیروزه‌ای روی کمان هر زیرلایه (s، p، d، f) کنار هم قرار می‌گیرند. برچسب هر زیرلایه (مانند 2p⁶) با خط راهنما به کمان آن وصل است.',
  cloud: 'نمایش تقریبی از توزیع احتمال حضور الکترون: هر نقطه نشان‌دهنده احتمال یافتن الکترون در فضای اطراف هسته است. شکل ابر با نوع اوربیتال و زیرلایه (s کروی، p دمبلی، d چهارپر، f پیچیده‌تر) تغییر می‌کند. این نما مسیر واقعی حرکت الکترون نیست و شبیه‌سازی دقیق کوانتومی هم نیست؛ فقط یک تصویر آموزشی از چگالی احتمال است.',
};

function updateAtomInfo() {
  const el = ELEMENT_BY_Z.get(atomState.z);
  const cfgList = fillConfig(el.z);
  const shells = shellsOfConfig(cfgList);
  const shellCount = Object.keys(shells).length;
  const atomR = atomRadiusPm(el);
  $('bowlInfoSymbolZ').textContent = `${el.sym} — ${el.fa} (Z = ${toFa(el.z)})`;
  $('bowlInfoElectrons').textContent = `${toFa(el.z)} الکترون`;
  $('bowlInfoShellCount').textContent = `${toFa(shellCount)} لایه فعال`;
  $('bowlInfoConfig').textContent = configText(cfgList);
  $('bowlInfoRadius').textContent = `${toFa(atomR)} pm (تخمینی)`;
  $('bowlInfoNobleGas').textContent = nobleCoreText(el.z, cfgList);
  const ni = neutronInfo(el, atomState.isotopeA);
  if ($('bowlInfoNeutrons')) {
    $('bowlInfoNeutrons').textContent = ni.exact
      ? `${toFa(ni.neutrons)} (ایزوتوپ ${ni.label}، A = ${toFa(ni.A)}، Z = ${toFa(el.z)})`
      : `~${toFa(ni.neutrons)} (میانگین/تخمینی، بدون ایزوتوپ انتخابی)`;
  }
  const breakdown = sortSubshells(cfgList)
    .map((o) => `<span class="badge subshell-badge sub-${o.label[1]}">${o.label}${sup(o.e)} — ${toFa(o.e)} e⁻</span>`).join('');
  $('bowlSubshellBreakdownList').innerHTML = breakdown || '<span class="badge">—</span>';
  updateAtomPosterInfo(el, cfgList);
  const note = $('atomModeNote');
  if (note) note.textContent = ATOM_MODE_NOTES[atomState.mode] || '';
}

function updateAtomPosterInfo(el, cfgList) {
  const title = $('atomPosterTitle');
  if (title) title.textContent = `${el.en} (${el.sym}) - Atomic Number ${el.z}`;
  const box = $('atomPosterPanel');
  if (!box) return;
  const ni = neutronInfo(el, atomState.isotopeA);
  const neutrons = ni.neutrons;
  const shells = shellsOfConfig(cfgList);
  const shellCfg = Object.keys(shells).sort((a, b) => a - b).map((n) => shells[n]).join(' - ');
  const massTxt = el.mass >= 20 ? el.mass.toFixed(1) : el.mass.toFixed(2);
  const subTotals = ['s', 'p', 'd', 'f']
    .map((t) => ({ t, n: cfgList.filter((o) => o.label[1] === t).reduce((s, o) => s + o.e, 0) }))
    .filter((x) => x.n > 0);
  const grouped = subTotals.map((x) => `${x.t}=${x.n}`).join(' • ');
  let kind = `${el.block}-block element`;
  if (el.group === 18) kind = 'Noble Gas';
  else if (el.group === 17) kind = 'Halogen';
  else if (el.group === 1 && el.sym !== 'H') kind = 'Alkali Metal';
  else if (el.group === 2) kind = 'Alkaline Earth Metal';
  box.innerHTML = `
    <div class="atom-poster-col">
      <h4>NUCLEUS</h4>
      <p>Protons: <strong>${el.z}</strong></p>
      <p>Neutrons: <strong>${ni.exact ? neutrons : '~' + neutrons}</strong> <span class="atom-poster-note">${ni.exact ? `(${el.sym}-${ni.A}: N = A − Z = ${ni.A} − ${el.z})` : '(average / estimated)'}</span></p>
      <p>Atomic Mass:</p>
      <p><strong>${ni.exact ? `${ni.A} u (isotope)` : `~${massTxt} u (average)`}</strong></p>
    </div>
    <div class="atom-poster-col">
      <h4>ELECTRONS</h4>
      <p class="atom-poster-count">(${el.z} Total)</p>
      <p class="atom-poster-config">${configText(cfgList)}</p>
      <p>Grouped by Subshell:</p>
      <p class="atom-poster-grouped">${grouped}</p>
    </div>
    <div class="atom-poster-col">
      <h4>${el.en.toUpperCase()} <span>(${el.z}${el.sym})</span></h4>
      <p>Shell Configuration:</p>
      <p><strong>${shellCfg}</strong></p>
      <p class="atom-poster-kind">${kind} • Period ${el.period}</p>
    </div>`;
}

// 3D subshell atom (like the reference picture): a glowing nucleus in the middle,
// one luminous ring per shell (n) with a plaque "n = 1 (K Shell)", a bright arc for every
// subshell (s, p, d, f) with glossy cyan electrons side by side, and callout labels (1s², 2p⁶, ...)
// connected to each subshell arc with a thin leader line.
const SHELL_LETTERS = 'KLMNOPQ';
const RING_CYAN = 0x35d6f0;
const ARC_CYAN = 0x7df3ff;
const _glowTexCache = {};

function makeGlowTexture(color = '#38e8ff') {
  if (_glowTexCache[color]) return _glowTexCache[color];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(0.28, color + '99');
  grd.addColorStop(0.62, color + '2e');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _glowTexCache[color] = tex;
  return tex;
}

function makeGlowSprite(color, size) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture(color), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sp.scale.set(size, size, 1);
  return sp;
}

function makeNucleusCluster(scale = 1) {
  const nucleus = new THREE.Group();
  const NCL = 14;
  for (let i = 0; i < NCL; i++) {
    const y = 1 - (i / (NCL - 1)) * 2;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * 2.399963;
    const proton = i % 2 === 0;
    const s = makeSphere(0.078 * scale, proton ? 0xf0474f : 0xf1f5f9, {
      roughness: 0.28, metalness: 0.05,
      emissive: proton ? 0xb91c1c : 0x94a3b8, emissiveIntensity: 0.35,
    });
    s.position.set(Math.cos(th) * rr * 0.2 * scale, y * 0.155 * scale, Math.sin(th) * rr * 0.2 * scale);
    nucleus.add(s);
  }
  nucleus.add(makeGlowSprite('#ff5f6d', 1.1 * scale));
  return nucleus;
}

// نیم‌کره شیشه‌ای زیر هر حلقه (کاسه) با درخشش لبه‌ای
function makeBowlShell(rk) {
  const geo = new THREE.SphereGeometry(rk, 72, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(RING_CYAN) } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float a = 0.03 + pow(f, 2.2) * 0.34;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  return mesh;
}

function buildBowlObject(cfgList) {
  const group = new THREE.Group();
  const shells = shellsOfConfig(cfgList);
  const maxShell = Math.max(1, ...Object.keys(shells).map(Number));
  const rInner = 0.42, rOuter = 1.08;
  const rkOf = (n) => (maxShell > 1 ? rInner + ((rOuter - rInner) * (n - 1)) / (maxShell - 1) : 0.74);
  const spacing = maxShell > 1 ? (rOuter - rInner) / (maxShell - 1) : 0.34;
  const electronMeshes = [];
  const orbits = [];
  const callouts = [];
  const F_START = (152 * Math.PI) / 180; // front-left end of the ring
  const F_END = (10 * Math.PI) / 180;    // front-right end of the ring
  const gap = (7 * Math.PI) / 180;
  const eRMax = Math.max(0.04, Math.min(0.066, spacing * 0.58));

  for (let n = 1; n <= maxShell; n++) {
    const subs = sortSubshells(cfgList.filter((o) => +o.label[0] === n && o.e > 0));
    if (!subs.length) continue;
    const rk = rkOf(n);
    // luminous ring of this shell + soft glow band around it
    const ringLine = new THREE.Mesh(
      new THREE.RingGeometry(rk - 0.007, rk + 0.007, 180),
      new THREE.MeshBasicMaterial({ color: RING_CYAN, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ringLine.rotation.x = -Math.PI / 2;
    group.add(ringLine);
    const ringGlow = new THREE.Mesh(
      new THREE.RingGeometry(rk - 0.055, rk + 0.055, 180),
      new THREE.MeshBasicMaterial({ color: RING_CYAN, side: THREE.DoubleSide, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ringGlow.rotation.x = -Math.PI / 2;
    group.add(ringGlow);
    // translucent bowl under this ring (its rim is the ring itself)
    group.add(makeBowlShell(rk));
    // shell plaque on the front (bottom) of the ring: "n = 2 (L Shell)"
    const plaqueH = Math.max(0.085, Math.min(0.115, spacing * 0.72));
    const plaque = makeLabelSprite(`n = ${n} (${SHELL_LETTERS[n - 1] || '?'} Shell)`, {
      height: plaqueH, fontSize: 40, color: '#cdf6ff', bg: 'rgba(6,22,40,0.86)', border: 'rgba(56,232,255,0.55)',
    });
    plaque.position.set(0, -plaqueH * 1.15, rk + 0.03);
    plaque.renderOrder = 6;
    group.add(plaque);
    // subshell arcs on the front side of the ring
    const caps = subs.map((o) => SUBSHELL_CAP[o.label[1]]);
    const totalCap = caps.reduce((a, b) => a + b, 0);
    const usable = (F_START - F_END) - subs.length * gap;
    const unit = usable / Math.max(totalCap, 8); // a lone 1s² arc uses only part of the ring
    let a = F_START;
    subs.forEach((o, idx) => {
      const type = o.label[1];
      const span = caps[idx] * unit;
      const a1 = a - span;
      const mid = a1 + span / 2;
      a = a1 - gap;
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(rk - 0.02, rk + 0.02, 96, 1, -a, span),
        new THREE.MeshBasicMaterial({ color: ARC_CYAN, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
      );
      arc.rotation.x = -Math.PI / 2;
      arc.position.y = 0.002;
      group.add(arc);
      // electrons: glossy cyan spheres side by side on the arc (plus a soft halo each)
      const count = o.e;
      const pad = Math.min(span * 0.08, 0.14);
      const eSpan = Math.max(0.001, span - pad * 2);
      const gapE = eSpan / Math.max(1, count);
      const eR = Math.max(0.028, Math.min(eRMax, gapE * 0.42));
      for (let i = 0; i < count; i++) {
        const base = a1 + pad + eSpan * ((i + 0.5) / count);
        const e = makeSphere(eR, 0x2ee2fb, { emissive: 0x0891b2, emissiveIntensity: 0.95, roughness: 0.18, metalness: 0.05 });
        e.position.set(Math.cos(base) * rk, 0.02 + eR, Math.sin(base) * rk);
        e.visible = atomState.showElectrons;
        group.add(e);
        const halo = makeGlowSprite('#2ee2fb', eR * 4.2);
        halo.position.copy(e.position);
        halo.visible = atomState.showElectrons;
        group.add(halo);
        electronMeshes.push(e, halo);
        orbits.push({ mesh: e, halo, rk, base, amp: Math.min(eSpan / (count * 5), 0.028), speed: 1.15 + (n % 2 ? -0.35 : 0.35), phase: i * 1.7 + n * 0.9 });
      }
      // callout info (label text + anchor at the middle of the arc)
      const anchor = new THREE.Vector3(Math.cos(mid) * rk, 0.03, Math.sin(mid) * rk);
      callouts.push({ html: `${n}${type}<sup>${o.e}</sup>`, anchor, side: Math.cos(mid) >= 0 ? 'right' : 'left' });
    });
  }
  const nucleus = makeNucleusCluster(1.12);
  group.add(nucleus);
  return { group, electronMeshes, orbits, callouts };
}

function updateBowlElectrons(orbits, t) {
  for (const o of orbits) {
    const a = o.base + Math.sin(t * o.speed + o.phase) * o.amp;
    const x = Math.cos(a) * o.rk, z = Math.sin(a) * o.rk;
    o.mesh.position.x = x;
    o.mesh.position.z = z;
    if (o.halo) { o.halo.position.x = x; o.halo.position.z = z; }
  }
}

function atomNucleusText(el) {
  const ni = neutronInfo(el, atomState.isotopeA);
  return `Nucleus:<br>${el.z} Protons +<br>${ni.exact ? ni.neutrons : '~' + ni.neutrons} Neutrons ${ni.exact ? `(${ni.A} mass no.)` : '(average est.)'} (<sup>${ni.exact ? ni.A : '~'}</sup>${el.sym})`;
}

function buildAtomCalloutOverlay(callouts) {
  const labels = $('atomCalloutLabels'), svg = $('atomCalloutLines');
  if (!labels || !svg) return [];
  labels.innerHTML = '';
  svg.innerHTML = '';
  const NS = 'http://www.w3.org/2000/svg';
  return callouts.map((c) => {
    const el = document.createElement('div');
    el.className = 'atom-callout' + (c.fixedTop ? ' nucleus' : '');
    el.setAttribute('dir', 'ltr');
    el.innerHTML = c.html;
    labels.appendChild(el);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('stroke', 'rgba(140, 240, 255, 0.6)');
    line.setAttribute('stroke-width', '1.1');
    svg.appendChild(line);
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '2.2');
    dot.setAttribute('fill', '#a5f6ff');
    svg.appendChild(dot);
    return Object.assign({}, c, { el, line, dot });
  });
}

let _calloutVec = null;
function updateAtomCalloutPositions(items, camera, w, h) {
  if (!items || !items.length || !w || !h) return;
  if (!_calloutVec) _calloutVec = new THREE.Vector3();
  const v = _calloutVec;
  const padX = 14, topPad = 62, bottomPad = 34, minGap = 27;
  const cols = { left: [], right: [] };
  for (const it of items) {
    v.copy(it.anchor).project(camera);
    it.ax = (v.x * 0.5 + 0.5) * w;
    it.ay = (-v.y * 0.5 + 0.5) * h;
    if (it.fixedTop) {
      it.el.style.left = `${w - padX}px`;
      it.el.style.top = `${topPad - 8}px`;
      it.el.style.transform = 'translate(-100%, 0)';
      const bw = it.el.offsetWidth || 120;
      const bh = it.el.offsetHeight || 44;
      const sx = w - padX - bw - 6, sy = topPad - 8 + bh / 2;
      it.line.setAttribute('x1', sx.toFixed(1)); it.line.setAttribute('y1', sy.toFixed(1));
      it.line.setAttribute('x2', it.ax.toFixed(1)); it.line.setAttribute('y2', it.ay.toFixed(1));
      it.dot.setAttribute('cx', it.ax.toFixed(1)); it.dot.setAttribute('cy', it.ay.toFixed(1));
      continue;
    }
    (it.side === 'left' ? cols.left : cols.right).push(it);
  }
  for (const side of ['left', 'right']) {
    const list = cols[side].sort((a, b) => a.ay - b.ay);
    let y = topPad;
    for (const it of list) {
      it.ly = Math.max(it.ay, y);
      y = it.ly + minGap;
    }
    const maxY = h - bottomPad;
    const overflow = (list.length ? list[list.length - 1].ly : 0) - maxY;
    if (overflow > 0) {
      let prev = -Infinity;
      for (const it of list) {
        it.ly -= overflow;
        if (it.ly < topPad) it.ly = topPad;
        if (it.ly < prev + minGap) it.ly = prev + minGap;
        prev = it.ly;
      }
    }
    for (const it of list) {
      const lx = side === 'left' ? padX : w - padX;
      it.el.style.left = `${lx}px`;
      it.el.style.top = `${it.ly}px`;
      it.el.style.transform = side === 'left' ? 'translate(0, -50%)' : 'translate(-100%, -50%)';
      const bw = it.el.offsetWidth || 34;
      const sx = side === 'left' ? lx + bw + 4 : lx - bw - 4;
      it.line.setAttribute('x1', sx.toFixed(1)); it.line.setAttribute('y1', it.ly.toFixed(1));
      it.line.setAttribute('x2', it.ax.toFixed(1)); it.line.setAttribute('y2', it.ay.toFixed(1));
      it.dot.setAttribute('cx', it.ax.toFixed(1)); it.dot.setAttribute('cy', it.ay.toFixed(1));
    }
  }
}

function applyAtomLabels() {
  const on = atomState.labels && atomState.mode === 'bowl';
  const overlay = $('atomCalloutLabels'), svg = $('atomCalloutLines');
  if (overlay) overlay.style.display = on ? '' : 'none';
  if (svg) svg.style.display = on ? '' : 'none';
  if (atomState.ctx && atomState.ctx.labelsGroup) atomState.ctx.labelsGroup.visible = atomState.labels;
}

function buildBowlScene() {
  const container = $('bowl-scene-container');
  const el = ELEMENT_BY_Z.get(atomState.z);
  const cfgList = fillConfig(el.z);
  const cw = container.clientWidth || 600, ch = container.clientHeight || 440;
  const aspect = Math.max(0.5, cw / ch);
  const fov = 42;
  const tanHalf = Math.tan((fov / 2) * Math.PI / 180);
  const dist = Math.max(3.75, 1.45 / (tanHalf * Math.min(1, aspect)));
  const camPos = [0, dist * 0.62, dist * 0.82];
  const rig = createThreeScene(container, { camPos, fov });
  if (!rig) return;

  const root = new THREE.Group();
  rig.scene.add(root);
  const b = buildBowlObject(cfgList);
  root.add(b.group);
  const labelsGroup = new THREE.Group();
  root.add(labelsGroup);
  const callouts = [{ fixedTop: true, html: atomNucleusText(el), anchor: new THREE.Vector3(0, 0.16, 0) }].concat(b.callouts);
  const items = buildAtomCalloutOverlay(callouts);

  rig.homePos.set(camPos[0], camPos[1], camPos[2]);
  rig.homeTarget.set(0, -0.14, 0);
  rig.controls.target.copy(rig.homeTarget);
  rig.controls.update();
  rig.controls.minDistance = 2.4;
  rig.controls.maxDistance = 14;

  rig.update = (t) => {
    updateBowlElectrons(b.orbits, t);
    if (atomState.labels && atomState.mode === 'bowl') {
      updateAtomCalloutPositions(items, rig.camera, container.clientWidth, container.clientHeight);
    }
  };
  atomState.ctx = { rig, electronMeshes: b.electronMeshes, labelsGroup, points: null };
  applyAtomLabels();
  updateAtomCalloutPositions(items, rig.camera, container.clientWidth || cw, container.clientHeight || ch);
}

// ------------------------- Schrödinger electron cloud -------------------------
function gaussRandom() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
// Gamma sample (Marsaglia & Tsang), shape k >= 1
function gammaSample(k) {
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x, v;
    do { x = gaussRandom(); v = 1 + c * x; } while (v <= 0);
    v = v * v * v;
    const u = Math.random();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
// Sample a unit direction on the sphere with probability |Y_lm|^2 (rejection sampling)
function sampleOrbitalDirection(l) {
  const rnd = Math.random;
  for (;;) {
    const z = 2 * rnd() - 1;
    const phi = rnd() * Math.PI * 2;
    const rr = Math.sqrt(Math.max(0, 1 - z * z));
    const x = rr * Math.cos(phi), y = rr * Math.sin(phi);
    let f = 1;
    if (l === 0) {
      f = 1;
    } else if (l === 1) {
      const axis = Math.floor(rnd() * 3);
      f = axis === 0 ? x : axis === 1 ? y : z;
    } else if (l === 2) {
      const m = Math.floor(rnd() * 5);
      if (m === 0) f = 2 * x * y;
      else if (m === 1) f = 2 * y * z;
      else if (m === 2) f = 2 * x * z;
      else if (m === 3) f = x * x - y * y;
      else f = (3 * z * z - 1) / 2;
    } else {
      const m = Math.floor(rnd() * 7);
      if (m === 0) f = z * (5 * z * z - 3) / 2;
      else if (m === 1) f = x * (5 * z * z - 1) / 1.37;
      else if (m === 2) f = y * (5 * z * z - 1) / 1.37;
      else if (m === 3) f = 2.598 * z * (x * x - y * y);
      else if (m === 4) f = 5.196 * x * y * z;
      else if (m === 5) f = x * (x * x - 3 * y * y);
      else f = y * (3 * x * x - y * y);
    }
    if (rnd() < f * f) return [x, y, z];
  }
}

function buildCloudScene() {
  const container = $('bowl-scene-container');
  const el = ELEMENT_BY_Z.get(atomState.z);
  const cfgList = fillConfig(el.z);
  const maxN = Math.max(1, ...cfgList.map((o) => +o.label[0]));
  const cw = container.clientWidth || 600, ch = container.clientHeight || 400;
  const aspect = Math.max(0.5, cw / ch);
  const tanHalf = Math.tan((42 / 2) * Math.PI / 180);
  const outerR = 0.2 + 0.26 * (maxN - 1);
  const halfW = outerR * 1.2 + 0.3;
  const halfH = outerR * 1.65 + 0.3;
  const dist = Math.max(4.6, halfH / tanHalf, halfW / (tanHalf * aspect));
  const camPos = [0, dist * 0.36, dist * 0.93];
  const rig = createThreeScene(container, { camPos, fov: 42 });
  if (!rig) return;

  const root = new THREE.Group();
  rig.scene.add(root);
  const pos = [];
  const col = [];
  const cTmp = new THREE.Color();
  const POINTS_PER_E = 160;
  for (const o of sortSubshells(cfgList)) {
    const n = +o.label[0];
    const type = o.label[1];
    const l = SUBSHELL_L[type];
    const Rn = 0.2 + 0.26 * (n - 1);
    const scale = Rn / (2 * l + 2); // peak of r^(2l+2) exp(-r/scale) sits at Rn
    const k = 2 * l + 3;
    cTmp.setHex(SUB_COLORS[type]);
    const count = o.e * POINTS_PER_E;
    for (let i = 0; i < count; i++) {
      let r = gammaSample(k) * scale;
      while (r > Rn * 1.75) r = gammaSample(k) * scale; // cut the long tail of the distribution
      const [ux, uy, uz] = sampleOrbitalDirection(l);
      pos.push(ux * r, uy * r, uz * r);
      const shade = 0.85 + Math.random() * 0.35;
      col.push(cTmp.r * shade, cTmp.g * shade, cTmp.b * shade);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  cloud.visible = atomState.showElectrons;
  root.add(cloud);

  const nucleus = makeNucleusCluster(1.25);
  root.add(nucleus);

  const labelsGroup = new THREE.Group();
  root.add(labelsGroup);
  const lab = makeLabelSprite(`${el.sym} — ابر الکترونی ${el.fa}`, { height: 0.32, fontSize: 44 });
  lab.position.set(0, -outerR * 1.55 - 0.3, 0);
  labelsGroup.add(lab);
  labelsGroup.visible = atomState.labels;

  rig.homePos.set(camPos[0], camPos[1], camPos[2]);
  rig.homeTarget.set(0, -0.35, 0);
  rig.controls.target.copy(rig.homeTarget);
  rig.controls.update();

  rig.update = (t) => { cloud.rotation.y = t * 0.1; };
  atomState.ctx = { rig, electronMeshes: [], labelsGroup, points: cloud };
  applyAtomLabels();
}

function buildAtomScene() {
  if (atomState.mode === 'cloud') buildCloudScene();
  else buildBowlScene();
}

function initAtomModule() {
  if (initAtomModule.done) return;
  initAtomModule.done = true;

  const elSel = $('bowlElementSelect');
  elSel.innerHTML = ELEMENTS.map((e) => {
    return `<option value="${e.z}">${e.sym} — ${e.fa} (Z = ${e.z})</option>`;
  }).join('');
  elSel.value = String(atomState.z);
  const isoSel = $('isotopeSelect');
  const fillIsotopeSelect = () => {
    if (!isoSel) return;
    const el = ELEMENT_BY_Z.get(atomState.z);
    const list = isotopeList(el);
    isoSel.innerHTML = `<option value="">بدون ایزوتوپ — میانگین/تخمینی (N ≈ ${Math.max(0, Math.round(el.mass) - el.z)})</option>` +
      list.map((A) => `<option value="${A}">${el.sym}-${A} (A = ${A}، N = ${A - el.z})</option>`).join('');
    if (!list.includes(atomState.isotopeA)) atomState.isotopeA = null;
    isoSel.value = atomState.isotopeA ? String(atomState.isotopeA) : '';
  };
  fillIsotopeSelect();
  const modeSel = $('atomViewModeSelect');
  modeSel.value = atomState.mode;
  updateAtomInfo();
  buildAtomScene();

  elSel.addEventListener('change', () => {
    atomState.z = +elSel.value;
    atomState.isotopeA = null;
    fillIsotopeSelect();
    updateAtomInfo();
    buildAtomScene();
  });
  isoSel?.addEventListener('change', () => {
    atomState.isotopeA = isoSel.value ? +isoSel.value : null;
    updateAtomInfo();
    buildAtomScene();
  });
  modeSel.addEventListener('change', () => {
    atomState.mode = modeSel.value === 'cloud' ? 'cloud' : 'bowl';
    updateAtomInfo();
    buildAtomScene();
  });

  $('resetBowlCameraBtn').addEventListener('click', () => atomState.ctx?.rig.resetCamera());
  $('toggleBowlLabelsBtn').addEventListener('click', () => {
    atomState.labels = !atomState.labels;
    applyAtomLabels();
  });
  $('toggleBowlElectronsBtn').addEventListener('click', () => {
    atomState.showElectrons = !atomState.showElectrons;
    const c = atomState.ctx;
    if (!c) return;
    for (const m of c.electronMeshes) m.visible = atomState.showElectrons;
    if (c.points) c.points.visible = atomState.showElectrons;
  });
}

// =====================================================================
//  MODULE 1B — ION FORMATION (RADIUS CHANGE) & CRYSTAL LATTICE
// =====================================================================
const ION_CAT = {
  Li: { charge: 1, ionR: 76 }, Na: { charge: 1, ionR: 102 }, K: { charge: 1, ionR: 138 }, Rb: { charge: 1, ionR: 152 }, Cs: { charge: 1, ionR: 167 },
  Fr: { charge: 1, ionR: 180 }, Cu: { charge: 1, ionR: 77 }, Ag: { charge: 1, ionR: 115 }, Tl: { charge: 1, ionR: 150 },
  Be: { charge: 2, ionR: 45 }, Mg: { charge: 2, ionR: 72 }, Ca: { charge: 2, ionR: 100 }, Sr: { charge: 2, ionR: 118 }, Ba: { charge: 2, ionR: 135 },
  Ra: { charge: 2, ionR: 148 }, Mn: { charge: 2, ionR: 83 }, Fe: { charge: 2, ionR: 78 }, Co: { charge: 2, ionR: 75 }, Ni: { charge: 2, ionR: 69 },
  Zn: { charge: 2, ionR: 74 }, Cd: { charge: 2, ionR: 95 }, Pd: { charge: 2, ionR: 86 }, Hg: { charge: 2, ionR: 102 }, Pb: { charge: 2, ionR: 119 }, Eu: { charge: 2, ionR: 117 },
  Al: { charge: 3, ionR: 53.5 }, Sc: { charge: 3, ionR: 74.5 }, V: { charge: 3, ionR: 64 }, Cr: { charge: 3, ionR: 61.5 }, Ga: { charge: 3, ionR: 62 },
  Rh: { charge: 3, ionR: 66.5 }, Y: { charge: 3, ionR: 90 }, La: { charge: 3, ionR: 103 }, Pr: { charge: 3, ionR: 99 }, Nd: { charge: 3, ionR: 98.3 },
  Pm: { charge: 3, ionR: 97 }, Sm: { charge: 3, ionR: 95.8 }, Gd: { charge: 3, ionR: 93.8 }, Tb: { charge: 3, ionR: 92.3 }, Dy: { charge: 3, ionR: 91.2 },
  Ho: { charge: 3, ionR: 90.1 }, Er: { charge: 3, ionR: 89 }, Tm: { charge: 3, ionR: 88 }, Yb: { charge: 3, ionR: 86.8 }, Lu: { charge: 3, ionR: 86.1 },
  Ac: { charge: 3, ionR: 112 }, Es: { charge: 3, ionR: 92.8 }, Fm: { charge: 3, ionR: 92 }, Md: { charge: 3, ionR: 91 }, No: { charge: 3, ionR: 90 }, Lr: { charge: 3, ionR: 88.1 },
  Ti: { charge: 4, ionR: 60.5 }, Zr: { charge: 4, ionR: 72 }, Hf: { charge: 4, ionR: 71 }, Ge: { charge: 4, ionR: 53 }, Sn: { charge: 4, ionR: 69 },
  Mo: { charge: 4, ionR: 65 }, Tc: { charge: 4, ionR: 64.5 }, Ru: { charge: 4, ionR: 62 }, W: { charge: 4, ionR: 66 }, Re: { charge: 4, ionR: 63 },
  Os: { charge: 4, ionR: 63 }, Ir: { charge: 4, ionR: 62.5 }, Po: { charge: 4, ionR: 94 }, Ce: { charge: 4, ionR: 87 }, Th: { charge: 4, ionR: 94 },
  Pa: { charge: 4, ionR: 90 }, U: { charge: 4, ionR: 89 }, Np: { charge: 4, ionR: 87 }, Pu: { charge: 4, ionR: 86 }, Am: { charge: 4, ionR: 85 },
  Cm: { charge: 4, ionR: 85 }, Bk: { charge: 4, ionR: 83 }, Cf: { charge: 4, ionR: 82.1 },
  Nb: { charge: 4, ionR: 68 }, Ta: { charge: 4, ionR: 68 },
};
const ION_AN = {
  H: { charge: -1, ionR: 146 }, F: { charge: -1, ionR: 133 }, Cl: { charge: -1, ionR: 181 }, Br: { charge: -1, ionR: 196 }, I: { charge: -1, ionR: 220 },
  At: { charge: -1, ionR: 227 }, Au: { charge: -1, ionR: 202 },
  O: { charge: -2, ionR: 140 }, S: { charge: -2, ionR: 184 }, Se: { charge: -2, ionR: 198 }, Te: { charge: -2, ionR: 221 },
  N: { charge: -3, ionR: 146 },
  C: { charge: -4, ionR: 142 }, Si: { charge: -4, ionR: 204 },
};
// Ionic radii (pm, Shannon-type values) for elements with more than one common monatomic ion charge.
const ION_RADIUS_BY_CHARGE = {
  'Ti|2': 86, 'Ti|3': 67, 'Ti|4': 60.5, 'V|2': 79, 'V|3': 64, 'V|4': 58, 'V|5': 54,
  'Cr|2': 80, 'Cr|3': 61.5, 'Mn|2': 83, 'Mn|3': 64.5, 'Fe|2': 78, 'Fe|3': 64.5,
  'Co|2': 74.5, 'Co|3': 61, 'Ni|2': 69, 'Ni|3': 56, 'Cu|1': 77, 'Cu|2': 73,
  'Nb|3': 72, 'Nb|5': 64, 'Mo|4': 65, 'Mo|6': 59, 'Ru|3': 68, 'Ru|4': 62, 'Rh|3': 66.5,
  'Pd|2': 86, 'Pd|4': 61.5, 'Ag|1': 115, 'Ag|3': 75, 'W|4': 66, 'W|6': 60, 'Re|4': 63, 'Re|7': 53,
  'Os|4': 63, 'Ir|3': 68, 'Ir|4': 62.5, 'Pt|2': 80, 'Pt|4': 62.5, 'Au|1': 137, 'Au|3': 85, 'Hg|1': 119, 'Hg|2': 102,
  'Tl|1': 150, 'Tl|3': 88.5, 'Pb|2': 119, 'Pb|4': 77.5, 'Sn|2': 93, 'Sn|4': 69,
  'Ce|3': 101, 'Ce|4': 87, 'Pa|4': 90, 'Pa|5': 78, 'U|3': 102.5, 'U|4': 89, 'U|5': 76, 'U|6': 73,
  'Np|3': 101, 'Np|4': 87, 'Np|5': 75, 'Pu|3': 100, 'Pu|4': 86, 'Pu|5': 74, 'Sm|2': 122, 'Sm|3': 95.8,
  'Eu|2': 117, 'Eu|3': 94.7, 'Yb|2': 102, 'Yb|3': 86.8, 'H|1': 0, 'H|-1': 146,
};
function ionRadiusFor(sym, charge) {
  const key = `${sym}|${charge}`;
  if (ION_RADIUS_BY_CHARGE[key] !== undefined) return ION_RADIUS_BY_CHARGE[key];
  if (charge > 0 && ION_CAT[sym]?.charge === charge) return ION_CAT[sym].ionR;
  if (charge < 0 && ION_AN[sym]?.charge === charge) return ION_AN[sym].ionR;
  return null;
}
const ION_STRUCT_INFO = {
  rocksalt: { short: 'سنگ نمک', type: 'ساختار سنگ نمک (NaCl)' },
  cscl: { short: 'کلرید سزیم', type: 'ساختار کلرید سزیم (CsCl)' },
  zincblende: { short: 'بلندروی', type: 'ساختار بلندروی (ZnS)' },
  fluorite: { short: 'فلوریت', type: 'ساختار فلوریت (CaF₂)' },
  antifluorite: { short: 'آنتی‌فلوریت', type: 'ساختار آنتی‌فلوریت (Na₂O)' },
  corundum: { short: 'کوراندوم', type: 'ساختار کوراندوم (Al₂O₃)' },
  rutile: { short: 'روتیل', type: 'ساختار روتیل (TiO₂)' },
};

// ---------------------------------------------------------------------------
//  Unit-cell geometry of every structure (step = rC + rA = 1).
//  sites: [x, y, z, isCation]; vecs: lattice translation vectors; frame: cell frame.
// ---------------------------------------------------------------------------
function latticeModel(structure) {
  const sites = [];
  let vecs = null, frame = null;
  const addFcc = (a, isCat) => {
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) sites.push([(x - 0.5) * a, (y - 0.5) * a, (z - 0.5) * a, isCat]);
    for (const [x, y, z] of [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]]) {
      sites.push([(x - 0.5) * a, (y - 0.5) * a, (z - 0.5) * a, isCat]);
    }
  };

  if (structure === 'cscl') {
    const a = 2 / Math.sqrt(3);
    for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) sites.push([x * a, y * a, z * a, true]);
    sites.push([0, 0, 0, false]);
    vecs = [[a, 0, 0], [0, a, 0], [0, 0, a]];
    frame = { kind: 'cube', a, b: a, c: a };
  } else if (structure === 'zincblende' || structure === 'fluorite' || structure === 'antifluorite') {
    const a = 4 / Math.sqrt(3);
    const swap = structure === 'antifluorite';
    addFcc(a, !swap);
    if (structure === 'zincblende') {
      for (const [x, y, z] of [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]]) {
        sites.push([(x - 0.5) * a, (y - 0.5) * a, (z - 0.5) * a, swap]);
      }
    } else {
      for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) for (const z of [0.25, 0.75]) {
        sites.push([(x - 0.5) * a, (y - 0.5) * a, (z - 0.5) * a, swap]);
      }
    }
    vecs = [[a, 0, 0], [0, a, 0], [0, 0, a]];
    frame = { kind: 'cube', a, b: a, c: a };
  } else if (structure === 'rutile') {
    // tetragonal P4_2/mnm (TiO2): cations at (0,0,0) and (1/2,1/2,1/2), u = 0.305, c/a = 0.644
    const a = 1 / (Math.SQRT2 * 0.305), c = 0.644 * a, u = 0.305;
    const fracToCart = (fx, fy, fz) => [(fx - 0.5) * a, (fz - 0.5) * c, (fy - 0.5) * a];
    for (const [fx, fy, fz] of [[0, 0, 0], [0.5, 0.5, 0.5]]) sites.push([...fracToCart(fx, fy, fz), true]);
    for (const [fx, fy, fz] of [[u, u, 0], [1 - u, 1 - u, 0], [0.5 + u, 0.5 - u, 0.5], [0.5 - u, 0.5 + u, 0.5]]) sites.push([...fracToCart(fx, fy, fz), false]);
    vecs = [[a, 0, 0], [0, 0, a], [0, c, 0]];
    frame = { kind: 'cube', a, b: c, c: a };
  } else if (structure === 'corundum') {
    // hexagonal R-3c setting (Al2O3): zAl = 0.3522, xO = 0.3062, c/a = 2.73
    const a = 2.459, c = 6.714;
    const zAl = 0.3522, xO = 0.3062;
    const cent = [[0, 0, 0], [2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 2 / 3]];
    const hexToCart = (fx, fy, fz) => [a * ((fx - 0.5) - (fy - 0.5) * 0.5), c * (fz - 0.5), a * (fy - 0.5) * Math.sqrt(3) / 2];
    const mod1 = (v) => ((v % 1) + 1) % 1;
    const addSites = (base, isCat) => {
      for (const [tx, ty, tz] of cent) for (const [bx, by, bz] of base) {
        const q = hexToCart(mod1(bx + tx), mod1(by + ty), mod1(bz + tz));
        sites.push([q[0], q[1], q[2], isCat]);
      }
    };
    addSites([[0, 0, zAl], [0, 0, -zAl], [0, 0, 0.5 + zAl], [0, 0, 0.5 - zAl]], true);
    addSites([[xO, 0, 0.25], [0, xO, 0.25], [-xO, -xO, 0.25], [-xO, 0, 0.75], [0, -xO, 0.75], [xO, xO, 0.75]], false);
    vecs = [[a, 0, 0], [-a / 2, 0, a * Math.sqrt(3) / 2], [0, c, 0]];
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([fx, fy]) => { const q = hexToCart(fx, fy, 0); return [q[0], q[2]]; });
    frame = { kind: 'prism', corners, h: c };
  } else {
    // rocksalt (NaCl): cations on corners and face centers, anions on edge centers and body center
    const a = 2;
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) for (let k = 0; k <= 2; k++) {
      const halves = (i === 1 ? 1 : 0) + (j === 1 ? 1 : 0) + (k === 1 ? 1 : 0);
      sites.push([(i * 0.5 - 0.5) * a, (j * 0.5 - 0.5) * a, (k * 0.5 - 0.5) * a, halves % 2 === 0]);
    }
    vecs = [[a, 0, 0], [0, a, 0], [0, 0, a]];
    frame = { kind: 'cube', a, b: a, c: a };
  }
  return { sites, vecs, frame };
}

// Coordination numbers (cation : anion) counted from the actual nearest neighbours
// in a periodic supercell. cutoff = 1.12 × (shortest cation–anion distance).
const _coordCache = {};
function computeLatticeCoord(structure) {
  if (_coordCache[structure]) return _coordCache[structure];
  const { sites, vecs } = latticeModel(structure);
  const R = 2;
  const countAround = (centerIsCat) => {
    const center = sites.find((s) => s[3] === centerIsCat);
    const wantCat = !centerIsCat;
    // unique neighbour positions (unit-cell sites can repeat under periodic translations)
    const uniq = new Map();
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) {
      const tx = i * vecs[0][0] + j * vecs[1][0] + k * vecs[2][0];
      const ty = i * vecs[0][1] + j * vecs[1][1] + k * vecs[2][1];
      const tz = i * vecs[0][2] + j * vecs[1][2] + k * vecs[2][2];
      for (const s of sites) {
        if (s[3] !== wantCat) continue;
        const dx = s[0] + tx - center[0], dy = s[1] + ty - center[1], dz = s[2] + tz - center[2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d <= 1e-4) continue;
        const key = `${Math.round(dx * 1e4)},${Math.round(dy * 1e4)},${Math.round(dz * 1e4)}`;
        if (!uniq.has(key)) uniq.set(key, d);
      }
    }
    const dists = [...uniq.values()].sort((a, b) => a - b);
    const dMin = dists[0];
    const cutoff = dMin * 1.12;
    return dists.filter((d) => d <= cutoff + 1e-6).length;
  };
  const cnCat = countAround(true);
  const cnAn = countAround(false);
  const res = { coord: `${cnCat}:${cnAn}`, cnCat, cnAn };
  _coordCache[structure] = res;
  return res;
}
const STRUCTURE_COORD = {};
for (const key of Object.keys(ION_STRUCT_INFO)) {
  const res = computeLatticeCoord(key);
  STRUCTURE_COORD[key] = res;
  ION_STRUCT_INFO[key].coord = res.coord;
}
// Compounds whose listed structure is predicted from the group / periodic trend, not measured.
const PREDICTED_STRUCTURE_SYMS = new Set(['Fr', 'At', 'Es', 'Fm', 'Md', 'No', 'Lr', 'Bk', 'Cf']);
const IONIC_COMPOUND_RAW = [
  ['LiF', 'Li', 'F', 'rocksalt'], ['LiCl', 'Li', 'Cl', 'rocksalt'], ['LiBr', 'Li', 'Br', 'rocksalt'], ['LiI', 'Li', 'I', 'rocksalt'],
  ['Li2O', 'Li', 'O', 'antifluorite'], ['Li2S', 'Li', 'S', 'antifluorite'],
  ['NaCl', 'Na', 'Cl', 'rocksalt'], ['NaF', 'Na', 'F', 'rocksalt'], ['NaBr', 'Na', 'Br', 'rocksalt'], ['NaI', 'Na', 'I', 'rocksalt'],
  ['Na2O', 'Na', 'O', 'antifluorite'], ['Na2S', 'Na', 'S', 'antifluorite'],
  ['KF', 'K', 'F', 'rocksalt'], ['KCl', 'K', 'Cl', 'rocksalt'], ['KBr', 'K', 'Br', 'rocksalt'], ['KI', 'K', 'I', 'rocksalt'],
  ['K2O', 'K', 'O', 'antifluorite'], ['K2S', 'K', 'S', 'antifluorite'],
  ['RbF', 'Rb', 'F', 'rocksalt'], ['RbCl', 'Rb', 'Cl', 'rocksalt'], ['RbBr', 'Rb', 'Br', 'rocksalt'], ['RbI', 'Rb', 'I', 'rocksalt'],
  ['Rb2O', 'Rb', 'O', 'antifluorite'], ['Rb2S', 'Rb', 'S', 'antifluorite'],
  ['CsF', 'Cs', 'F', 'rocksalt'], ['CsCl', 'Cs', 'Cl', 'cscl'], ['CsBr', 'Cs', 'Br', 'cscl'], ['CsI', 'Cs', 'I', 'cscl'],
  ['Cs2O', 'Cs', 'O', 'antifluorite'],
  ['MgO', 'Mg', 'O', 'rocksalt'], ['MgS', 'Mg', 'S', 'rocksalt'], ['MgSe', 'Mg', 'Se', 'rocksalt'],
  ['CaO', 'Ca', 'O', 'rocksalt'], ['CaS', 'Ca', 'S', 'rocksalt'], ['CaSe', 'Ca', 'Se', 'rocksalt'], ['CaF2', 'Ca', 'F', 'fluorite'],
  ['SrO', 'Sr', 'O', 'rocksalt'], ['SrS', 'Sr', 'S', 'rocksalt'], ['SrSe', 'Sr', 'Se', 'rocksalt'], ['SrF2', 'Sr', 'F', 'fluorite'],
  ['BaO', 'Ba', 'O', 'rocksalt'], ['BaS', 'Ba', 'S', 'rocksalt'], ['BaSe', 'Ba', 'Se', 'rocksalt'], ['BaF2', 'Ba', 'F', 'fluorite'],
  ['AgF', 'Ag', 'F', 'rocksalt'], ['AgCl', 'Ag', 'Cl', 'rocksalt'], ['AgBr', 'Ag', 'Br', 'rocksalt'], ['AgI', 'Ag', 'I', 'rocksalt'],
  ['ZnO', 'Zn', 'O', 'zincblende'], ['ZnS', 'Zn', 'S', 'zincblende'], ['ZnSe', 'Zn', 'Se', 'zincblende'],
  ['FeO', 'Fe', 'O', 'rocksalt'], ['FeS', 'Fe', 'S', 'rocksalt'],
  ['CoO', 'Co', 'O', 'rocksalt'], ['NiO', 'Ni', 'O', 'rocksalt'], ['MnO', 'Mn', 'O', 'rocksalt'],
  ['PbO', 'Pb', 'O', 'rocksalt'], ['PbS', 'Pb', 'S', 'rocksalt'], ['PbSe', 'Pb', 'Se', 'rocksalt'], ['PbF2', 'Pb', 'F', 'fluorite'],
  // Representative ionic compounds for the other elements (real structures; predicted by group for Fr, At and 99 to 103)
  ['NaH', 'Na', 'H', 'rocksalt'], ['Be2C', 'Be', 'C', 'antifluorite'], ['Al2O3', 'Al', 'O', 'corundum'], ['Mg2Si', 'Mg', 'Si', 'antifluorite'],
  ['Sc2O3', 'Sc', 'O', 'corundum'], ['TiO2', 'Ti', 'O', 'rutile'], ['V2O3', 'V', 'O', 'corundum'], ['Cr2O3', 'Cr', 'O', 'corundum'],
  ['CuCl', 'Cu', 'Cl', 'zincblende'], ['Ga2O3', 'Ga', 'O', 'corundum'], ['GeO2', 'Ge', 'O', 'rutile'], ['YN', 'Y', 'N', 'rocksalt'],
  ['ZrO2', 'Zr', 'O', 'fluorite'], ['NbO2', 'Nb', 'O', 'rutile'], ['MoO2', 'Mo', 'O', 'rutile'], ['TcO2', 'Tc', 'O', 'rutile'],
  ['RuO2', 'Ru', 'O', 'rutile'], ['Rh2O3', 'Rh', 'O', 'corundum'], ['PdF2', 'Pd', 'F', 'rutile'], ['CdO', 'Cd', 'O', 'rocksalt'],
  ['SnO2', 'Sn', 'O', 'rutile'], ['Na2Te', 'Na', 'Te', 'antifluorite'], ['LaN', 'La', 'N', 'rocksalt'], ['CeO2', 'Ce', 'O', 'fluorite'],
  ['PrN', 'Pr', 'N', 'rocksalt'], ['NdN', 'Nd', 'N', 'rocksalt'], ['PmN', 'Pm', 'N', 'rocksalt'], ['SmN', 'Sm', 'N', 'rocksalt'],
  ['EuO', 'Eu', 'O', 'rocksalt'], ['GdN', 'Gd', 'N', 'rocksalt'], ['TbN', 'Tb', 'N', 'rocksalt'], ['DyN', 'Dy', 'N', 'rocksalt'],
  ['HoN', 'Ho', 'N', 'rocksalt'], ['ErN', 'Er', 'N', 'rocksalt'], ['TmN', 'Tm', 'N', 'rocksalt'], ['YbN', 'Yb', 'N', 'rocksalt'],
  ['LuN', 'Lu', 'N', 'rocksalt'], ['HfO2', 'Hf', 'O', 'fluorite'], ['TaO2', 'Ta', 'O', 'rutile'], ['WO2', 'W', 'O', 'rutile'],
  ['ReO2', 'Re', 'O', 'rutile'], ['OsO2', 'Os', 'O', 'rutile'], ['IrO2', 'Ir', 'O', 'rutile'], ['CsAu', 'Cs', 'Au', 'cscl'],
  ['HgF2', 'Hg', 'F', 'fluorite'], ['TlCl', 'Tl', 'Cl', 'cscl'], ['PoO2', 'Po', 'O', 'fluorite'], ['NaAt', 'Na', 'At', 'rocksalt'],
  ['FrCl', 'Fr', 'Cl', 'cscl'], ['RaF2', 'Ra', 'F', 'fluorite'], ['AcN', 'Ac', 'N', 'rocksalt'], ['ThO2', 'Th', 'O', 'fluorite'],
  ['PaO2', 'Pa', 'O', 'fluorite'], ['UO2', 'U', 'O', 'fluorite'], ['NpO2', 'Np', 'O', 'fluorite'], ['PuO2', 'Pu', 'O', 'fluorite'],
  ['AmO2', 'Am', 'O', 'fluorite'], ['CmO2', 'Cm', 'O', 'fluorite'], ['BkO2', 'Bk', 'O', 'fluorite'], ['CfO2', 'Cf', 'O', 'fluorite'],
  ['EsN', 'Es', 'N', 'rocksalt'], ['FmN', 'Fm', 'N', 'rocksalt'], ['MdN', 'Md', 'N', 'rocksalt'], ['NoN', 'No', 'N', 'rocksalt'], ['LrN', 'Lr', 'N', 'rocksalt'],
];
const IONIC_COMPOUNDS = IONIC_COMPOUND_RAW.map(([formula, cs, as, structure]) => {
  const cEl = ELEMENT_BY_SYM.get(cs), aEl = ELEMENT_BY_SYM.get(as);
  const c = ION_CAT[cs], a = ION_AN[as];
  const co = STRUCTURE_COORD[structure];
  return {
    formula, structure,
    coord: co.coord, cnCat: co.cnCat, cnAn: co.cnAn,
    type: ION_STRUCT_INFO[structure].type,
    predicted: PREDICTED_STRUCTURE_SYMS.has(cs) || PREDICTED_STRUCTURE_SYMS.has(as),
    cation: { sym: cs, fa: cEl.fa, charge: c.charge, atomR: atomRadiusPm(cEl), ionR: c.ionR, color: c.color },
    anion: { sym: as, fa: aEl.fa, charge: a.charge, atomR: atomRadiusPm(aEl), ionR: a.ionR, color: a.color },
  };
});
const ION_ELEMENT_SYMS = [...new Set(IONIC_COMPOUND_RAW.flatMap(([, c, a]) => [c, a]))]
  .sort((a, b) => ELEMENT_BY_SYM.get(a).z - ELEMENT_BY_SYM.get(b).z);
const NOBLE_FA = { He: 'هلیم', Ne: 'نئون', Ar: 'آرگون', Kr: 'کریپتون', Xe: 'زنون', Rn: 'رادون' };
const latticeState = { elemSym: 'Na', compoundIdx: 0, stage: 'ion', rig: null };

function compoundsForElement(sym) {
  return IONIC_COMPOUNDS.map((p, i) => ({ p, i })).filter(({ p }) => p.cation.sym === sym || p.anion.sym === sym);
}

// short reason when an element has no simple ionic lattice in the data
function ionMissingNote(sym) {
  const el = ELEMENT_BY_SYM.get(sym);
  if (!el) return 'برای این عنصر ترکیب یونی شناخته‌شده‌ای وجود ندارد.';
  if (NOBLE.some(([z]) => z === el.z)) {
    return `${el.fa} (${sym}) یک گاز نجیب است و ترکیب یونی نمی‌سازد؛ پس شبکه بلوری یونی ندارد.`;
  }
  if (el.z >= 104) {
    return `${el.fa} (${sym}) یک عنصر فوق‌سنگین است که فقط در مقدار بسیار کم ساخته شده و شبکه بلوری یونی شناخته‌شده‌ای ندارد.`;
  }
  return `برای ${el.fa} (${sym}) ترکیب یونی ساده با ساختار بلوری شناخته‌شده در این بخش وجود ندارد؛ ترکیب‌های رایج آن ساختار بلوری دیگری دارند یا بیشتر کووالانسی‌اند.`;
}

// electron configuration of the atom and of the ion that comes from it
function ionEndInfo(sym, charge) {
  const el = ELEMENT_BY_SYM.get(sym);
  const electrons = el.z - charge;
  const cfgList = charge > 0 ? ionConfigList(el, charge) : fillConfig(electrons);
  const shells = shellsOfConfig(cfgList);
  const noble = NOBLE.find(([z]) => z === electrons) || null;
  return { el, electrons, cfgList, shells, noble };
}

function latticeExplanation(p) {
  const c = ionLabel(p.cation.sym, p.cation.charge);
  const a = ionLabel(p.anion.sym, p.anion.charge);
  const cnC = toFa(p.cnCat), cnA = toFa(p.cnAn);
  const base = `یون ${c} (شعاع ${toFa(p.cation.ionR)} pm) از اتم ${p.cation.fa} (${toFa(p.cation.atomR)} pm) کوچک‌تر و یون ${a} (شعاع ${toFa(p.anion.ionR)} pm) از اتم ${p.anion.fa} (${toFa(p.anion.atomR)} pm) بزرگ‌تر است.`;
  const pred = p.predicted ? ' توجه: ساختار این ترکیب پیش‌بینی‌شده است (بر پایه گروه عنصر و روند تناوبی) و به‌طور تجربی تأیید نشده است.' : '';
  const countTxt = `شمارش همسایه‌های نزدیک در سلول واحد با فاصلهٔ تعریف‌شده (cutoff) نشان می‌دهد هر یون ${c} با ${cnC} یون ${a} و هر یون ${a} با ${cnA} یون ${c} احاطه شده است؛ پس عدد کوئوردیناسیون ${p.coord.split(':').map(toFa).join(':')} است.`;
  if (p.structure === 'cscl') {
    return `در شبکه بلوری ${p.formula}، هر یون ${c} در گوشه‌های مکعب و در مرکز هر مکعب یک یون ${a} قرار دارد. ${countTxt} ${base}${pred}`;
  }
  if (p.structure === 'zincblende') {
    return `در شبکه بلوری ${p.formula}، یون‌های ${c} آرایش مکعبی با وجوه مرکزی دارند و یون‌های ${a} در نصف حفره‌های چهاروجهی قرار می‌گیرند (${p.type}). ${countTxt} ${base}${pred}`;
  }
  if (p.structure === 'fluorite') {
    return `در شبکه بلوری ${p.formula}، یون‌های ${c} آرایش مکعبی با وجوه مرکزی دارند و یون‌های ${a} همهٔ حفره‌های چهاروجهی را پر می‌کنند (${p.type}). ${countTxt} ${base}${pred}`;
  }
  if (p.structure === 'antifluorite') {
    return `در شبکه بلوری ${p.formula}، یون‌های ${a} آرایش مکعبی با وجوه مرکزی دارند و یون‌های ${c} همهٔ حفره‌های چهاروجهی را پر می‌کنند (${p.type}). ${countTxt} ${base}${pred}`;
  }
  if (p.structure === 'corundum') {
    return `در شبکه بلوری ${p.formula}، یون‌های ${a} آرایش هگزاگونال فشرده دارند و یون‌های ${c} در دو سوم حفره‌های هشت‌وجهی قرار می‌گیرند (${p.type}). ${countTxt} ${base}${pred}`;
  }
  if (p.structure === 'rutile') {
    return `در شبکه بلوری ${p.formula}، کاتیون‌ها در مرکز هشت‌وجهی‌ها و آنیون‌ها با آرایش مثلثی احاطه شده‌اند (${p.type}). ${countTxt} ${base}${pred}`;
  }
  return `در شبکه بلوری ${p.formula}، یون‌های ${c} و ${a} به‌صورت متناوب در سه جهت فضا کنار هم قرار می‌گیرند (${p.type}). ${countTxt} ${base}${pred}`;
}

function ionEndSummary(sym, charge) {
  const info = ionEndInfo(sym, charge);
  const ionTxt = ionLabel(sym, charge);
  const name = ionNameFa(info.el, charge);
  const n = Math.abs(charge);
  const dirTxt = charge > 0 ? `${toFa(n)} الکترون از دست داد` : `${toFa(n)} الکترون گرفت`;
  const radiusTxt = charge > 0 ? 'شعاع آن کوچک‌تر شد' : 'شعاع آن بزرگ‌تر شد';
  const end = info.noble
    ? `به آرایش الکترونی گاز نجیب ${NOBLE_FA[info.noble[1]]} (${info.noble[1]}) رسید: ${ionTxt} ≈ [${info.noble[1]}]`
    : `آرایش الکترونی آن ${nobleCoreText(info.electrons, info.cfgList)} شد و به آرایش گاز نجیب نمی‌رسد`;
  return `${name} (${ionTxt}): اتم ${info.el.fa} ${dirTxt}، ${radiusTxt} و ${end}.`;
}

function ionFormationSummaryHtml(p) {
  return `<h4>نتیجه تشکیل یون‌ها</h4>
    <p><strong>کاتیون:</strong> ${escHtml(ionEndSummary(p.cation.sym, p.cation.charge))}</p>
    <p><strong>آنیون:</strong> ${escHtml(ionEndSummary(p.anion.sym, p.anion.charge))}</p>`;
}

// Selected monatomic ion charge of the chosen element (separate from oxidation states).
const ionChargeState = { sym: null, charge: null };
function fillIonChargeSelect() {
  const sel = $('ionChargeSelect');
  if (!sel) return;
  const el = ELEMENT_BY_SYM.get(latticeState.elemSym);
  const charges = (el?.ions || []).slice();
  if (!charges.length) {
    sel.innerHTML = '<option value="">—</option>';
    sel.disabled = true;
    ionChargeState.sym = latticeState.elemSym;
    ionChargeState.charge = null;
    return;
  }
  sel.disabled = false;
  const p = IONIC_COMPOUNDS[latticeState.compoundIdx];
  let preferred = null;
  if (p) {
    if (p.cation.sym === latticeState.elemSym) preferred = p.cation.charge;
    else if (p.anion.sym === latticeState.elemSym) preferred = p.anion.charge;
  }
  if (ionChargeState.sym === latticeState.elemSym && charges.includes(ionChargeState.charge)) preferred = ionChargeState.charge;
  if (!charges.includes(preferred)) preferred = charges[0];
  ionChargeState.sym = latticeState.elemSym;
  ionChargeState.charge = preferred;
  sel.innerHTML = charges.map((c) => `<option value="${c}">${ionLabel(el.sym, c)} — ${c > 0 ? 'کاتیون' : 'آنیون'} (بار ${c > 0 ? '+' : '−'}${toFa(Math.abs(c))})</option>`).join('');
  sel.value = String(preferred);
}
function updateIonChargeInfo() {
  const box = $('ionChargeInfo');
  if (!box) return;
  const el = ELEMENT_BY_SYM.get(latticeState.elemSym);
  const charge = ionChargeState.charge;
  if (!el || !charge) {
    box.innerHTML = '<p class="muted-text">برای این عنصر بار یون تک‌اتمی متداولی در این بخش ثبت نشده است.</p>';
    return;
  }
  const electrons = el.z - charge;
  const cfgList = charge > 0 ? ionConfigList(el, charge) : fillConfig(electrons);
  const r = ionRadiusFor(el.sym, charge);
  const ox = OX_STATES[el.sym] || [];
  const oxFa = ox.length ? ox.map((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + toFa(Math.abs(v))).join('، ') : '—';
  const ionListFa = el.ions.length ? el.ions.map((c) => `<span dir="ltr">${ionLabel(el.sym, c)}</span>`).join('، ') : '—';
  box.innerHTML = `<p><strong dir="ltr">${ionLabel(el.sym, charge)}</strong> — ${escHtml(ionNameFa(el, charge))} • شعاع یونی: <strong>${r !== null ? toFa(r) + ' pm' : 'ثبت‌نشده'}</strong> • الکترون‌ها: <strong>${toFa(electrons)}</strong> • آرایش: <strong dir="ltr">${nobleCoreText(electrons, cfgList)}</strong></p>
    <p style="margin-top:0.3rem">بارهای یون تک‌اتمی متداول این عنصر: ${ionListFa}</p>
    <p style="margin-top:0.3rem">عددهای اکسایش متداول (متفاوت از بار یون تک‌اتمی): ${oxFa}</p>
    <p class="rule-note" style="margin-top:0.3rem">نکته: بار یون تک‌اتمی همان تعداد الکترون جابه‌جاشده در تشکیل یون است؛ عدد اکسایش یک مفهوم شمارش بار در ترکیب است و همیشه با بار یون تک‌اتمی برابر نیست (مثلاً عدد اکسایش +۶ کروم در کرومات دیده می‌شود، نه یون Cr⁶⁺).</p>`;
}

function updateIonInfo() {
  const p = IONIC_COMPOUNDS[latticeState.compoundIdx];
  if (!p) {
    if ($('latFormulaText')) $('latFormulaText').textContent = '—';
    if ($('latCationSummary')) $('latCationSummary').textContent = '—';
    if ($('latAnionSummary')) $('latAnionSummary').textContent = '—';
    if ($('latCoordText')) $('latCoordText').textContent = '—';
    if ($('latTypeText')) $('latTypeText').textContent = '—';
    if ($('latticeExplanationText')) $('latticeExplanationText').textContent = ionMissingNote(latticeState.elemSym);
    if ($('ionPairComparisonBox')) $('ionPairComparisonBox').innerHTML = '';
    if ($('ionFormationSummary')) $('ionFormationSummary').innerHTML = '';
    fillIonChargeSelect();
    updateIonChargeInfo();
    return;
  }
  const c = ionLabel(p.cation.sym, p.cation.charge);
  const a = ionLabel(p.anion.sym, p.anion.charge);
  const cName = ionNameFa(ELEMENT_BY_SYM.get(p.cation.sym), p.cation.charge);
  const aName = ionNameFa(ELEMENT_BY_SYM.get(p.anion.sym), p.anion.charge);
  $('latFormulaText').textContent = p.formula;
  $('latCationSummary').textContent = `${c} — ${cName} (بار ${p.cation.charge > 0 ? '+' : '−'}${toFa(Math.abs(p.cation.charge))})`;
  $('latAnionSummary').textContent = `${a} — ${aName} (بار ${p.anion.charge > 0 ? '+' : '−'}${toFa(Math.abs(p.anion.charge))})`;
  $('latCoordText').textContent = `${p.coord.split(':').map(toFa).join(':')} (کاتیون : آنیون — از شمارش همسایه‌های نزدیک)`;
  $('latTypeText').textContent = `${p.type}${p.predicted ? ' — ساختار پیش‌بینی‌شده (تأییدنشده)' : ''}`;
  $('latticeExplanationText').textContent = latticeExplanation(p);
  fillIonChargeSelect();
  updateIonChargeInfo();
  $('ionPairComparisonBox').innerHTML = `
    <div class="info-item"><span>شعاع اتم ${p.cation.fa} → یون ${c}:</span><strong>${toFa(p.cation.atomR)} → ${toFa(p.cation.ionR)} pm</strong></div>
    <div class="info-item"><span>شعاع اتم ${p.anion.fa} → یون ${a}:</span><strong>${toFa(p.anion.atomR)} → ${toFa(p.anion.ionR)} pm</strong></div>`;
  $('ionFormationSummary').innerHTML = ionFormationSummaryHtml(p);
  const badge = $('latticeStageBadge');
  badge.textContent = latticeState.stage === 'ion'
    ? 'مرحله ۱: تشکیل یون و تغییر شعاع'
    : `مرحله ۲: شبکه بلوری ${p.formula} (${p.coord})`;
}

// ------------------------- shell-model picture (like the hand-drawn Na/Cl figure) -------------------------
function ringDotAngles(total) {
  const out = [];
  for (let i = 0; i < total; i++) out.push(15 + (150 / total) * (i + 0.5));
  return out;
}
function dotPoints(cx, cy, r, angles) {
  return angles.map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
function svgElectronDots(points, radius = 4.2) {
  return points.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="#22d3ee" stroke="#08131f" stroke-width="1.2"/>`).join('');
}
function nucleusSvg(cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="11" fill="rgba(251,113,133,0.22)" stroke="#fb7185" stroke-width="2"/>
    <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="16" font-weight="800" fill="#fecaca">+</text>`;
}
function shellLabelSvg(cx, cy, R, k, max, subsText, color) {
  const r = 16 + ((R - 16) * k) / max;
  const a = ((k % 2 ? -68 : -112) * Math.PI) / 180;
  const lx = cx + Math.cos(a) * (r + 11);
  const ly = cy + Math.sin(a) * (r + 11) + 4;
  return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${color}" stroke="#08131f" stroke-width="3.5" paint-order="stroke" style="direction:ltr">${subsText}</text>`;
}
function shellText(cfgList, k) {
  return sortSubshells(cfgList.filter((o) => +o.label[0] === k)).map((o) => `${o.label}${sup(o.e)}`).join(', ');
}

function buildIonRowSvg(p, side, row, yC) {
  const isCation = side === 'cat';
  const ion = isCation ? p.cation : p.anion;
  const el = ELEMENT_BY_SYM.get(ion.sym);
  const n = Math.abs(ion.charge);
  const atomCfg = fillConfig(el.z);
  const atomShells = shellsOfConfig(atomCfg);
  const atomMax = Math.max(1, ...Object.keys(atomShells).map(Number));
  const ionInfo = ionEndInfo(ion.sym, ion.charge);
  const ionMax = Math.max(1, ...Object.keys(ionInfo.shells).map(Number));
  const Ra = 84;
  const ratio = Math.max(0.55, Math.min(1.3, ion.ionR / ion.atomR));
  const Ri = Math.round(Ra * ratio);
  const xA = 185, xI = 520, xArrowA = 294, xArrowB = 442;
  const delay = (row * 0.4).toFixed(2);
  const ringR = (R, k, max) => 16 + ((R - 16) * k) / max;
  let out = '';

  // --- neutral atom ---
  out += `<g class="ion-atom" style="--d:${delay}s">`;
  for (let k = 1; k <= atomMax; k++) {
    const r = ringR(Ra, k, atomMax);
    out += `<circle cx="${xA}" cy="${yC}" r="${r.toFixed(1)}" fill="none" stroke="#7dd3fc" stroke-width="2" opacity="0.8"/>`;
    out += shellLabelSvg(xA, yC, Ra, k, atomMax, shellText(atomCfg, k), '#fde68a');
  }
  out += nucleusSvg(xA, yC);
  const atomVal = atomShells[atomMax] || 0;
  const atomPts = dotPoints(xA, yC, Ra, ringDotAngles(atomVal));
  const flyFrom = isCation ? atomPts.slice(0, Math.min(n, atomVal)) : [];
  out += svgElectronDots(isCation ? atomPts.slice(Math.min(n, atomVal)) : atomPts, 4.2);
  out += '</g>';

  // --- element caption on the left ---
  out += `<g class="ion-atom" style="--d:${delay}s">
    <text x="46" y="${yC - 8}" text-anchor="middle" font-size="30" font-weight="800" fill="#fde68a" style="direction:ltr">${el.sym}</text>
    <text x="46" y="${yC + 14}" text-anchor="middle" font-size="14" font-weight="700" fill="#93c5fd">${toFa(el.z)}</text>
    <text x="46" y="${yC + 36}" text-anchor="middle" font-size="12.5" fill="#cbd5e1">اتم ${el.fa}</text>
  </g>`;

  // --- arrow with the number of transferred electrons ---
  const nFa = n === 1 ? 'یک' : toFa(n);
  out += `<g class="ion-fade" style="--d:${(0.45 + row * 0.4).toFixed(2)}s">
    <line x1="${xArrowA}" y1="${yC}" x2="${xArrowB - 18}" y2="${yC}" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/>
    <polygon points="${xArrowB - 24},${yC - 13} ${xArrowB},${yC} ${xArrowB - 24},${yC + 13}" fill="#38bdf8"/>
    <text x="${(xArrowA + xArrowB) / 2}" y="${yC - 20}" text-anchor="middle" font-size="28" font-weight="800" fill="#7dd3fc" style="direction:ltr">${isCation ? '−' : '+'}${toFa(n)} e⁻</text>
    <text x="${(xArrowA + xArrowB) / 2}" y="${yC + 32}" text-anchor="middle" font-size="13.5" fill="#e2e8f0">${isCation ? 'از دست دادن' : 'گرفتن'} ${nFa} الکترون</text>
  </g>`;

  // --- ion ---
  out += `<g class="ion-pop" style="--d:${(1.35 + row * 0.4).toFixed(2)}s">`;
  for (let k = 1; k <= ionMax; k++) {
    const r = ringR(Ri, k, ionMax);
    out += `<circle cx="${xI}" cy="${yC}" r="${r.toFixed(1)}" fill="none" stroke="#fda4af" stroke-width="2" opacity="0.85"/>`;
    out += shellLabelSvg(xI, yC, Ri, k, ionMax, shellText(ionInfo.cfgList, k), '#fecdd3');
  }
  out += nucleusSvg(xI, yC);
  const ionVal = ionInfo.shells[ionMax] || 0;
  const ionPts = dotPoints(xI, yC, Ri, ringDotAngles(ionVal));
  const dotR = Ri < 62 ? 3.6 : 4.2;
  out += svgElectronDots(isCation ? ionPts : ionPts.slice(Math.min(n, ionVal)), dotR);
  out += '</g>';

  // --- moving electron(s) ---
  const flyStart = 0.72 + row * 0.4;
  const flyDur = 0.8;
  if (isCation) {
    flyFrom.forEach(([sx, sy], i) => {
      const ex = xArrowB - 4, ey = yC - i * 7;
      const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 48;
      const begin = (flyStart + i * 0.14).toFixed(2);
      out += `<circle r="5" fill="#22d3ee" stroke="#08131f" stroke-width="1.5" opacity="0">
        <animateMotion dur="${flyDur}s" begin="${begin}s" fill="freeze" path="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex} ${ey}"/>
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.75;1" dur="${flyDur}s" begin="${begin}s" fill="freeze"/>
      </circle>`;
    });
  } else {
    ionPts.slice(0, Math.min(n, ionVal)).forEach(([ex, ey], i) => {
      const sx = xArrowA + 8, sy = yC;
      const mx = (sx + ex) / 2, my = Math.min(sy, ey) - 48;
      const begin = (flyStart + i * 0.14).toFixed(2);
      out += `<circle r="5" fill="#22d3ee" stroke="#08131f" stroke-width="1.5" opacity="0">
        <animateMotion dur="${flyDur}s" begin="${begin}s" fill="freeze" path="M ${sx} ${sy} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}"/>
        <animate attributeName="opacity" values="0;1;1;1" keyTimes="0;0.1;0.9;1" dur="${flyDur}s" begin="${begin}s" fill="freeze"/>
      </circle>`;
    });
  }

  // --- result text on the right ---
  const xR = 768;
  const ionName = ionNameFa(el, ion.charge);
  const shortName = ionName.replace(/^یون /, '');
  const coreTxt = ionInfo.noble ? `[${ionInfo.noble[1]}]` : nobleCoreText(ionInfo.electrons, ionInfo.cfgList);
  const subNum = ionInfo.noble ? `<tspan dy="7" font-size="16">${toFa(ionInfo.noble[0])}</tspan>` : '';
  const cap1 = ionInfo.noble
    ? `${isCation ? 'کاتیون' : 'آنیون'} ${shortName} — هم‌الکترون`
    : `${isCation ? 'کاتیون' : 'آنیون'} ${shortName}`;
  const cap2 = ionInfo.noble ? `با گاز نجیب ${NOBLE_FA[ionInfo.noble[1]]}` : 'به آرایش گاز نجیب نمی‌رسد';
  out += `<g class="ion-fade" style="--d:${(1.7 + row * 0.4).toFixed(2)}s">
    <text x="${xR}" y="${yC - 8}" text-anchor="middle" font-size="${ionInfo.noble ? 30 : 25}" font-weight="800" fill="#fb7185" style="direction:ltr">${ionLabel(el.sym, ion.charge)} ≈ ${coreTxt}${subNum}</text>
    <text x="${xR}" y="${yC + 24}" text-anchor="middle" font-size="13.5" fill="#fecdd3">${escHtml(cap1)}</text>
    <text x="${xR}" y="${yC + 46}" text-anchor="middle" font-size="13.5" fill="#fecdd3">${escHtml(cap2)}</text>
  </g>`;
  return out;
}

function renderIonCompare() {
  const host = $('ionCompareStage');
  if (!host) return;
  const p = IONIC_COMPOUNDS[latticeState.compoundIdx];
  if (!p) {
    host.innerHTML = `<div class="detail-placeholder">${escHtml(ionMissingNote(latticeState.elemSym))}</div>`;
    return;
  }
  const catName = ionNameFa(ELEMENT_BY_SYM.get(p.cation.sym), p.cation.charge).replace(/^یون /, '');
  const anName = ionNameFa(ELEMENT_BY_SYM.get(p.anion.sym), p.anion.charge).replace(/^یون /, '');
  const title = `تشکیل یون ${catName} (${ionLabel(p.cation.sym, p.cation.charge)}) و ${anName} (${ionLabel(p.anion.sym, p.anion.charge)}) از طریق انتقال الکترون`;
  host.innerHTML = `<svg class="ion-svg" viewBox="0 0 900 540" role="img" aria-label="نمودار تشکیل یون و تغییر شعاع">
    <text x="450" y="26" text-anchor="middle" font-size="17" font-weight="800" fill="#fca5a5">${escHtml(title)}</text>
    ${buildIonRowSvg(p, 'cat', 0, 152)}
    ${buildIonRowSvg(p, 'an', 1, 404)}
  </svg>`;
}

// ------------------------- 3D crystal lattice -------------------------
const LATTICE_CATION_COLOR = 0x24b8cc;
const LATTICE_ANION_COLOR = 0xc2532f;

function buildLatticeScene() {
  const container = $('lattice-scene-container');
  const p = IONIC_COMPOUNDS[latticeState.compoundIdx];
  if (!container || !p) return;
  const rig = createThreeScene(container, { camPos: [7.5, 5.5, 11.5], fov: 45 });
  if (!rig) return;

  const rC = p.cation.ionR / 110, rA = p.anion.ionR / 110;
  const step = rC + rA;
  const lattice = new THREE.Group();
  rig.scene.add(lattice);

  // unit-cell sites of this structure, scaled so the nearest contact = rC + rA
  const model = latticeModel(p.structure);
  const atoms = model.sites.map(([x, y, z, isCat]) => [x * step, y * step, z * step, isCat]);
  const cellEdge = (sx, sy, sz, yOff = 0) => {
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(sx, sy, sz));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fd2e8, transparent: true, opacity: 0.34 }));
    lines.position.y = yOff;
    lattice.add(lines);
  };
  const prismEdge = (corners2d, h) => {
    const pts = [];
    for (let i = 0; i < corners2d.length; i++) {
      const [x0, z0] = corners2d[i], [x1, z1] = corners2d[(i + 1) % corners2d.length];
      pts.push(x0, -h / 2, z0, x1, -h / 2, z1);
      pts.push(x0, h / 2, z0, x1, h / 2, z1);
      pts.push(x0, -h / 2, z0, x0, h / 2, z0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lattice.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fd2e8, transparent: true, opacity: 0.34 })));
  };
  if (model.frame.kind === 'prism') {
    prismEdge(model.frame.corners.map(([x, z]) => [x * step, z * step]), model.frame.h * step);
  } else {
    cellEdge(model.frame.a * step, model.frame.b * step, model.frame.c * step);
  }

  const cLabel = ionLabel(p.cation.sym, p.cation.charge);
  const aLabel = ionLabel(p.anion.sym, p.anion.charge);
  // do not let two spheres of the same ion overlap (close packed O2- in rutile and corundum)
  let minSameC = Infinity, minSameA = Infinity;
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    if (atoms[i][3] !== atoms[j][3]) continue;
    const dd = Math.hypot(atoms[i][0] - atoms[j][0], atoms[i][1] - atoms[j][1], atoms[i][2] - atoms[j][2]);
    if (atoms[i][3]) minSameC = Math.min(minSameC, dd); else minSameA = Math.min(minSameA, dd);
  }
  const dispC = Math.min(rC * 0.97, minSameC * 0.48), dispA = Math.min(rA * 0.97, minSameA * 0.48);
  for (const [x, y, z, isCat] of atoms) {
    const radius = isCat ? dispC : dispA;
    const m = makeSphere(radius, isCat ? LATTICE_CATION_COLOR : LATTICE_ANION_COLOR, {
      roughness: 0.3, metalness: 0.12,
      emissive: isCat ? LATTICE_CATION_COLOR : LATTICE_ANION_COLOR, emissiveIntensity: 0.16,
    });
    m.position.set(x, y, z);
    lattice.add(m);
  }

  const bbox = new THREE.Box3().setFromObject(lattice);
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());
  const hx = size.x / 2, hy = size.y / 2, hz = size.z / 2;
  const unit = Math.max(hx, hy, hz);
  const titleH = Math.min(0.85, Math.max(0.34, unit * 0.15));
  const legendH = titleH * 0.8;

  // title at the top, like the textbook picture: "ZnS (CN 4 : 4)"
  const title = makeLabelSprite(`${p.formula} (CN ${p.coord.replace(':', ' : ')})${p.predicted ? ' • predicted' : ''}`, { height: titleH, fontSize: 46, color: '#e2f6ff', bg: 'rgba(5,14,27,0)', border: null });
  title.position.set(center.x, center.y + hy + titleH * 1.1, center.z);
  rig.scene.add(title);
  // small legend at the bottom
  const catLab = makeLabelSprite(`${cLabel} — کاتیون`, { height: legendH, fontSize: 40, color: '#a5f3fc' });
  const anLab = makeLabelSprite(`${aLabel} — آنیون`, { height: legendH, fontSize: 40, color: '#fdba74' });
  const legendY = center.y - hy - hz * 0.35 - legendH * 1.6;
  catLab.position.set(center.x - Math.max(hx, 0.6) * 0.75, legendY, center.z);
  anLab.position.set(center.x + Math.max(hx, 0.6) * 0.75, legendY, center.z);
  rig.scene.add(catLab, anLab);

  const cw = container.clientWidth || 600, ch = container.clientHeight || 400;
  const aspect = Math.max(0.5, cw / ch);
  const tanHalf = Math.tan((45 / 2) * Math.PI / 180);
  const elev = Math.atan2(0.3, 0.88);
  const vertHalf = hy * Math.cos(elev) + Math.max(hx, hz) * Math.sin(elev) + Math.max(titleH * 1.8, legendH * 2.4);
  const horizHalf = Math.hypot(hx, hz);
  const dist = Math.max(4.5, vertHalf / tanHalf, horizHalf / (tanHalf * aspect)) * 1.04;
  const camPos = [dist * 0.36, dist * 0.3 + center.y, dist * 0.88];
  rig.homePos.set(camPos[0], camPos[1], camPos[2]);
  rig.homeTarget.set(center.x, center.y, center.z);
  rig.camera.position.copy(rig.homePos);
  rig.controls.target.copy(rig.homeTarget);
  rig.controls.update();
  rig.camera.far = Math.max(300, dist * 6);
  rig.camera.updateProjectionMatrix();

  rig.update = (t) => { lattice.rotation.y = t * 0.28 + 0.4; };
  latticeState.rig = rig;
}

function setLatticeStage(stage, { rebuild = false } = {}) {
  latticeState.stage = stage;
  const compareHost = $('ionCompareStage');
  const latCont = $('lattice-scene-container');
  const isIon = stage === 'ion';
  if (compareHost) compareHost.style.display = isIon ? '' : 'none';
  if (latCont) latCont.style.display = isIon ? 'none' : '';
  if (isIon) {
    // the lattice is hidden on this stage: free its WebGL resources until it is shown again
    if (latticeState.rig) { destroyRig(latticeState.rig); latticeState.rig = null; }
    renderIonCompare();
  } else if (!IONIC_COMPOUNDS[latticeState.compoundIdx]) {
    if (latticeState.rig) { destroyRig(latticeState.rig); latticeState.rig = null; }
    if (latCont) latCont.innerHTML = `<div class="detail-placeholder" style="padding:1rem">${escHtml(ionMissingNote(latticeState.elemSym))}</div>`;
  } else {
    if (rebuild || !latticeState.rig) {
      buildLatticeScene();
    } else {
      latticeState.rig.resize();
    }
  }
  updateIonInfo();
  setTimeout(resizeAllRigs, 80);
}

function fillIonCompoundSelect() {
  const list = compoundsForElement(latticeState.elemSym);
  const sel = $('latticePairSelect');
  if (!list.length) {
    sel.innerHTML = '<option value="">—</option>';
    latticeState.compoundIdx = -1;
    sel.value = '';
    return;
  }
  sel.innerHTML = list.map(({ p, i }) => `<option value="${i}">${p.formula} — ${ION_STRUCT_INFO[p.structure].short}</option>`).join('');
  if (!list.some(({ i }) => i === latticeState.compoundIdx)) latticeState.compoundIdx = list[0].i;
  sel.value = String(latticeState.compoundIdx);
}

function initIonLatticeModule() {
  if (initIonLatticeModule.done) return;
  initIonLatticeModule.done = true;
  const elSel = $('ionElementSelect');
  elSel.innerHTML = ELEMENTS.map((e) => {
    return `<option value="${e.sym}">${e.sym} — ${e.fa} (${toFa(e.z)})</option>`;
  }).join('');
  if (!ELEMENTS.some((e) => e.sym === latticeState.elemSym)) latticeState.elemSym = 'Na';
  elSel.value = latticeState.elemSym;
  fillIonCompoundSelect();

  elSel.addEventListener('change', () => {
    latticeState.elemSym = elSel.value;
    latticeState.compoundIdx = -1;
    fillIonCompoundSelect();
    setLatticeStage(latticeState.stage, { rebuild: true });
  });
  $('latticePairSelect').addEventListener('change', (e) => {
    if (e.target.value === '' || isNaN(+e.target.value)) return;
    latticeState.compoundIdx = +e.target.value;
    setLatticeStage(latticeState.stage, { rebuild: true });
  });
  $('replayIonFormationBtn').addEventListener('click', () => setLatticeStage('ion'));
  $('showIonStageBtn').addEventListener('click', () => setLatticeStage('ion'));
  $('transitionToLatticeStageBtn').addEventListener('click', () => setLatticeStage('lattice'));
  $('resetLatticeCameraBtn').addEventListener('click', () => latticeState.rig?.resetCamera());
  $('ionChargeSelect')?.addEventListener('change', (e) => {
    const v = +e.target.value;
    if (!isFinite(v) || v === 0) return;
    ionChargeState.charge = v;
    updateIonChargeInfo();
  });
  setLatticeStage('ion');
}
// =====================================================================
//  MODULE 2 — LEWIS STRUCTURES & 3D MOLECULE GEOMETRY
// =====================================================================
const uniSub = (s) => String(s).replace(/\d/g, (d) => SUB_DIGITS[+d]);
const ATOM_HEX = { H: '#f8fafc', C: '#94a3b8', N: '#60a5fa', O: '#f87171', S: '#facc15', F: '#4ade80', Cl: '#34d399', Br: '#fb923c', P: '#fb923c', Si: '#a3b3c7', Xe: '#38bdf8', B: '#fb7185', I: '#a78bfa' };

// atoms: [symbol, drawX, drawY, x3d, y3d, z3d]
const MOLECULES = [
  {
    formula: 'CH4', name: 'متان', scope: 'single', geometry: 'چهاروجهی', angle: '109.5°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 8, bp: 4,
    note: 'کربن چهار پیوند یگانه با چهار هیدروژن دارد و هیچ جفت‌الکترون ناپیوندی روی اتم‌ها نیست. چهار پیوند در فضای سه‌بعدی به‌صورت چهاروجهی قرار می‌گیرند و زاویه پیوند ۱۰۹.۵ درجه است.',
    atoms: [['C', 0, 0, 0, 0, 0], ['H', 0, 1, 0.92, 0.92, 0.92], ['H', 0, -1, -0.92, -0.92, 0.92], ['H', -1, 0, 0.92, -0.92, -0.92], ['H', 1, 0, -0.92, 0.92, -0.92]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: {},
  },
  {
    formula: 'NH3', name: 'آمونیاک', scope: 'single', geometry: 'هرمی مثلثی', angle: '107°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 8, bp: 3,
    note: 'نیتروژن سه پیوند یگانه و یک جفت‌الکترون ناپیوندی دارد. وجود جفت‌الکترون ناپیوندی، زاویه پیوند را از ۱۰۹.۵ به حدود ۱۰۷ درجه کاهش می‌دهد و مولکول قطبی می‌شود.',
    atoms: [['N', 0, 0.2, 0, 0.3, 0], ['H', -0.95, -0.5, -1.12, -0.55, 0.5], ['H', 0.95, -0.5, 1.12, -0.55, 0.5], ['H', 0, -1.05, 0, -0.78, -1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: { 0: 2 },
  },
  {
    formula: 'H2O', name: 'آب', scope: 'single', geometry: 'خمیده (V شکل)', angle: '104.5°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 8, bp: 2,
    note: 'اکسیژن دو پیوند یگانه و دو جفت‌الکترون ناپیوندی دارد. دافعه شدید جفت‌های ناپیوندی، زاویه پیوند را به ۱۰۴.۵ درجه می‌رساند.',
    atoms: [['O', 0, 0.15, 0, 0.3, 0], ['H', -0.85, -0.45, -1.08, -0.45, 0.52], ['H', 0.85, -0.45, 1.08, -0.45, 0.52]],
    bonds: [[0, 1, 1], [0, 2, 1]], lp: { 0: 4 },
  },
  {
    formula: 'CO2', name: 'دی‌اکسید کربن', scope: 'single', geometry: 'خطی', angle: '180°',
    bondType: 'کووالانسی دوگانه — ناقطبی (پیوندها قطبی، مولکول ناقطبی)', valence: 16, bp: 4,
    note: 'کربن با هر اکسیژن یک پیوند دوگانه دارد و هر اکسیژن دو جفت‌الکترون ناپیوندی دارد. دو قطب مخالف در دو سوی مخالف هم اثر یکدیگر را خنثی می‌کنند، پس مولکول ناقطبی است.',
    atoms: [['C', 0, 0, 0, 0, 0], ['O', -1, 0, -1.6, 0, 0], ['O', 1, 0, 1.6, 0, 0]],
    bonds: [[0, 1, 2], [0, 2, 2]], lp: { 1: 4, 2: 4 },
  },
  {
    formula: 'BF3', name: 'تری‌فلوئورید بور', scope: 'single', geometry: 'مسطح مثلثی', angle: '120°',
    bondType: 'کووالانسی یگانه — ناقطبی (پیوندها قطبی، مولکول ناقطبی)', valence: 24, bp: 3,
    note: 'بور سه پیوند یگانه دارد و هر فلوئور سه جفت‌الکترون ناپیوندی. سه پیوند در یک صفحه با زاویه ۱۲۰ درجه‌اند و تقارن مولکول، قطبیت را خنثی می‌کند.',
    atoms: [['B', 0, 0, 0, 0, 0], ['F', 0, 1, 0, 1.55, 0], ['F', -0.87, -0.5, -1.35, -0.78, 0], ['F', 0.87, -0.5, 1.35, -0.78, 0]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: { 1: 6, 2: 6, 3: 6 },
  },
  {
    formula: 'SO3', name: 'تری‌اکسید گوگرد', scope: 'single', geometry: 'مسطح مثلثی', angle: '120°',
    bondType: 'کووالانسی دوگانه — ناقطبی', valence: 24, bp: 6,
    note: 'گوگرد سه پیوند دوگانه با سه اکسیژن دارد و هر اکسیژن دو جفت‌الکترون ناپیوندی دارد. ساختار مسطح مثلثی و ناقطبی است.',
    atoms: [['S', 0, 0, 0, 0, 0], ['O', 0, 1, 0, 1.6, 0], ['O', -0.87, -0.5, -1.4, -0.8, 0], ['O', 0.87, -0.5, 1.4, -0.8, 0]],
    bonds: [[0, 1, 2], [0, 2, 2], [0, 3, 2]], lp: { 1: 4, 2: 4, 3: 4 },
  },
  {
    formula: 'NF3', name: 'تری‌فلوئورید نیتروژن', scope: 'single', geometry: 'هرمی مثلثی', angle: '107.1°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 26, bp: 3,
    note: 'نیتروژن یک جفت‌الکترون ناپیوندی دارد و هر فلوئور سه جفت. مجموع الکترون‌های ظرفیت برابر ۵ + ۳×۷ = ۲۶ الکترون است؛ ۶ الکترون در سه پیوند و ۲۰ الکترون در جفت‌های ناپیوندی قرار دارد.',
    atoms: [['N', 0, 0.2, 0, 0.3, 0], ['F', -0.95, -0.5, -1.2, -0.6, 0.5], ['F', 0.95, -0.5, 1.2, -0.6, 0.5], ['F', 0, -1.05, 0, -0.85, -1.15]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: { 0: 2, 1: 6, 2: 6, 3: 6 },
  },
  {
    formula: 'HCN', name: 'هیدروژن سیانید', scope: 'single', geometry: 'خطی', angle: '180°',
    bondType: 'کووالانسی (یگانه + سه‌گانه) — قطبی', valence: 10, bp: 4,
    note: 'بین کربن و نیتروژن یک پیوند سه‌گانه وجود دارد. نیتروژن یک جفت‌الکترون ناپیوندی دارد و هر سه اتم روی یک خط راست قرار می‌گیرند.',
    atoms: [['H', -1.5, 0, -2, 0, 0], ['C', 0, 0, 0, 0, 0], ['N', 1.35, 0, 1.75, 0, 0]],
    bonds: [[0, 1, 1], [1, 2, 3]], lp: { 2: 2 },
  },
  {
    formula: 'O3', name: 'اوزون', scope: 'single', geometry: 'خمیده (V شکل)', angle: '116.8°',
    bondType: 'کووالانسی (یگانه + دوگانه با رزونانس) — قطبی', valence: 18, bp: 3,
    note: 'ساختار اوزون رزونانسی است: یکی از پیوندهای O–O دوگانه و دیگری یگانه است. اکسیژن مرکزی یک جفت‌الکترون ناپیوندی دارد و مولکول خمیده و قطبی است.',
    atoms: [['O', 0, 0.15, 0, 0.25, 0], ['O', -0.95, -0.4, -1.15, -0.55, 0.35], ['O', 0.95, -0.4, 1.15, -0.55, 0.35]],
    bonds: [[0, 1, 2], [0, 2, 1]], lp: { 0: 2, 1: 4, 2: 6 },
  },
  {
    formula: 'NO2', name: 'دی‌اکسید نیتروژن', scope: 'single', geometry: 'خمیده (V شکل)', angle: '134°',
    bondType: 'کووالانسی (یگانه + دوگانه) — قطبی با الکترون تک', valence: 17, bp: 3,
    note: 'تعداد الکترون‌های ظرفیت NO2 فرد است (۱۷ الکترون)؛ بنابراین نیتروژن یک الکترون تک‌جفت‌نشده دارد و مولکول رادیکالی و قطبی است.',
    atoms: [['N', 0, 0.1, 0, 0.2, 0], ['O', -0.95, -0.35, -1.2, -0.45, 0.3], ['O', 0.95, -0.35, 1.2, -0.45, 0.3]],
    bonds: [[0, 1, 2], [0, 2, 1]], lp: { 0: 1, 1: 4, 2: 6 },
  },
  {
    formula: 'SO2', name: 'دی‌اکسید گوگرد', scope: 'single', geometry: 'خمیده (V شکل)', angle: '119°',
    bondType: 'کووالانسی دوگانه — قطبی', valence: 18, bp: 4,
    note: 'گوگرد دو پیوند دوگانه با اکسیژن‌ها و یک جفت‌الکترون ناپیوندی دارد. زاویه پیوند حدود ۱۱۹ درجه است و مولکول قطبی است.',
    atoms: [['S', 0, 0.2, 0, 0.3, 0], ['O', -0.95, -0.5, -1.1, -0.6, 0.45], ['O', 0.95, -0.5, 1.1, -0.6, 0.45]],
    bonds: [[0, 1, 2], [0, 2, 2]], lp: { 0: 2, 1: 4, 2: 4 },
  },
  {
    formula: 'H2S', name: 'سولفید هیدروژن', scope: 'single', geometry: 'خمیده (V شکل)', angle: '92.1°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 8, bp: 2,
    note: 'گوگرد دو پیوند یگانه و دو جفت‌الکترون ناپیوندی دارد. به دلیل بزرگ بودن اتم گوگرد، زاویه پیوند به ۹۲ درجه نزدیک می‌شود.',
    atoms: [['S', 0, 0.15, 0, 0.3, 0], ['H', -0.85, -0.45, -1.05, -0.45, 0.55], ['H', 0.85, -0.45, 1.05, -0.45, 0.55]],
    bonds: [[0, 1, 1], [0, 2, 1]], lp: { 0: 4 },
  },
  {
    formula: 'COCl2', name: 'فسژن (کربونیل کلرید)', scope: 'single', geometry: 'مسطح مثلثی', angle: '120°',
    bondType: 'کووالانسی (دوگانه + یگانه) — قطبی', valence: 24, bp: 4,
    note: 'کربن یک پیوند دوگانه با اکسیژن و دو پیوند یگانه با کلر دارد. هر کلر سه جفت‌الکترون ناپیوندی و اکسیژن دو جفت دارد؛ سه اتم متصل به کربن در یک صفحه‌اند.',
    atoms: [['C', 0, 0, 0, 0, 0], ['O', 0, 1, 0, 1.4, 0], ['Cl', -0.9, -0.6, -1.55, -0.55, 0.3], ['Cl', 0.9, -0.6, 1.55, -0.55, 0.3]],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], lp: { 1: 4, 2: 6, 3: 6 },
  },
  {
    formula: 'CH2O', name: 'فرمالدهید', scope: 'single', geometry: 'مسطح مثلثی', angle: '120°',
    bondType: 'کووالانسی (دوگانه + یگانه) — قطبی', valence: 12, bp: 4,
    note: 'کربن مرکزی یک پیوند دوگانه با اکسیژن و دو پیوند یگانه با هیدروژن دارد. اکسیژن دو جفت‌الکترون ناپیوندی دارد و کل مولکول مسطح است.',
    atoms: [['C', 0, 0, 0, 0, 0], ['O', 0, 1, 0, 1.45, 0], ['H', -0.9, -0.55, -1.15, -0.65, 0.2], ['H', 0.9, -0.55, 1.15, -0.65, 0.2]],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], lp: { 1: 4 },
  },
  {
    formula: 'CCl4', name: 'تتراکلرید کربن', scope: 'single', geometry: 'چهاروجهی', angle: '109.5°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 32, bp: 4,
    note: 'کربن چهار پیوند یگانه با کلر دارد و هر کلر سه جفت‌الکترون ناپیوندی. تقارن چهاروجهی، قطبیت پیوندهای C–Cl را خنثی می‌کند.',
    atoms: [['C', 0, 0, 0, 0, 0], ['Cl', 0, 1, 1.45, 1.45, 1.45], ['Cl', 0, -1, -1.45, -1.45, 1.45], ['Cl', -1, 0, 1.45, -1.45, -1.45], ['Cl', 1, 0, -1.45, 1.45, -1.45]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: { 1: 6, 2: 6, 3: 6, 4: 6 },
  },
  {
    formula: 'SF6', name: 'هگزافلوئورید گوگرد', scope: 'single', geometry: 'هشت‌وجهی', angle: '90°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 48, bp: 6,
    note: 'گوگرد شش پیوند یگانه با شش فلوئور دارد و هر فلوئور سه جفت‌الکترون ناپیوندی. شش پیوند در فضای سه‌بعدی به‌صورت هشت‌وجهی با زاویه ۹۰ درجه قرار دارند.',
    atoms: [['S', 0, 0, 0, 0, 0], ['F', 0, 1, 0, 1.6, 0], ['F', 0, -1, 0, -1.6, 0], ['F', -1, 0, -1.6, 0, 0], ['F', 1, 0, 1.6, 0, 0], ['F', -0.72, 0.72, 0, 0, 1.6], ['F', 0.72, -0.72, 0, 0, -1.6]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1]], lp: { 1: 6, 2: 6, 3: 6, 4: 6, 5: 6, 6: 6 },
  },
  {
    formula: 'PCl5', name: 'پنتاکلرید فسفر', scope: 'single', geometry: 'دوهرمی مثلثی', angle: '90° و 120°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 40, bp: 5,
    note: 'فسفر پنج پیوند یگانه با پنج کلر دارد. سه پیوند در یک صفحه (زاویه ۱۲۰ درجه) و دو پیوند عمود بر آن صفحه (زاویه ۹۰ درجه) قرار می‌گیرند.',
    atoms: [['P', 0, 0, 0, 0, 0], ['Cl', 0, 1, 0, 1.6, 0], ['Cl', 0, -1, 0, -1.6, 0], ['Cl', -1, 0, 1.6, 0, 0], ['Cl', 1, 0, -0.8, 0, 1.39], ['Cl', 0.75, 0.75, -0.8, 0, -1.39]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1]], lp: { 1: 6, 2: 6, 3: 6, 4: 6, 5: 6 },
  },
  {
    formula: 'XeF4', name: 'تترافلوئورید زنون', scope: 'single', geometry: 'مسطح مربعی', angle: '90°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 36, bp: 4,
    note: 'زنون چهار پیوند یگانه با چهار فلوئور دارد و دو جفت‌الکترون ناپیوندی روی زنون می‌ماند. چهار فلوئور در یک صفحه به‌شکل مربع قرار دارند و زاویه پیوند ۹۰ درجه است.',
    atoms: [['Xe', 0, 0, 0, 0, 0], ['F', 0, 1, 0, 0, -1.65], ['F', 0, -1, 0, 0, 1.65], ['F', -1, 0, -1.65, 0, 0], ['F', 1, 0, 1.65, 0, 0]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: { 0: 4, 1: 6, 2: 6, 3: 6, 4: 6 },
  },
  {
    formula: 'HCl', name: 'کلرید هیدروژن', scope: 'single', geometry: 'خطی (دو اتمی)', angle: '180°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 8, bp: 1,
    note: 'یک پیوند یگانه بین هیدروژن و کلر وجود دارد و کلر سه جفت‌الکترون ناپیوندی دارد. به دلیل اختلاف الکترونگاتیوی، مولکول قطبی است.',
    atoms: [['H', -1, 0, -0.85, 0, 0], ['Cl', 1, 0, 0.65, 0, 0]],
    bonds: [[0, 1, 1]], lp: { 1: 6 },
  },
  {
    formula: 'HF', name: 'فلوئورید هیدروژن', scope: 'single', geometry: 'خطی (دو اتمی)', angle: '180°',
    bondType: 'کووالانسی یگانه — قطبی قوی', valence: 8, bp: 1,
    note: 'فلوئور سه جفت‌الکترون ناپیوندی دارد و پیوند H–F به دلیل الکترونگاتیوی زیاد فلوئور، به‌شدت قطبی است و پیوند هیدروژنی می‌سازد.',
    atoms: [['H', -1, 0, -0.75, 0, 0], ['F', 1, 0, 0.55, 0, 0]],
    bonds: [[0, 1, 1]], lp: { 1: 6 },
  },
  {
    formula: 'N2', name: 'نیتروژن', scope: 'single', geometry: 'خطی (دو اتمی)', angle: '180°',
    bondType: 'کووالانسی سه‌گانه — ناقطبی', valence: 10, bp: 3,
    note: 'دو اتم نیتروژن با یک پیوند سه‌گانه به هم وصل‌اند و هر اتم یک جفت‌الکترون ناپیوندی دارد. پیوند سه‌گانه بسیار قوی است.',
    atoms: [['N', -0.55, 0, -0.62, 0, 0], ['N', 0.55, 0, 0.62, 0, 0]],
    bonds: [[0, 1, 3]], lp: { 0: 2, 1: 2 },
  },
  {
    formula: 'C2H4', name: 'اتن', scope: 'multi', geometry: 'مسطح (اطراف پیوند دوگانه)', angle: '120°',
    bondType: 'کووالانسی (دوگانه + یگانه) — ناقطبی', valence: 12, bp: 6,
    note: 'دو مرکز کربنی با یک پیوند دوگانه به هم وصل‌اند و هر کربن دو پیوند یگانه با هیدروژن دارد. هر شش اتم در یک صفحه قرار می‌گیرند و زاویه‌ها ۱۲۰ درجه‌اند.',
    atoms: [['C', -0.55, 0, -0.72, 0, 0], ['C', 0.55, 0, 0.72, 0, 0], ['H', -1.15, 0.7, -1.35, 0.78, 0], ['H', -1.15, -0.7, -1.35, -0.78, 0], ['H', 1.15, 0.7, 1.35, 0.78, 0], ['H', 1.15, -0.7, 1.35, -0.78, 0]],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], lp: {},
  },
  {
    formula: 'C2H2', name: 'استیلن', scope: 'multi', geometry: 'خطی', angle: '180°',
    bondType: 'کووالانسی (سه‌گانه + یگانه) — ناقطبی', valence: 10, bp: 5,
    note: 'دو کربن با پیوند سه‌گانه به هم وصل‌اند و هر کربن یک پیوند یگانه با هیدروژن دارد. هر چهار اتم روی یک خط راست قرار می‌گیرند.',
    atoms: [['H', -1.4, 0, -2.1, 0, 0], ['C', -0.55, 0, -0.65, 0, 0], ['C', 0.55, 0, 0.65, 0, 0], ['H', 1.4, 0, 2.1, 0, 0]],
    bonds: [[0, 1, 1], [1, 2, 3], [2, 3, 1]], lp: {},
  },
  {
    formula: 'H2O2', name: 'هیدروژن پراکسید', scope: 'multi', geometry: 'کتابی (غیرمسطح)', angle: '94.8°',
    bondType: 'کووالانسی یگانه — قطبی', valence: 14, bp: 3,
    note: 'دو مرکز اکسیژن با پیوند یگانه O–O به هم وصل‌اند و هر اکسیژن یک پیوند با هیدروژن و دو جفت‌الکترون ناپیوندی دارد. مولکول به دلیل پیوند O–O غیرمسطح است.',
    atoms: [['O', -0.5, 0, -0.6, -0.1, 0.35], ['O', 0.5, 0, 0.6, -0.1, -0.35], ['H', -1.1, 0.55, -1.25, 0.55, 0.95], ['H', 1.1, 0.55, 1.25, 0.55, -0.95]],
    bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]], lp: { 0: 4, 1: 4 },
  },
  {
    formula: 'XeF2', name: 'دی‌فلوئورید زنون', scope: 'single', geometry: 'خطی', angle: '180°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 22, bp: 2,
    note: 'زنون دو پیوند یگانه با فلوئورها دارد و سه جفت‌الکترون ناپیوندی روی زنون می‌ماند؛ این سه جفت در صفحه عمود بر محور F–Xe–F قرار می‌گیرند.',
    atoms: [['Xe', 0, 0, 0, 0, 0], ['F', -1, 0, -1.65, 0, 0], ['F', 1, 0, 1.65, 0, 0]],
    bonds: [[0, 1, 1], [0, 2, 1]], lp: { 0: 6, 1: 6, 2: 6 },
  },
  {
    formula: 'SiH4', name: 'سیلان', scope: 'single', geometry: 'چهاروجهی', angle: '109.5°',
    bondType: 'کووالانسی یگانه — ناقطبی', valence: 8, bp: 4,
    note: 'سیلیسیم چهار پیوند یگانه با هیدروژن دارد. ساختار آن مانند متان چهاروجهی است و جفت‌الکترون ناپیوندی ندارد.',
    atoms: [['Si', 0, 0, 0, 0, 0], ['H', 0, 1, 0.95, 0.95, 0.95], ['H', 0, -1, -0.95, -0.95, 0.95], ['H', -1, 0, 0.95, -0.95, -0.95], ['H', 1, 0, -0.95, 0.95, -0.95]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: {},
  },
];

const molState = { idx: 0, scope: 'all', query: '' };
const lewisView = { timer: null, rig: null };

function drawLewisDiagram(mol) {
  const stage = $('lewisDiagramStage');
  const W = 460, H = 320, cx = W / 2, cy = H / 2, scale = 92;
  const atoms = mol.atoms;
  const pos = atoms.map((a) => [cx + a[1] * scale, cy - a[2] * scale]);
  const atomR = (i) => (atoms[i][0] === 'H' ? 15 : 17);
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;max-height:320px;display:block" xmlns="http://www.w3.org/2000/svg" role="img">`;

  // bonds
  for (const [i, j, order] of mol.bonds) {
    const [x1, y1] = pos[i];
    const [x2, y2] = pos[j];
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const sx = x1 + ux * (atomR(i) + 2), sy = y1 + uy * (atomR(i) + 2);
    const ex = x2 - ux * (atomR(j) + 2), ey = y2 - uy * (atomR(j) + 2);
    const nx = -uy, ny = ux; // perpendicular
    const offsets = order === 1 ? [0] : order === 2 ? [-3.6, 3.6] : [-6, 0, 6];
    for (const off of offsets) {
      svg += `<line x1="${(sx + nx * off).toFixed(1)}" y1="${(sy + ny * off).toFixed(1)}" x2="${(ex + nx * off).toFixed(1)}" y2="${(ey + ny * off).toFixed(1)}" stroke="#9fc5e8" stroke-width="${order === 1 ? 3 : 2.6}" stroke-linecap="round"/>`;
    }
  }

  // lone-pair electrons
  for (let i = 0; i < atoms.length; i++) {
    const lp = mol.lp[i] || 0;
    if (!lp) continue;
    const [ax, ay] = pos[i];
    const nbAngles = mol.bonds
      .filter((b) => b[0] === i || b[1] === i)
      .map((b) => { const j = b[0] === i ? b[1] : b[0]; return Math.atan2(pos[j][1] - ay, pos[j][0] - ax); })
      .sort((a, b) => a - b);
    let base;
    if (nbAngles.length === 0) {
      base = -Math.PI / 2;
    } else {
      let bestGap = -1, bestStart = 0;
      for (let k = 0; k < nbAngles.length; k++) {
        const a1 = nbAngles[k];
        const a2 = k + 1 < nbAngles.length ? nbAngles[k + 1] : nbAngles[0] + Math.PI * 2;
        const gap = a2 - a1;
        if (gap > bestGap) { bestGap = gap; bestStart = a1; }
      }
      base = bestStart + bestGap / 2;
    }
    const pairs = Math.floor(lp / 2);
    const odd = lp % 2;
    const spread = pairs >= 3 ? 0.66 : 0.42;
    const angles = [];
    if (nbAngles.length === 0 && pairs > 1) {
      for (let k = 0; k < pairs; k++) angles.push(base + (k * Math.PI * 2) / pairs);
    } else {
      for (let k = 0; k < pairs; k++) angles.push(base + (k - (pairs - 1) / 2) * spread * 2);
    }
    if (odd) angles.push(base + (pairs > 0 ? 0 : 0));
    const dist = 27;
    angles.forEach((ang, idx) => {
      if (odd && idx === angles.length - 1 && lp === 1) {
        svg += `<circle cx="${(ax + Math.cos(ang) * (dist - 4)).toFixed(1)}" cy="${(ay + Math.sin(ang) * (dist - 4)).toFixed(1)}" r="3" fill="#fbbf24"/>`;
        return;
      }
      const px = ax + Math.cos(ang) * dist, py = ay + Math.sin(ang) * dist;
      const tx = -Math.sin(ang), ty = Math.cos(ang);
      svg += `<circle cx="${(px + tx * 4.2).toFixed(1)}" cy="${(py + ty * 4.2).toFixed(1)}" r="2.7" fill="#38e8ff"/>`;
      svg += `<circle cx="${(px - tx * 4.2).toFixed(1)}" cy="${(py - ty * 4.2).toFixed(1)}" r="2.7" fill="#38e8ff"/>`;
    });
  }

  // atom circles + labels
  atoms.forEach((a, i) => {
    const [x, y] = pos[i];
    const r = atomR(i);
    const col = ATOM_HEX[a[0]] || '#e2e8f0';
    svg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#07182c" stroke="${col}" stroke-width="2.4"/>`;
    svg += `<text x="${x.toFixed(1)}" y="${(y + 5.4).toFixed(1)}" text-anchor="middle" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${a[0].length > 1 ? 13 : 16}" font-weight="800" fill="${col}">${escHtml(a[0])}</text>`;
  });
  svg += '</svg>';
  stage.innerHTML = svg;
}

function updateMoleculeInfo(mol) {
  $('molFormulaText').textContent = uniSub(mol.formula);
  $('molNameText').textContent = mol.name;
  $('molGeometryText').textContent = mol.geometry;
  $('molAngleText').textContent = mol.angle;
  $('molBondTypeText').textContent = mol.bondType;
  $('molValenceTotalText').textContent = `${toFa(mol.valence)} e⁻`;
  const le = mol.valence - 2 * mol.bp;
  const lpPairs = Math.floor(le / 2), odd = le % 2;
  $('molPairsText').textContent = `${toFa(mol.bp)} پیوندی / ${toFa(lpPairs)} ناپیوندی${odd ? ' + ۱ الکترون تک' : ''}`;
  $('molPatternNoteBox').innerHTML = `<h4>نکته ساختار</h4><p>${escHtml(mol.note)}</p>`;
}

function buildMoleculeScene(mol) {
  const container = $('molecule3DStage');
  const rig = createThreeScene(container, { camPos: [0, 1.9, 8.2], fov: 45 });
  if (!rig) { lewisView.rig = null; return; }
  lewisView.rig = rig;
  const group = new THREE.Group();
  rig.scene.add(group);
  const SCALE = 1.12;
  const pts = mol.atoms.map((a) => new THREE.Vector3(a[3], a[4], a[5]).multiplyScalar(SCALE));
  const up = new THREE.Vector3(0, 1, 0);
  for (const [i, j, order] of mol.bonds) {
    const pa = pts[i], pb = pts[j];
    const dir = new THREE.Vector3().subVectors(pb, pa);
    const len = dir.length();
    const dn = dir.clone().normalize();
    let perp = new THREE.Vector3().crossVectors(dn, up);
    if (perp.lengthSq() < 0.01) perp = new THREE.Vector3().crossVectors(dn, new THREE.Vector3(1, 0, 0));
    perp.normalize();
    const offsets = order === 1 ? [0] : order === 2 ? [-0.12, 0.12] : [-0.2, 0, 0.2];
    const rTube = order === 1 ? 0.07 : 0.052;
    for (const off of offsets) {
      const geo = new THREE.CylinderGeometry(rTube, rTube, len, 10);
      const mat = new THREE.MeshStandardMaterial({ color: 0xa8bed4, roughness: 0.4, metalness: 0.25 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pa).addScaledVector(dn, len / 2).addScaledVector(perp, off);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dn);
      group.add(m);
    }
  }
  mol.atoms.forEach((a, i) => {
    const st = atomStyle(a[0]);
    const radius = st.r * 0.64;
    const mesh = makeSphere(radius, st.color, { roughness: 0.3, metalness: 0.15, emissive: st.color, emissiveIntensity: 0.18 });
    mesh.position.copy(pts[i]);
    group.add(mesh);
    if (a[0] !== 'C' && a[0] !== 'H') {
      const lab = makeLabelSprite(a[0], { height: 0.27, fontSize: 42, bg: 'rgba(6,20,38,0.45)', border: null });
      lab.position.copy(pts[i]).add(new THREE.Vector3(0, radius + 0.28, 0));
      group.add(lab);
    }
  });
  rig.update = (t) => { group.rotation.y = t * 0.32; };
}

function setLewisView(mode, caption) {
  const split = $('lewisDiagramStage').parentElement;
  const l = $('lewisDiagramStage'), m = $('molecule3DStage');
  if (mode === 'lewis') {
    l.style.display = ''; m.style.display = 'none'; split.style.gridTemplateColumns = '1fr';
  } else if (mode === '3d') {
    l.style.display = 'none'; m.style.display = ''; split.style.gridTemplateColumns = '1fr';
  } else {
    l.style.display = ''; m.style.display = ''; split.style.gridTemplateColumns = '';
  }
  if (caption) $('lewisStatusCaption').textContent = caption;
  setTimeout(() => { resizeAllRigs(); }, 40);
}

function showMolecule(idx) {
  const mol = MOLECULES[idx];
  if (!mol) return;
  molState.idx = idx;
  updateMoleculeInfo(mol);
  drawLewisDiagram(mol);
  buildMoleculeScene(mol);
  $('lewisStatusCaption').textContent = `نمایش ${uniSub(mol.formula)} (${mol.name}): ساختار لوئیس و مدل سه‌بعدی با هندسه ${mol.geometry}.`;
}

function rebuildMoleculeSelect() {
  const q = molState.query.trim().toLowerCase();
  const list = MOLECULES.filter((m) => {
    if (molState.scope !== 'all' && m.scope !== molState.scope) return false;
    if (!q) return true;
    return m.formula.toLowerCase().includes(q) || m.name.includes(molState.query.trim()) || m.geometry.includes(molState.query.trim()) || m.name.toLowerCase().includes(q);
  });
  const sel = $('moleculeSelect');
  if (!list.length) {
    sel.innerHTML = '<option value="">موردی پیدا نشد</option>';
    $('lewisStatusCaption').textContent = 'برای این فیلتر یا جستجو ترکیبی پیدا نشد.';
    return;
  }
  sel.innerHTML = list.map((m) => `<option value="${MOLECULES.indexOf(m)}">${m.formula} — ${m.name}</option>`).join('');
  const keep = list.includes(MOLECULES[molState.idx]) ? molState.idx : MOLECULES.indexOf(list[0]);
  sel.value = String(keep);
  showMolecule(keep);
}

function initLewisModule() {
  if (initLewisModule.done) return;
  initLewisModule.done = true;
  if (lewisView.timer) clearTimeout(lewisView.timer);
  setLewisView('split');
  molState.scope = $('moleculeScopeFilter').value;
  molState.query = $('moleculeSearchInput').value;
  molState.idx = 0;
  rebuildMoleculeSelect();

  $('moleculeScopeFilter').addEventListener('change', (e) => { molState.scope = e.target.value; rebuildMoleculeSelect(); });
  $('moleculeSearchInput').addEventListener('input', (e) => { molState.query = e.target.value; rebuildMoleculeSelect(); });
  $('moleculeSelect').addEventListener('change', (e) => {
    const idx = +e.target.value;
    if (Number.isInteger(idx) && MOLECULES[idx]) {
      if (lewisView.timer) { clearTimeout(lewisView.timer); lewisView.timer = null; }
      setLewisView('split');
      showMolecule(idx);
    }
  });
  $('showLewisOnlyBtn').addEventListener('click', () => {
    if (lewisView.timer) { clearTimeout(lewisView.timer); lewisView.timer = null; }
    setLewisView('lewis', 'نمایش متمرکز روی ساختار لوئیس: پیوندها و جفت‌الکترون‌های ناپیوندی هر اتم.');
  });
  $('showMolecule3DBtn').addEventListener('click', () => {
    if (lewisView.timer) { clearTimeout(lewisView.timer); lewisView.timer = null; }
    setLewisView('3d', 'نمایش متمرکز روی هندسه سه‌بعدی مولکول.');
  });
  $('playLewisSequenceBtn').addEventListener('click', () => {
    if (lewisView.timer) clearTimeout(lewisView.timer);
    const speed = state.speed || 1;
    setLewisView('lewis', 'گام ۱ از ۳: ساختار لوئیس (پیوندها و جفت‌الکترون‌های ناپیوندی).');
    lewisView.timer = setTimeout(() => {
      setLewisView('3d', 'گام ۲ از ۳: هندسه سه‌بعدی مولکول.');
      lewisView.timer = setTimeout(() => {
        setLewisView('split', 'گام ۳ از ۳: نمایش هم‌زمان ساختار لوئیس و مدل سه‌بعدی.');
        lewisView.timer = null;
      }, 1600 / speed);
    }, 1500 / speed);
  });
}
// =====================================================================
//  MODULE 3 — ORGANIC CHEMISTRY
// =====================================================================
const ORG_FAMILIES = {
  alkane: { min: 1, func: 'آلکان (هیدروکربن اشباع)', general: 'CₙH₂ₙ₊₂', pattern: 'آلکان (متان، اتان، پروپان، ...)', angle: '109.5°' },
  alkene: { min: 2, func: 'آلکن (پیوند دوگانه C=C)', general: 'CₙH₂ₙ', pattern: 'آلکن (اتن، پروپن، بوتن، ...)', angle: '120°' },
  alkyne: { min: 2, func: 'آلکین (پیوند سه‌گانه C≡C)', general: 'CₙH₂ₙ₋₂', pattern: 'آلکین (اتین، پروپین، بوتین، ...)', angle: '180°' },
  cycloalkane: { min: 3, func: 'سیکلوآلکان (حلقه اشباع)', general: 'CₙH₂ₙ', pattern: 'سیکلوآلکان (سیکلوپروپان، سیکلوبوتان، ...)', angle: '' },
  alcohol: { min: 1, func: 'الکل (–OH)', general: 'CₙH₂ₙ₊₂O', pattern: 'آلکانول (متانول، اتانول، پروپانول، ...)', angle: '109.5° (اطراف C) و 104.5° (C–O–H)' },
  ether: { min: 2, func: 'اتر (–O–)', general: 'CₙH₂ₙ₊₂O', pattern: 'آلکیل اتر / آلکوکسی‌آلکان (دی‌متیل اتر، متوکسی‌اتان، ...)', angle: '≈ 104.5° (C–O–C)' },
  aldehyde: { min: 1, func: 'آلدهید (–CHO)', general: 'CₙH₂ₙO', pattern: 'آلکانال (متانال، اتانال، پروپانال، ...)', angle: '120° (اطراف کربونیل)' },
  ketone: { min: 3, func: 'کتون (>C=O)', general: 'CₙH₂ₙO', pattern: 'آلکانون (پروپانون، بوتان-۲-ون، ...)', angle: '120° (اطراف کربونیل)' },
  carboxylic: { min: 1, func: 'کربوکسیلیک اسید (–COOH)', general: 'CₙH₂ₙO₂', pattern: 'آلکانوئیک اسید (متانوئیک اسید، اتانوئیک اسید، ...)', angle: '120° (اطراف کربونیل)' },
  ester: { min: 2, func: 'استر (–COOR)', general: 'CₙH₂ₙO₂', pattern: 'آلکیل آلکانوات (متیل متانوئات، متیل اتانوئات، ...)', angle: '120° (اطراف کربونیل)' },
  amine: { min: 1, func: 'آمین (–NH₂)', general: 'CₙH₂ₙ₊₃N', pattern: 'آلکان‌آمین (متان‌آمین، اتان‌آمین، ...)', angle: '107° (اطراف N)' },
  amide: { min: 1, func: 'آمید (–CONH₂)', general: 'CₙH₂ₙ₊₁NO', pattern: 'آلکان‌آمید (متان‌آمید، اتان‌آمید، ...)', angle: '120° (اطراف کربونیل)' },
};
const ORG_FA_PREFIX = ['', 'مت', 'ات', 'پروپ', 'بوت', 'پنت', 'هگز', 'هپت', 'اکت', 'نون', 'دک'];
const ORG_EN_PREFIX = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];
const orgState = { family: 'alkane', n: 1, style: 'ball_stick', showAngles: false, heavyCount: 0, graph: null, rig: null, angleSprite: null };

function organicFormula(family, n) {
  const parts = [`C${n === 1 ? '' : n}`];
  const add = (el, k) => { if (k > 0) parts.push(el + (k === 1 ? '' : k)); };
  let H = 0, O = 0, N = 0;
  switch (family) {
    case 'alkane': H = 2 * n + 2; break;
    case 'alkene': case 'cycloalkane': H = 2 * n; break;
    case 'alkyne': H = 2 * n - 2; break;
    case 'alcohol': case 'ether': H = 2 * n + 2; O = 1; break;
    case 'aldehyde': case 'ketone': H = 2 * n; O = 1; break;
    case 'carboxylic': case 'ester': H = 2 * n; O = 2; break;
    case 'amine': H = 2 * n + 3; N = 1; break;
    case 'amide': H = 2 * n + 1; O = 1; N = 1; break;
  }
  add('H', H); add('O', O); add('N', N);
  return parts.join('');
}

function organicExpanded(family, n) {
  const rep = (s, k) => s.repeat(Math.max(0, k));
  const chainTail = (k) => 'CH₃–' + rep('CH₂–', k - 2) + 'CH₃'; // k carbons, k >= 2
  switch (family) {
    case 'alkane':
      return n === 1 ? 'CH₄' : 'CH₃–' + rep('CH₂–', n - 2) + 'CH₃';
    case 'alkene':
      return n === 2 ? 'CH₂=CH₂' : 'CH₂=CH–' + rep('CH₂–', n - 3) + 'CH₃';
    case 'alkyne':
      return n === 2 ? 'CH≡CH' : 'CH≡C–' + rep('CH₂–', n - 3) + 'CH₃';
    case 'cycloalkane':
      return rep('CH₂–', n - 1) + 'CH₂' + ` (حلقه ${toFa(n)}ضلعی)`;
    case 'alcohol':
      return n === 1 ? 'CH₃–OH' : 'CH₃–' + rep('CH₂–', n - 2) + 'CH₂–OH';
    case 'ether': {
      if (n % 2 === 0) { const a = n / 2; return 'CH₃–' + rep('CH₂–', a - 1) + 'O–' + rep('CH₂–', a - 1) + 'CH₃'; }
      const m = n - 1;
      return 'CH₃–O–' + rep('CH₂–', m - 1) + 'CH₃';
    }
    case 'aldehyde':
      return n === 1 ? 'H–CH=O' : 'CH₃–' + rep('CH₂–', n - 2) + 'CH=O';
    case 'ketone':
      return 'CH₃–CO–' + rep('CH₂–', n - 3) + 'CH₃';
    case 'carboxylic':
      return n === 1 ? 'H–COOH' : 'CH₃–' + rep('CH₂–', n - 2) + 'COOH';
    case 'ester':
      return n === 2 ? 'H–COOCH₃' : 'CH₃–' + rep('CH₂–', n - 3) + 'COOCH₃';
    case 'amine':
      return n === 1 ? 'CH₃–NH₂' : 'CH₃–' + rep('CH₂–', n - 2) + 'NH₂';
    case 'amide':
      return n === 1 ? 'H–CONH₂' : 'CH₃–' + rep('CH₂–', n - 2) + 'CONH₂';
  }
  return '';
}

function organicNames(family, n) {
  const p = ORG_FA_PREFIX[n], e = ORG_EN_PREFIX[n];
  switch (family) {
    case 'alkane': {
      const old = n === 1 ? 'گاز مرداب (بیوگاز)' : n === 3 ? 'پروپان (گاز مایع)' : n === 4 ? 'بوتان (گاز فندک)' : '—';
      return { fa: p + 'ان', en: e + 'ane', old };
    }
    case 'alkene': {
      const old = n === 2 ? 'اتیلن' : n === 3 ? 'پروپیلن' : n === 4 ? 'بوتیلن' : '—';
      return { fa: p + 'ن', en: e + 'ene', old };
    }
    case 'alkyne': {
      const old = n === 2 ? 'استیلن' : '—';
      return { fa: p + 'ین', en: e + 'yne', old };
    }
    case 'cycloalkane':
      return { fa: 'سیکلو' + p + 'ان', en: 'cyclo' + e + 'ane', old: '—' };
    case 'alcohol': {
      const old = n === 1 ? 'الکل متیلیک (متانول صنعتی)' : n === 2 ? 'الکل اتیلیک (الکل طبی)' : '—';
      return { fa: p + 'انول', en: e + 'anol', old };
    }
    case 'ether': {
      if (n % 2 === 0) {
        const k = n / 2;
        return { fa: 'دی' + ORG_FA_PREFIX[k] + 'یل اتر', en: 'di' + ORG_EN_PREFIX[k] + 'yl ether', newFa: ORG_FA_PREFIX[k] + 'وکسی' + ORG_FA_PREFIX[k] + 'ان', newEn: ORG_EN_PREFIX[k] + 'oxy' + ORG_EN_PREFIX[k] + 'ane' };
      }
      const m = n - 1;
      return { fa: 'متیل ' + ORG_FA_PREFIX[m] + 'یل اتر', en: 'methyl ' + ORG_EN_PREFIX[m] + 'yl ether', newFa: '۱-متوکسی' + ORG_FA_PREFIX[m] + 'ان', newEn: '1-methoxy' + ORG_EN_PREFIX[m] + 'ane' };
    }
    case 'aldehyde': {
      const old = n === 1 ? 'فرمالدهید' : n === 2 ? 'استالدهید' : n === 3 ? 'پروپیون‌آلدهید' : n === 4 ? 'بوتیرآلدهید' : '—';
      return { fa: p + 'انال', en: e + 'anal', old };
    }
    case 'ketone': {
      const old = n === 3 ? 'استون' : n === 4 ? 'متیل اتیل کتون (MEK)' : '—';
      if (n === 3) return { fa: 'پروپانون', en: 'propanone', old };
      return { fa: p + 'ان-۲-ون', en: e + 'an-2-one', old };
    }
    case 'carboxylic': {
      const old = n === 1 ? 'فرمیک اسید' : n === 2 ? 'استیک اسید (سرکه)' : n === 3 ? 'پروپیونیک اسید' : n === 4 ? 'بوتیریک اسید' : '—';
      return { fa: p + 'انوئیک اسید', en: e + 'anoic acid', old };
    }
    case 'ester': {
      const m = n - 1;
      const old = n === 2 ? 'متیل فرمات' : n === 3 ? 'متیل استات' : n === 4 ? 'متیل پروپیونات' : n === 5 ? 'متیل بوتیرات' : '—';
      return { fa: 'متیل ' + ORG_FA_PREFIX[m] + 'انوات', en: 'methyl ' + ORG_EN_PREFIX[m] + 'anoate', old };
    }
    case 'amine': {
      const en = n === 1 ? 'methanamine' : n === 2 ? 'ethanamine' : e + 'an-1-amine';
      return { fa: p + 'ان‌آمین', en, old: p + 'یل‌آمین' };
    }
    case 'amide': {
      const old = n === 1 ? 'فرمامید' : n === 2 ? 'استامید' : n === 3 ? 'پروپیون‌آمید' : '—';
      return { fa: p + 'ان‌آمید', en: e + 'anamide', old };
    }
  }
  return { fa: '', en: '', old: '—' };
}

function organicProps(family, n) {
  const state = n <= 4 ? 'گازی' : 'مایع';
  switch (family) {
    case 'alkane':
      return {
        props: `آلکان‌ها فقط پیوندهای یگانه C–C و C–H دارند، ناقطبی‌اند و در آب حل نمی‌شوند ولی در حلال‌های آلی حل می‌شوند. این ترکیب در دمای اتاق ${state} است. آلکان‌ها واکنش‌پذیری کمی دارند و بیشتر در واکنش سوختن شرکت می‌کنند.`,
        uses: n === 1 ? 'سوخت خانگی، گاز طبیعی و ماده اولیه تولید هیدروژن، متانول و فرمالدهید.'
          : n <= 4 ? 'گاز مایع (LPG)، سوخت گرمایش، پخت‌وپز و گاز فندک.'
            : 'سوخت خودرو (بنزین و گازوئیل)، حلال و ماده اولیه ساخت روان‌کننده و پلاستیک.',
      };
    case 'alkene':
      return {
        props: `آلکن‌ها دارای پیوند دوگانه C=C هستند و واکنش‌پذیرند. این ترکیب در دمای اتاق ${state} است و در واکنش‌های افزایشی مانند هیدروژن‌دار کردن، هالوژن‌دار کردن و آب‌دار کردن شرکت می‌کند.`,
        uses: 'تولید پلی‌اتیلن و پلاستیک‌ها، ضدیخ (اتیلن گلیکول)، الکل صنعتی و رسیدن مصنوعی میوه.',
      };
    case 'alkyne':
      return {
        props: `آلکین‌ها دارای پیوند سه‌گانه C≡C هستند. این ترکیب در دمای اتاق ${state} است و به دلیل پیوند سه‌گانه واکنش‌پذیری زیادی در واکنش‌های افزایشی دارد.`,
        uses: 'جوشکاری با شعله اکسی‌استیلن، تولید پلاستیک‌ها، حلال‌ها و مواد شیمیایی صنعتی.',
      };
    case 'cycloalkane':
      return {
        props: `سیکلوآلکان‌ها حلقه بسته کربنی دارند و خواصی شبیه آلکان‌ها نشان می‌دهند؛ ناقطبی و در آب نامحلول‌اند. زاویه پیوند در این حلقه ${fmtNum(((n - 2) * 180) / n, 1)} درجه است.`,
        uses: 'حلال در صنایع رنگ و چسب، سوخت و ماده اولیه سنتز ترکیبات حلقوی (مانند سیکلوهگزان در تولید نایلون).',
      };
    case 'alcohol':
      return {
        props: `الکل‌ها گروه عاملی –OH دارند؛ به دلیل پیوند هیدروژنی نقطه جوش بالایی دارند و در آب حل می‌شوند. این ترکیب در دمای اتاق ${state} است.`,
        uses: n === 1 ? 'حلال، سوخت و ماده اولیه تولید فرمالدهید و پلاستیک.'
          : n === 2 ? 'ضدعفونی‌کننده، سوخت زیستی، حلال در دارو و عطر و نوشیدنی‌های الکلی.'
            : 'حلال صنعتی، ماده اولیه داروها، عطرها و ضدعفونی‌کننده‌ها.',
      };
    case 'ether':
      return {
        props: 'اترها گروه عاملی –O– دارند؛ قطبی‌اند ولی به دلیل نداشتن پیوند O–H در آب کم‌حلول‌اند و نقطه جوش پایینی دارند. این ترکیب در دمای اتاق گاز یا مایع فرار است.',
        uses: 'حلال در آزمایشگاه و صنعت، ماده بی‌حس‌کننده (دی‌اتیل اتر) و افزودنی سوخت (MTBE).',
      };
    case 'aldehyde':
      return {
        props: `آلدهیدها گروه عاملی –CHO دارند؛ کربن کربونیل یک هیدروژن دارد و به‌راحتی اکسایش می‌یابد و به اسید کربوکسیلیک تبدیل می‌شود. این ترکیب در دمای اتاق ${state} است.`,
        uses: n === 1 ? 'ساخت رزین‌های فنولیک، چسب و ضدعفونی‌کننده (فرمالین).'
          : n === 2 ? 'تولید اسید استیک، طعم‌دهنده و عطر مصنوعی.'
            : 'ساخت استرها، عطرهای مصنوعی و افزودنی‌های شیمیایی.',
      };
    case 'ketone':
      return {
        props: `کتون‌ها گروه کربونیل (>C=O) در میان زنجیر کربنی دارند و نسبت به آلدهیدها کمتر اکسایش می‌یابند. این ترکیب در دمای اتاق ${state} و فرار است.`,
        uses: 'حلال رنگ و لاک، پاک‌کننده، استون خانگی و ساخت پلاستیک پلی‌متیل‌متاکریلات (PMMA).',
      };
    case 'carboxylic':
      return {
        props: `کربوکسیلیک اسیدها گروه عاملی –COOH دارند؛ اسید ضعیف‌اند و در آب فقط تا حدی یونش می‌یابند. نقطه جوش بالایی دارند و بوی تند دارند. این ترکیب در دمای اتاق ${state} است.`,
        uses: n === 1 ? 'نگهدارنده در صنایع غذایی، دباغی چرم و تولید استرها.'
          : n === 2 ? 'سرکه (محلول ۵٪)، نگهدارنده غذا، پاک‌کننده و ساخت استرها و استات‌ها.'
            : 'ساخت استرها و عطرها، افزودنی غذایی و تولید دارو.',
      };
    case 'ester':
      return {
        props: 'استرها گروه عاملی –COOR دارند؛ بیشتر مایع‌های خوش‌بو و فرار هستند و در آب کم‌حلول‌اند. از واکنش استری شدن بین اسید کربوکسیلیک و الکل به دست می‌آیند.',
        uses: 'طعم‌دهنده و عطر میوه‌ها، حلال لاک و چسب، تولید پلی‌استر و نرم‌کننده‌ها.',
      };
    case 'amine':
      return {
        props: `آمین‌ها گروه عاملی –NH₂ دارند؛ به دلیل جفت‌الکترون آزاد روی نیتروژن بازی‌اند و در آب محلول قلیایی می‌سازند. این ترکیب در دمای اتاق ${state} است و بوی ماهی از آمین‌ها است.`,
        uses: 'ساخت داروها، رنگ‌ها، کودهای شیمیایی و پلیمرها (مانند نایلون).',
      };
    case 'amide':
      return {
        props: `آمیدها گروه عاملی –CONH₂ دارند؛ پیوند C–N در آن‌ها قطبی است و در ساختار پروتئین‌ها پیوند آمیدی (پپتیدی) دیده می‌شود. این ترکیب در دمای اتاق ${state} یا جامد است.`,
        uses: 'ساخت نایلون، داروها، کودها و مواد پلیمری؛ اوره یک آمید مهم است.',
      };
  }
  return { props: '', uses: '' };
}

// ---------------------- organic graph builder ----------------------
// Bond length = 1.0. sp3 chains use the real 109.5° zigzag, sp2 parts use 120°, sp parts use 180°.
function buildOrganicGraph(family, n) {
  const g = { atoms: [], bonds: [] };
  const atom = (el, x, y, z = 0) => { g.atoms.push({ el, p: [x, y, z] }); return g.atoms.length - 1; };
  const bond = (a, b, order = 1) => g.bonds.push({ a, b, order });
  const lin = (c) => { for (let i = 0; i + 1 < c.length; i++) bond(c[i], c[i + 1]); return c; };
  const D = 1 / Math.sqrt(3);
  const Hh = 1 / Math.sqrt(6);
  const zig = (k) => Array.from({ length: k }, (_, i) => [i * D, i % 2 ? -Hh : Hh, 0]);
  const add = (el, pts) => pts.map((p) => atom(el, p[0], p[1], p[2]));
  const norm2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // new point so that angle(a-b-new) = angleDeg, in the XY plane. sign 0: keep the chain going forward.
  const ext = (a, b, angleDeg, len = 1, sign = 0) => {
    const v = norm2(b[0] - a[0], b[1] - a[1]);
    const base = [-v[0], -v[1]];
    const cand = (s) => {
      const r = (s * angleDeg * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
      return [base[0] * c - base[1] * sn, base[0] * sn + base[1] * c];
    };
    const c1 = cand(1), c2 = cand(-1);
    let d;
    if (sign === 1) d = c1;
    else if (sign === -1) d = c2;
    else if (Math.abs(c1[0] - c2[0]) < 1e-6) d = c1[1] <= c2[1] ? c1 : c2;
    else d = c1[0] > c2[0] ? c1 : c2;
    return [b[0] + d[0] * len, b[1] + d[1] * len, 0];
  };

  switch (family) {
    case 'alkane':
      lin(add('C', zig(n)));
      break;
    case 'alkene': {
      const pts = [[-0.46, 0, 0], [0.46, 0, 0]];
      for (let i = 2; i < n; i++) pts.push(ext(pts[i - 2], pts[i - 1], i === 2 ? 120 : 109.47, 1));
      const c = add('C', pts);
      bond(c[0], c[1], 2);
      for (let i = 1; i + 1 < n; i++) bond(c[i], c[i + 1], 1);
      break;
    }
    case 'alkyne': {
      const pts = [[-0.6, 0, 0], [0.6, 0, 0]];
      for (let i = 2; i < n; i++) pts.push(ext(pts[i - 2], pts[i - 1], i === 2 ? 180 : 109.47, 1));
      const c = add('C', pts);
      bond(c[0], c[1], 3);
      for (let i = 1; i + 1 < n; i++) bond(c[i], c[i + 1], 1);
      break;
    }
    case 'cycloalkane': {
      const R = 0.5 / Math.sin(Math.PI / n);
      const c = [];
      for (let i = 0; i < n; i++) { const a = Math.PI + (i * 2 * Math.PI) / n; c.push(atom('C', R * Math.cos(a), 0, R * Math.sin(a))); }
      for (let i = 0; i < n; i++) bond(c[i], c[(i + 1) % n]);
      break;
    }
    case 'alcohol': {
      const pts = zig(n);
      const c = add('C', pts); lin(c);
      const oPos = n === 1 ? [pts[0][0] + 0.75, pts[0][1] - 0.66, 0] : ext(pts[1], pts[0], 109.47, 1);
      const o = atom('O', oPos[0], oPos[1], oPos[2]);
      bond(c[0], o);
      break;
    }
    case 'ether': {
      const left = n % 2 === 0 ? n / 2 : 1;
      const right = n - left;
      const cL = add('C', zig(left)); lin(cL);
      const pLast = g.atoms[cL[left - 1]].p;
      const oPos = left >= 2 ? ext(g.atoms[cL[left - 2]].p, pLast, 109.47, 1) : [pLast[0] + 0.577, pLast[1] + 0.816, 0];
      const o = atom('O', oPos[0], oPos[1], oPos[2]);
      bond(cL[left - 1], o);
      let lastIdx = o, prev2 = pLast, prev = oPos;
      for (let i = 0; i < right; i++) {
        const np = ext(prev2, prev, 109.47, 1);
        const ci = atom('C', np[0], np[1], np[2]);
        bond(lastIdx, ci);
        lastIdx = ci; prev2 = prev; prev = np;
      }
      break;
    }
    case 'aldehyde': {
      const pts = zig(n);
      const c = add('C', pts);
      lin(c);
      const oPos = n === 1 ? [pts[0][0] + 0.5, pts[0][1] + 0.866, 0] : ext(pts[n - 2], pts[n - 1], 120, 1);
      const o = atom('O', oPos[0], oPos[1], oPos[2]);
      bond(c[n - 1], o, 2);
      break;
    }
    case 'ketone': {
      const pts = zig(n);
      const p0 = pts[0], p1 = pts[1], p2 = pts[2];
      const u = norm2(p0[0] - p1[0], p0[1] - p1[1]);
      const v = norm2(p2[0] - p1[0], p2[1] - p1[1]);
      let bx = -(u[0] + v[0]), by = -(u[1] + v[1]);
      const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
      const c = add('C', pts); lin(c);
      const o = atom('O', p1[0] + bx, p1[1] + by, 0);
      bond(c[1], o, 2);
      break;
    }
    case 'carboxylic': {
      const pts = zig(n);
      const c = add('C', pts); lin(c);
      const o1Pos = n === 1 ? [pts[0][0], pts[0][1] + 1, 0] : ext(pts[1], pts[0], 120, 1, 1);
      const o2Pos = n === 1 ? [pts[0][0] - 0.866, pts[0][1] - 0.5, 0] : ext(pts[1], pts[0], 120, 1, -1);
      const o1 = atom('O', o1Pos[0], o1Pos[1], o1Pos[2]);
      const o2 = atom('O', o2Pos[0], o2Pos[1], o2Pos[2]);
      bond(c[0], o1, 2); bond(c[0], o2, 1);
      break;
    }
    case 'ester': {
      const m = n - 1;
      const pts = zig(m);
      const c = add('C', pts); lin(c);
      const o1Pos = m === 1 ? [pts[0][0], pts[0][1] + 1, 0] : ext(pts[1], pts[0], 120, 1, 1);
      const o2Pos = m === 1 ? [pts[0][0] - 0.866, pts[0][1] - 0.5, 0] : ext(pts[1], pts[0], 120, 1, -1);
      const o1 = atom('O', o1Pos[0], o1Pos[1], o1Pos[2]);
      const o2 = atom('O', o2Pos[0], o2Pos[1], o2Pos[2]);
      bond(c[0], o1, 2); bond(c[0], o2, 1);
      const mcPos = ext(pts[0], o2Pos, 109.47, 1);
      const mc = atom('C', mcPos[0], mcPos[1], mcPos[2]);
      bond(o2, mc);
      break;
    }
    case 'amine': {
      const pts = zig(n);
      const c = add('C', pts); lin(c);
      const nPos = n === 1 ? [pts[0][0] + 0.75, pts[0][1] - 0.66, 0] : ext(pts[n - 2], pts[n - 1], 109.47, 1);
      const nn = atom('N', nPos[0], nPos[1], nPos[2]);
      bond(c[n - 1], nn);
      break;
    }
    case 'amide': {
      const pts = zig(n);
      const c = add('C', pts); lin(c);
      const oPos = n === 1 ? [pts[0][0], pts[0][1] + 1, 0] : ext(pts[1], pts[0], 120, 1, 1);
      const nPos = n === 1 ? [pts[0][0] - 0.866, pts[0][1] - 0.5, 0] : ext(pts[1], pts[0], 120, 1, -1);
      const o = atom('O', oPos[0], oPos[1], oPos[2]);
      const nn = atom('N', nPos[0], nPos[1], nPos[2]);
      bond(c[0], o, 2); bond(c[0], nn, 1);
      break;
    }
  }
  return g;
}

const DIR_SAMPLES = (() => {
  const arr = [];
  const N = 80;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = i * 2.399963;
    arr.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return arr;
})();
const V3 = {
  norm: (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
const HEAVY_VALENCE = { C: 4, O: 2, N: 3 };

// Adds hydrogen atoms with correct geometry: tetrahedral (109.5°) for sp3, planar (120°) for sp2, linear for sp.
function completeOrganicHydrogens(g) {
  const heavyCount = g.atoms.length;
  const H_LEN = 0.75;
  const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const addv = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const addH = (parentIdx, dir) => {
    const a = g.atoms[parentIdx];
    const idx = g.atoms.length;
    g.atoms.push({ el: 'H', p: addv(a.p, dir, H_LEN) });
    g.bonds.push({ a: parentIdx, b: idx, order: 1 });
  };

  for (let i = 0; i < heavyCount; i++) {
    const a = g.atoms[i];
    const val = HEAVY_VALENCE[a.el] || 0;
    const dirs = [];
    let used = 0, maxOrder = 0;
    for (const b of g.bonds) {
      const j = b.a === i ? b.b : (b.b === i ? b.a : -1);
      if (j < 0) continue;
      used += b.order;
      if (b.order > maxOrder) maxOrder = b.order;
      const q = g.atoms[j].p;
      dirs.push(norm3([q[0] - a.p[0], q[1] - a.p[1], q[2] - a.p[2]]));
    }
    const need = val - used;
    if (need <= 0) continue;
    const hybrid = a.el === 'C' ? (maxOrder >= 3 ? 'sp' : maxOrder === 2 ? 'sp2' : 'sp3') : (maxOrder === 2 ? 'sp2' : 'sp3');

    if (hybrid === 'sp') {
      addH(i, dirs.length ? [-dirs[0][0], -dirs[0][1], -dirs[0][2]] : [0, 1, 0]);
    } else if (hybrid === 'sp2') {
      // planar trigonal, in the XY plane (all heavy sp2 parts are drawn in XY)
      if (dirs.length === 0) {
        addH(i, [1, 0, 0]); addH(i, [-0.5, 0.866, 0]); addH(i, [-0.5, -0.866, 0]);
      } else if (dirs.length === 1) {
        const th = Math.atan2(dirs[0][1], dirs[0][0]);
        addH(i, [Math.cos(th + (2 * Math.PI) / 3), Math.sin(th + (2 * Math.PI) / 3), 0]);
        if (need > 1) addH(i, [Math.cos(th - (2 * Math.PI) / 3), Math.sin(th - (2 * Math.PI) / 3), 0]);
      } else {
        let sx = 0, sy = 0;
        for (const d of dirs) { sx += d[0]; sy += d[1]; }
        const l = Math.hypot(sx, sy);
        addH(i, l > 1e-4 ? [-sx / l, -sy / l, 0] : [-dirs[0][1], dirs[0][0], 0]);
      }
    } else {
      // sp3 tetrahedral
      if (dirs.length === 0) {
        const t = [[0.577, 0.577, 0.577], [0.577, -0.577, -0.577], [-0.577, 0.577, -0.577], [-0.577, -0.577, 0.577]];
        for (let k = 0; k < need; k++) addH(i, t[k]);
      } else if (dirs.length === 1) {
        // one bond already placed: 3 tetrahedral slots around it; rotate the set to find the least crowded place
        const u = dirs[0];
        const h = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const e1 = norm3(cross(u, h));
        const e2 = cross(u, e1);
        const c = -1 / 3, s = (2 * Math.SQRT2) / 3;
        const clearance = (p) => {
          let best = 1e9;
          for (let j = 0; j < g.atoms.length; j++) {
            if (j === i) continue;
            const q = g.atoms[j].p;
            best = Math.min(best, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
          }
          return best;
        };
        let bestDirs = null, bestScore = -1;
        for (let step = 0; step < 24; step++) {
          const alpha = (step * Math.PI) / 12;
          const slots = [];
          for (let k = 0; k < 3; k++) {
            const phi = alpha + (k * 2 * Math.PI) / 3, cp = Math.cos(phi), sp = Math.sin(phi);
            slots.push(norm3([
              u[0] * c + (e1[0] * cp + e2[0] * sp) * s,
              u[1] * c + (e1[1] * cp + e2[1] * sp) * s,
              u[2] * c + (e1[2] * cp + e2[2] * sp) * s,
            ]));
          }
          const subsets = need >= 3 ? [slots] : need === 2 ? [[slots[0], slots[1]], [slots[1], slots[2]], [slots[2], slots[0]]] : [[slots[0]], [slots[1]], [slots[2]]];
          for (const set of subsets) {
            let sc = 1e9;
            for (const d of set) sc = Math.min(sc, clearance(addv(a.p, d, H_LEN)));
            if (sc > bestScore) { bestScore = sc; bestDirs = set; }
          }
        }
        for (let k = 0; k < need; k++) addH(i, bestDirs[k]);
      } else if (dirs.length === 2) {
        const [u, v] = dirs;
        let w = cross(u, v);
        if (Math.hypot(w[0], w[1], w[2]) < 1e-3) w = cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
        w = norm3(w);
        const base = [-(u[0] + v[0]) / 2, -(u[1] + v[1]) / 2, -(u[2] + v[2]) / 2];
        const t = Math.sqrt(Math.max(0, 1 - dot(base, base)));
        addH(i, norm3(addv(base, w, t)));
        if (need > 1) addH(i, norm3(addv(base, w, -t)));
      } else {
        const sx = dirs.reduce((s, d) => s + d[0], 0), sy = dirs.reduce((s, d) => s + d[1], 0), sz = dirs.reduce((s, d) => s + d[2], 0);
        addH(i, norm3([-sx, -sy, -sz]));
      }
    }
  }

  // center the whole molecule (heavy atoms + H) around the origin
  let cx = 0, cy = 0, cz = 0;
  for (const a of g.atoms) { cx += a.p[0]; cy += a.p[1]; cz += a.p[2]; }
  cx /= g.atoms.length; cy /= g.atoms.length; cz /= g.atoms.length;
  for (const a of g.atoms) { a.p[0] -= cx; a.p[1] -= cy; a.p[2] -= cz; }
  return heavyCount;
}

function heavyHydrogenCount(g, atomIdx) {
  let c = 0;
  for (const b of g.bonds) if ((b.a === atomIdx && g.atoms[b.b].el === 'H') || (b.b === atomIdx && g.atoms[b.a].el === 'H')) c++;
  return c;
}

// ---------------------- expanded structural formula (every H drawn above/below the chain) ----------------------
function buildExpandedGraph(family, n) {
  const nodes = [], bonds = [];
  const addNode = (el, x, y) => { nodes.push({ el, x, y }); return nodes.length - 1; };
  const addBond = (a, b, order = 1) => bonds.push({ a, b, order });
  const V = 0.95;
  const addH = (c, dx, dy) => { const h = addNode('H', nodes[c].x + dx, nodes[c].y + dy); addBond(c, h, 1); };
  const chain = (count, x0 = 0) => {
    const ids = [];
    for (let i = 0; i < count; i++) ids.push(addNode('C', x0 + i, 0));
    for (let i = 0; i + 1 < count; i++) addBond(ids[i], ids[i + 1], 1);
    return ids;
  };
  // H atoms of a saturated carbon: up and down, plus left/right end H when asked
  const sat = (c, left, right) => {
    if (left) addH(c, -1, 0);
    if (right) addH(c, 1, 0);
    addH(c, 0, V); addH(c, 0, -V);
  };
  const upDown = (c) => { addH(c, 0, V); addH(c, 0, -V); };

  switch (family) {
    case 'alkane': {
      const c = chain(n);
      if (n === 1) { addH(c[0], -1, 0); addH(c[0], 1, 0); upDown(c[0]); }
      else { sat(c[0], true, false); for (let i = 1; i < n - 1; i++) upDown(c[i]); sat(c[n - 1], false, true); }
      break;
    }
    case 'alkene': {
      const c = chain(n);
      bonds[0].order = 2;
      if (n === 2) {
        addH(c[0], -1, 0); addH(c[0], 0, -V);
        addH(c[1], 1, 0); addH(c[1], 0, V);
      } else {
        addH(c[0], -1, 0); addH(c[0], 0, -V);
        addH(c[1], 0, V);
        for (let i = 2; i < n - 1; i++) upDown(c[i]);
        sat(c[n - 1], false, true);
      }
      break;
    }
    case 'alkyne': {
      const c = chain(n);
      bonds[0].order = 3;
      addH(c[0], -1, 0);
      if (n === 2) addH(c[1], 1, 0);
      else {
        for (let i = 2; i < n - 1; i++) upDown(c[i]);
        sat(c[n - 1], false, true);
      }
      break;
    }
    case 'cycloalkane': {
      const R = 1 / (2 * Math.sin(Math.PI / n));
      const ring = [];
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
        ring.push(addNode('C', R * Math.cos(a), R * Math.sin(a)));
      }
      for (let i = 0; i < n; i++) addBond(ring[i], ring[(i + 1) % n], 1);
      const delta = 0.42;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
        const cx = R * Math.cos(a), cy = R * Math.sin(a);
        for (const da of [-delta, delta]) {
          const h = addNode('H', cx + 0.85 * Math.cos(a + da), cy + 0.85 * Math.sin(a + da));
          addBond(ring[i], h, 1);
        }
      }
      break;
    }
    case 'alcohol': {
      const c = chain(n);
      const o = addNode('O', n, 0); addBond(c[n - 1], o, 1);
      const h = addNode('H', n + 1, 0); addBond(o, h, 1);
      sat(c[0], true, false);
      for (let i = 1; i < n; i++) upDown(c[i]);
      break;
    }
    case 'ether': {
      const p = n % 2 === 0 ? n / 2 : 1; // O sits after carbon p-1
      const xs = [];
      for (let i = 0; i < n; i++) xs.push(i < p ? i : i + 1);
      const c = xs.map((x) => addNode('C', x, 0));
      for (let i = 0; i + 1 < n; i++) if (i !== p - 1) addBond(c[i], c[i + 1], 1);
      const o = addNode('O', p, 0);
      addBond(c[p - 1], o, 1); addBond(o, c[p], 1);
      sat(c[0], true, false);
      for (let i = 1; i < n - 1; i++) upDown(c[i]);
      sat(c[n - 1], false, true);
      break;
    }
    case 'aldehyde': {
      const c = chain(n);
      const o = addNode('O', n - 1, V); addBond(c[n - 1], o, 2);
      if (n === 1) { addH(c[0], -1, 0); addH(c[0], 1, 0); }
      else {
        sat(c[0], true, false);
        for (let i = 1; i < n - 1; i++) upDown(c[i]);
        addH(c[n - 1], 1, 0);
      }
      break;
    }
    case 'ketone': {
      const c = chain(n);
      const o = addNode('O', 1, V); addBond(c[1], o, 2);
      sat(c[0], true, false);
      for (let i = 2; i < n - 1; i++) upDown(c[i]);
      sat(c[n - 1], false, true);
      break;
    }
    case 'carboxylic': {
      const c = chain(n);
      const o1 = addNode('O', n - 1, V); addBond(c[n - 1], o1, 2);
      const o2 = addNode('O', n, 0); addBond(c[n - 1], o2, 1);
      const h = addNode('H', n + 1, 0); addBond(o2, h, 1);
      if (n === 1) addH(c[0], -1, 0);
      else {
        sat(c[0], true, false);
        for (let i = 1; i < n - 1; i++) upDown(c[i]);
      }
      break;
    }
    case 'ester': {
      const m = n - 1; // acyl carbons C0..C(m-1), then O, then the methyl carbon
      const c = chain(m);
      const o1 = addNode('O', m - 1, V); addBond(c[m - 1], o1, 2);
      const o2 = addNode('O', m, 0); addBond(c[m - 1], o2, 1);
      const cm = addNode('C', m + 1, 0); addBond(o2, cm, 1);
      addH(cm, 1, 0); addH(cm, 0, V); addH(cm, 0, -V);
      if (m === 1) addH(c[0], -1, 0);
      else {
        sat(c[0], true, false);
        for (let i = 1; i < m - 1; i++) upDown(c[i]);
      }
      break;
    }
    case 'amine': {
      const c = chain(n);
      const nn = addNode('N', n, 0); addBond(c[n - 1], nn, 1);
      addH(nn, 0, V); addH(nn, 0, -V);
      sat(c[0], true, false);
      for (let i = 1; i < n; i++) upDown(c[i]);
      break;
    }
    case 'amide': {
      const c = chain(n);
      const o = addNode('O', n - 1, V); addBond(c[n - 1], o, 2);
      const nn = addNode('N', n, 0); addBond(c[n - 1], nn, 1);
      addH(nn, 0, V); addH(nn, 0, -V);
      if (n === 1) addH(c[0], -1, 0);
      else {
        sat(c[0], true, false);
        for (let i = 1; i < n - 1; i++) upDown(c[i]);
      }
      break;
    }
  }
  return { nodes, bonds };
}

function drawOrganicExpanded(family, n) {
  const box = $('orgExpandedLinearBox');
  if (!box) return;
  const g = buildExpandedGraph(family, n);
  const trimR = (el) => (el === 'H' ? 0.19 : 0.25);
  const FS = 0.46;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const nd of g.nodes) {
    minX = Math.min(minX, nd.x); maxX = Math.max(maxX, nd.x);
    minY = Math.min(minY, nd.y); maxY = Math.max(maxY, nd.y);
  }
  const padX = 0.5, padY = 0.5;
  const vbX = minX - padX, vbW = maxX - minX + 2 * padX;
  const vbH = maxY - minY + 2 * padY;
  const vbY = -(maxY + padY);
  const pxPer = family === 'cycloalkane' ? 48 : 62;
  let svg = `<svg class="expanded-structure-svg" viewBox="${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}" width="100%" style="max-width:${Math.round(vbW * pxPer)}px;max-height:${Math.round(vbH * pxPer)}px;display:block" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="فرمول ساختاری گسترده">`;
  for (const b of g.bonds) {
    const A = g.nodes[b.a], B = g.nodes[b.b];
    const dx = B.x - A.x, dy = B.y - A.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const nx = -uy, ny = ux;
    const offs = b.order === 1 ? [0] : b.order === 2 ? [-0.075, 0.075] : [-0.13, 0, 0.13];
    const w = b.order === 1 ? 0.055 : 0.045;
    for (const off of offs) {
      const x1 = A.x + ux * (trimR(A.el) + 0.03) + nx * off;
      const y1 = A.y + uy * (trimR(A.el) + 0.03) + ny * off;
      const x2 = B.x - ux * (trimR(B.el) + 0.03) + nx * off;
      const y2 = B.y - uy * (trimR(B.el) + 0.03) + ny * off;
      svg += `<line x1="${x1.toFixed(2)}" y1="${(-y1).toFixed(2)}" x2="${x2.toFixed(2)}" y2="${(-y2).toFixed(2)}" stroke="#9fc5e8" stroke-width="${w}" stroke-linecap="round"/>`;
    }
  }
  for (const nd of g.nodes) {
    const col = ATOM_HEX[nd.el] || '#e2e8f0';
    const fs = nd.el === 'H' ? FS * 0.9 : FS;
    svg += `<text x="${nd.x.toFixed(2)}" y="${(-nd.y + fs * 0.35).toFixed(2)}" text-anchor="middle" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${fs.toFixed(2)}" font-weight="800" fill="${col}">${nd.el}</text>`;
  }
  svg += '</svg>';
  const note = family === 'cycloalkane' ? `حلقه ${toFa(n)}ضلعی` : '';
  box.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:0.3rem;max-width:100%">${svg}${note ? `<div class="org-structure-note">${escHtml(note)}</div>` : ''}</div>`;
}

function drawOrganicLineAngle(g, heavyCount) {
  const box = $('orgLineAngleBox');
  const W = 420, H = 180;
  // rings lie in the XZ plane, chains in the XY plane
  const flatXZ = g.atoms.slice(0, heavyCount).every((a) => Math.abs(a.p[1]) < 0.05);
  const pts = [];
  for (let i = 0; i < heavyCount; i++) {
    const a = g.atoms[i];
    pts.push({ x: a.p[0], y: -(flatXZ ? a.p[2] : a.p[1]), el: a.el, h: heavyHydrogenCount(g, i) });
  }
  if (heavyCount === 1) {
    box.innerHTML = `<div style="font-weight:800;font-size:1.15rem;color:#bae6fd" dir="ltr">${uniSub(organicFormula(orgState.family, orgState.n))}</div>`;
    return;
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const rangeX = Math.max(maxX - minX, 0.4), rangeY = Math.max(maxY - minY, 0.4);
  const scale = Math.min((W - 90) / rangeX, (H - 55) / rangeY, 62);
  const ox = W / 2 - ((minX + maxX) / 2) * scale;
  const oy = H / 2 - ((minY + maxY) / 2) * scale;
  for (const p of pts) { p.sx = ox + p.x * scale; p.sy = oy + p.y * scale; }
  const labelOf = (p) => {
    if (p.el === 'C') return '';
    if (p.el === 'O') return p.h === 1 ? 'OH' : p.h > 1 ? `OH${toSub(p.h)}` : 'O';
    if (p.el === 'N') return p.h === 2 ? 'NH₂' : p.h === 1 ? 'NH' : 'N';
    return p.el;
  };
  const labels = pts.map(labelOf);
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;max-height:${H}px;display:block" xmlns="http://www.w3.org/2000/svg">`;
  for (const b of g.bonds) {
    if (b.a >= heavyCount || b.b >= heavyCount) continue;
    const A = pts[b.a], B = pts[b.b];
    const dx = B.sx - A.sx, dy = B.sy - A.sy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const trimA = labels[b.a] ? 17 : 0, trimB = labels[b.b] ? 17 : 0;
    const sx = A.sx + ux * trimA, sy = A.sy + uy * trimA;
    const ex = B.sx - ux * trimB, ey = B.sy - uy * trimB;
    const nx = -uy, ny = ux;
    const offs = b.order === 1 ? [0] : b.order === 2 ? [-3.4, 3.4] : [-5.6, 0, 5.6];
    const sw = b.order === 1 ? 2.6 : 2.2;
    for (const off of offs) {
      svg += `<line x1="${(sx + nx * off).toFixed(1)}" y1="${(sy + ny * off).toFixed(1)}" x2="${(ex + nx * off).toFixed(1)}" y2="${(ey + ny * off).toFixed(1)}" stroke="#cbd5e1" stroke-width="${sw}" stroke-linecap="round"/>`;
    }
  }
  pts.forEach((p, i) => {
    if (!labels[i]) return;
    const col = ATOM_HEX[p.el] || '#e2e8f0';
    svg += `<text x="${p.sx.toFixed(1)}" y="${(p.sy + 6).toFixed(1)}" text-anchor="middle" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="17" font-weight="800" fill="${col}" stroke="#061120" stroke-width="4" paint-order="stroke">${labels[i]}</text>`;
  });
  svg += '</svg>';
  box.innerHTML = svg;
}

function buildOrganicScene() {
  const g = orgState.graph;
  if (!g) return;
  const container = $('organic3DStage');
  const spaceFilling = orgState.style === 'space_filling';
  // fit the camera to the whole molecule (heavy atoms + H)
  let maxR = 0.6;
  for (const a of g.atoms) maxR = Math.max(maxR, Math.hypot(a.p[0], a.p[1], a.p[2]));
  const cw = container.clientWidth || 600, ch = container.clientHeight || 340;
  const aspect = Math.max(0.6, cw / ch);
  const halfFov = (45 / 2) * Math.PI / 180;
  const fit = (maxR + 0.7) / (Math.tan(halfFov) * Math.min(1, aspect));
  const dist = Math.max(5, fit * 1.08);
  const camPos = [0, dist * 0.22, dist];
  const rig = createThreeScene(container, { camPos, fov: 45 });
  if (!rig) { orgState.rig = null; return; }
  orgState.rig = rig;
  const group = new THREE.Group();
  rig.scene.add(group);
  const pts = g.atoms.map((a) => new THREE.Vector3(a.p[0], a.p[1], a.p[2]));
  if (!spaceFilling) {
    const up = new THREE.Vector3(0, 1, 0);
    for (const b of g.bonds) {
      const pa = pts[b.a], pb = pts[b.b];
      const dir = new THREE.Vector3().subVectors(pb, pa);
      const len = dir.length();
      const dn = dir.clone().normalize();
      let perp = new THREE.Vector3().crossVectors(dn, up);
      if (perp.lengthSq() < 0.01) perp = new THREE.Vector3().crossVectors(dn, new THREE.Vector3(1, 0, 0));
      perp.normalize();
      const offs = b.order === 1 ? [0] : b.order === 2 ? [-0.1, 0.1] : [-0.17, 0, 0.17];
      const rTube = b.order === 1 ? 0.085 : 0.055;
      for (const off of offs) {
        const geo = new THREE.CylinderGeometry(rTube, rTube, len, 10);
        const mat = new THREE.MeshStandardMaterial({ color: 0xb8c7d9, roughness: 0.45, metalness: 0.25 });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(pa).addScaledVector(dn, len / 2).addScaledVector(perp, off);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dn);
        group.add(m);
      }
    }
  }
  g.atoms.forEach((a, i) => {
    const st = atomStyle(a.el);
    const radius = spaceFilling ? st.r * 1.5 : st.r * 0.85;
    const mesh = makeSphere(radius, st.color, { roughness: spaceFilling ? 0.3 : 0.34, metalness: 0.12, emissive: st.color, emissiveIntensity: 0.1 });
    mesh.position.copy(pts[i]);
    group.add(mesh);
  });

  // bond-angle label
  const meta = ORG_FAMILIES[orgState.family];
  let angleText = meta.angle;
  if (orgState.family === 'cycloalkane') angleText = `${fmtNum(((orgState.n - 2) * 180) / orgState.n, 1)}°`;
  const spr = makeLabelSprite(`زاویه پیوند: ${angleText}`, { height: 0.36, fontSize: 44, color: '#fde68a' });
  spr.position.set(0, maxR + 0.9, 0);
  spr.visible = orgState.showAngles;
  group.add(spr);
  orgState.angleSprite = spr;

  rig.homePos.set(camPos[0], camPos[1], camPos[2]);
  rig.homeTarget.set(0, 0, 0);
  rig.controls.target.copy(rig.homeTarget);
  rig.controls.update();
  rig.update = (t) => { group.rotation.y = t * 0.32; };
  rig.resize();
}

function fillOrganicCarbonSelect() {
  const meta = ORG_FAMILIES[orgState.family];
  const sel = $('organicCarbonSelect');
  let opts = '';
  for (let n = meta.min; n <= 10; n++) opts += `<option value="${n}">${toFa(n)} کربن</option>`;
  sel.innerHTML = opts;
  if (orgState.n < meta.min) orgState.n = meta.min;
  if (orgState.n > 10) orgState.n = 10;
  sel.value = String(orgState.n);
}

function showOrganic() {
  const { family, n } = orgState;
  const formula = organicFormula(family, n);
  const names = organicNames(family, n);
  const props = organicProps(family, n);
  $('orgFormulaVal').textContent = uniSub(formula);
  $('orgStructuralVal').textContent = organicExpanded(family, n);
  $('orgFuncGroupVal').textContent = ORG_FAMILIES[family].func;
  $('orgGeneralFormulaVal').textContent = ORG_FAMILIES[family].general;
  $('orgNamePatternVal').textContent = ORG_FAMILIES[family].pattern;
  $('orgIupacNewVal').textContent = `${family === 'ether' || family === 'ester' ? names.newFa || names.fa : names.fa} (${family === 'ether' || family === 'ester' ? names.newEn || names.en : names.en})`;
  $('orgIupacOldVal').textContent = names.old || '—';
  $('orgPropertiesVal').textContent = props.props;
  $('orgUsesVal').textContent = props.uses;

  const g = buildOrganicGraph(family, n);
  orgState.heavyCount = completeOrganicHydrogens(g);
  orgState.graph = g;
  drawOrganicExpanded(family, n);
  drawOrganicLineAngle(g, orgState.heavyCount);
  buildOrganicScene();
}

function initOrganicModule() {
  if (initOrganicModule.done) return;
  initOrganicModule.done = true;
  const famSel = $('organicFamilySelect');
  orgState.family = famSel.value || 'alkane';
  orgState.n = 1;
  fillOrganicCarbonSelect();
  showOrganic();

  famSel.addEventListener('change', () => {
    orgState.family = famSel.value;
    const meta = ORG_FAMILIES[orgState.family];
    if (orgState.n < meta.min) orgState.n = meta.min;
    fillOrganicCarbonSelect();
    showOrganic();
  });
  $('organicCarbonSelect').addEventListener('change', (e) => { orgState.n = +e.target.value; showOrganic(); });
  $('organicModelStyleSelect').addEventListener('change', (e) => {
    orgState.style = e.target.value;
    $('switchBallStickBtn').classList.toggle('active', orgState.style === 'ball_stick');
    $('switchSpaceFillingBtn').classList.toggle('active', orgState.style === 'space_filling');
    buildOrganicScene();
  });
  const setStyle = (style) => {
    orgState.style = style;
    $('organicModelStyleSelect').value = style;
    $('switchBallStickBtn').classList.toggle('active', style === 'ball_stick');
    $('switchSpaceFillingBtn').classList.toggle('active', style === 'space_filling');
    buildOrganicScene();
  };
  $('switchBallStickBtn').addEventListener('click', () => setStyle('ball_stick'));
  $('switchSpaceFillingBtn').addEventListener('click', () => setStyle('space_filling'));
  $('toggleOrganicBondAnglesBtn').addEventListener('click', () => {
    orgState.showAngles = !orgState.showAngles;
    if (orgState.angleSprite) orgState.angleSprite.visible = orgState.showAngles;
    $('toggleOrganicBondAnglesBtn').classList.toggle('active', orgState.showAngles);
  });
}
// =====================================================================
//  MODULE 4 — REACTIONS & BALANCING (123 reactions)
// =====================================================================
const SPECIES_NAMES = {
  CH4: 'متان', O2: 'اکسیژن', CO2: 'دی‌اکسید کربن', H2O: 'آب', C2H6: 'اتان', C3H8: 'پروپان', C4H10: 'بوتان', C2H4: 'اتن (اتیلن)', C2H2: 'استیلن',
  C6H6: 'بنزن', C: 'کربن', CO: 'مونوکسید کربن', H2: 'هیدروژن', S: 'گوگرد', SO2: 'دی‌اکسید گوگرد', P4: 'فسفر (P₄)', P4O10: 'پنتاکسید فسفر (P₄O₁₀)',
  Fe: 'آهن', Fe2O3: 'اکسید آهن(III)', Mg: 'منیزیم', MgO: 'اکسید منیزیم', C2H5OH: 'اتانول', CH3OH: 'متانول', C8H18: 'اکتان', C6H12O6: 'گلوکز', CS2: 'دی‌سولفید کربن',
  Cl2: 'کلر', HCl: 'هیدروژن کلرید (اسید کلریدریک)', F2: 'فلوئور', HF: 'هیدروژن فلوئورید', N2: 'نیتروژن', NH3: 'آمونیاک', Na: 'سدیم', NaCl: 'سدیم کلرید',
  K: 'پتاسیم', KCl: 'پتاسیم کلرید', Ca: 'کلسیم', CaCl2: 'کلسیم کلرید', MgCl2: 'منیزیم کلرید', FeCl3: 'آهن(III) کلرید', Cu: 'مس', CuCl2: 'مس(II) کلرید',
  Al: 'آلومینیم', AlCl3: 'آلومینیم کلرید', CaO: 'اکسید کلسیم (آهک زنده)', 'Ca(OH)2': 'هیدروکسید کلسیم (آهک مرده)', Na2O: 'اکسید سدیم', NaOH: 'سدیم هیدروکسید (سود سوزآور)',
  K2O: 'اکسید پتاسیم', KOH: 'پتاسیم هیدروکسید', SO3: 'تری‌اکسید گوگرد', H2SO4: 'اسید سولفوریک', H2CO3: 'اسید کربنیک', N2O5: 'پنتاکسید دی‌نیتروژن', HNO3: 'اسید نیتریک',
  H3PO4: 'اسید فسفریک', NO: 'نیتروژن مونوکسید', NO2: 'دی‌اکسید نیتروژن', CuO: 'مس(II) اکسید', Na2S: 'سدیم سولفید', NH4Cl: 'آمونیوم کلرید', H2O2: 'هیدروژن پراکسید',
  KClO3: 'پتاسیم کلرات', KMnO4: 'پتاسیم پرمنگنات', K2MnO4: 'پتاسیم منگنات', MnO2: 'منگنز(IV) اکسید', CaCO3: 'کلسیم کربنات', MgCO3: 'منیزیم کربنات', CuCO3: 'مس(II) کربنات',
  NaHCO3: 'سدیم هیدروژن کربنات (جوش شیرین)', Na2CO3: 'سدیم کربنات', HgO: 'جیوه(II) اکسید', Hg: 'جیوه', Ag2O: 'نقره اکسید', Ag: 'نقره', 'Pb(NO3)2': 'سرب(II) نیترات',
  PbO: 'سرب(II) اکسید', 'Ca(NO3)2': 'کلسیم نیترات', 'Cu(OH)2': 'مس(II) هیدروکسید', 'Fe(OH)3': 'آهن(III) هیدروکسید', 'Al(OH)3': 'آلومینیم هیدروکسید',
  NH4NO2: 'آمونیوم نیتریت', Zn: 'روی', ZnCl2: 'روی کلرید', FeCl2: 'آهن(II) کلرید', CuSO4: 'مس(II) سولفات', FeSO4: 'آهن(II) سولفات', ZnSO4: 'روی سولفات',
  MgSO4: 'منیزیم سولفات', AgNO3: 'نقره نیترات', 'Cu(NO3)2': 'مس(II) نیترات', 'Fe(NO3)2': 'آهن(II) نیترات', Al2O3: 'آلومینیم اکسید', NaBr: 'سدیم برمید', Br2: 'برم',
  KI: 'پتاسیم یدید', I2: 'ید', KBr: 'پتاسیم برمید', KNO3: 'پتاسیم نیترات', AgCl: 'نقره کلرید', AgI: 'نقره یدید', BaCl2: 'باریم کلرید', Na2SO4: 'سدیم سولفات',
  BaSO4: 'باریم سولفات', PbI2: 'سرب(II) یدید', PbCl2: 'سرب(II) کلرید', NaNO3: 'سدیم نیترات', CaSO4: 'کلسیم سولفات', CH3COOH: 'اسید استیک (اتانوئیک اسید)',
  CH3COONa: 'سدیم استات', MnCl2: 'منگنز(II) کلرید', CaC2: 'کلسیم کاربید', CH3Cl: 'کلرومتان', CH2Cl2: 'دی‌کلرومتان', CH3COOC2H5: 'اتیل استات (اتیل اتانوات)',
  F2O: 'دی‌فلوئورید اکسیژن', 'Fe(OH)2': 'آهن(II) هیدروکسید', 'Mg(OH)2': 'منیزیم هیدروکسید',
};
const RXN_CATS = {
  all: 'همه دسته‌ها',
  combustion: 'واکنش‌های سوختن',
  synthesis: 'واکنش‌های ترکیب',
  decomposition: 'واکنش‌های تجزیه',
  single_replacement: 'واکنش‌های جابه‌جایی یگانه',
  double_replacement: 'واکنش‌های جابه‌جایی دوگانه',
  miscellaneous: 'واکنش‌های متفرقه',
};

// r: reactants, p: products, k: balanced coefficients (reactants then products)
const REACTIONS = [
  // ---------- 1. Combustion (20) ----------
  { c: 'combustion', t: 'سوختن متان', r: ['CH4', 'O2'], p: ['CO2', 'H2O'], k: [1, 2, 1, 2] },
  { c: 'combustion', t: 'سوختن اتان', r: ['C2H6', 'O2'], p: ['CO2', 'H2O'], k: [2, 7, 4, 6] },
  { c: 'combustion', t: 'سوختن پروپان', r: ['C3H8', 'O2'], p: ['CO2', 'H2O'], k: [1, 5, 3, 4] },
  { c: 'combustion', t: 'سوختن بوتان', r: ['C4H10', 'O2'], p: ['CO2', 'H2O'], k: [2, 13, 8, 10] },
  { c: 'combustion', t: 'سوختن اتن (اتیلن)', r: ['C2H4', 'O2'], p: ['CO2', 'H2O'], k: [1, 3, 2, 2] },
  { c: 'combustion', t: 'سوختن استیلن', r: ['C2H2', 'O2'], p: ['CO2', 'H2O'], k: [2, 5, 4, 2] },
  { c: 'combustion', t: 'سوختن بنزن', r: ['C6H6', 'O2'], p: ['CO2', 'H2O'], k: [2, 15, 12, 6] },
  { c: 'combustion', t: 'سوختن کامل کربن', r: ['C', 'O2'], p: ['CO2'], k: [1, 1, 1] },
  { c: 'combustion', t: 'سوختن ناقص کربن', r: ['C', 'O2'], p: ['CO'], k: [2, 1, 2] },
  { c: 'combustion', t: 'سوختن مونوکسید کربن', r: ['CO', 'O2'], p: ['CO2'], k: [2, 1, 2] },
  { c: 'combustion', t: 'سوختن هیدروژن', r: ['H2', 'O2'], p: ['H2O'], k: [2, 1, 2] },
  { c: 'combustion', t: 'سوختن گوگرد', r: ['S', 'O2'], p: ['SO2'], k: [1, 1, 1] },
  { c: 'combustion', t: 'سوختن فسفر', r: ['P4', 'O2'], p: ['P4O10'], k: [1, 5, 1] },
  { c: 'combustion', t: 'سوختن آهن در اکسیژن', r: ['Fe', 'O2'], p: ['Fe2O3'], k: [4, 3, 2] },
  { c: 'combustion', t: 'سوختن منیزیم در هوا', r: ['Mg', 'O2'], p: ['MgO'], k: [2, 1, 2] },
  { c: 'combustion', t: 'سوختن اتانول', r: ['C2H5OH', 'O2'], p: ['CO2', 'H2O'], k: [1, 3, 2, 3] },
  { c: 'combustion', t: 'سوختن متانول', r: ['CH3OH', 'O2'], p: ['CO2', 'H2O'], k: [2, 3, 2, 4] },
  { c: 'combustion', t: 'سوختن اکتان (بنزین)', r: ['C8H18', 'O2'], p: ['CO2', 'H2O'], k: [2, 25, 16, 18] },
  { c: 'combustion', t: 'سوختن گلوکز (تنفس سلولی)', r: ['C6H12O6', 'O2'], p: ['CO2', 'H2O'], k: [1, 6, 6, 6] },
  { c: 'combustion', t: 'سوختن دی‌سولفید کربن', r: ['CS2', 'O2'], p: ['CO2', 'SO2'], k: [1, 3, 1, 2] },

  // ---------- 2. Synthesis / combination (22) ----------
  { c: 'synthesis', t: 'ترکیب هیدروژن و کلر', r: ['H2', 'Cl2'], p: ['HCl'], k: [1, 1, 2] },
  { c: 'synthesis', t: 'ترکیب هیدروژن و فلوئور', r: ['H2', 'F2'], p: ['HF'], k: [1, 1, 2] },
  { c: 'synthesis', t: 'سنتز آمونیاک (فرایند هابر)', r: ['N2', 'H2'], p: ['NH3'], k: [1, 3, 2] },
  { c: 'synthesis', t: 'ترکیب سدیم و کلر', r: ['Na', 'Cl2'], p: ['NaCl'], k: [2, 1, 2] },
  { c: 'synthesis', t: 'ترکیب پتاسیم و کلر', r: ['K', 'Cl2'], p: ['KCl'], k: [2, 1, 2] },
  { c: 'synthesis', t: 'ترکیب کلسیم و کلر', r: ['Ca', 'Cl2'], p: ['CaCl2'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'ترکیب منیزیم و کلر', r: ['Mg', 'Cl2'], p: ['MgCl2'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'ترکیب آهن و کلر', r: ['Fe', 'Cl2'], p: ['FeCl3'], k: [2, 3, 2] },
  { c: 'synthesis', t: 'ترکیب مس و کلر', r: ['Cu', 'Cl2'], p: ['CuCl2'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'ترکیب آلومینیم و کلر', r: ['Al', 'Cl2'], p: ['AlCl3'], k: [2, 3, 2] },
  { c: 'synthesis', t: 'واکنش اکسید کلسیم با آب', r: ['CaO', 'H2O'], p: ['Ca(OH)2'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'واکنش اکسید سدیم با آب', r: ['Na2O', 'H2O'], p: ['NaOH'], k: [1, 1, 2] },
  { c: 'synthesis', t: 'واکنش اکسید پتاسیم با آب', r: ['K2O', 'H2O'], p: ['KOH'], k: [1, 1, 2] },
  { c: 'synthesis', t: 'واکنش تری‌اکسید گوگرد با آب', r: ['SO3', 'H2O'], p: ['H2SO4'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'واکنش دی‌اکسید کربن با آب', r: ['CO2', 'H2O'], p: ['H2CO3'], k: [1, 1, 1] },
  { c: 'synthesis', t: 'واکنش پنتاکسید دی‌نیتروژن با آب', r: ['N2O5', 'H2O'], p: ['HNO3'], k: [1, 1, 2] },
  { c: 'synthesis', t: 'واکنش P4O10 با آب', r: ['P4O10', 'H2O'], p: ['H3PO4'], k: [1, 6, 4] },
  { c: 'synthesis', t: 'اکسایش نیتروژن مونوکسید', r: ['NO', 'O2'], p: ['NO2'], k: [2, 1, 2] },
  { c: 'synthesis', t: 'اکسایش دی‌اکسید گوگرد (فرایند تماسی)', r: ['SO2', 'O2'], p: ['SO3'], k: [2, 1, 2] },
  { c: 'synthesis', t: 'اکسایش مس', r: ['Cu', 'O2'], p: ['CuO'], k: [2, 1, 2] },
  { c: 'synthesis', t: 'ترکیب سدیم و گوگرد', r: ['Na', 'S'], p: ['Na2S'], k: [2, 1, 1] },
  { c: 'synthesis', t: 'ترکیب آمونیاک و هیدروژن کلرید', r: ['NH3', 'HCl'], p: ['NH4Cl'], k: [1, 1, 1] },

  // ---------- 3. Decomposition (18) ----------
  { c: 'decomposition', t: 'تجزیه آب (الکترولیز)', r: ['H2O'], p: ['H2', 'O2'], k: [2, 2, 1] },
  { c: 'decomposition', t: 'تجزیه هیدروژن پراکسید', r: ['H2O2'], p: ['H2O', 'O2'], k: [2, 2, 1] },
  { c: 'decomposition', t: 'تجزیه پتاسیم کلرات', r: ['KClO3'], p: ['KCl', 'O2'], k: [2, 2, 3] },
  { c: 'decomposition', t: 'تجزیه پتاسیم پرمنگنات', r: ['KMnO4'], p: ['K2MnO4', 'MnO2', 'O2'], k: [2, 1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه حرارتی کلسیم کربنات', r: ['CaCO3'], p: ['CaO', 'CO2'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه حرارتی منیزیم کربنات', r: ['MgCO3'], p: ['MgO', 'CO2'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه حرارتی مس(II) کربنات', r: ['CuCO3'], p: ['CuO', 'CO2'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه حرارتی جوش شیرین', r: ['NaHCO3'], p: ['Na2CO3', 'H2O', 'CO2'], k: [2, 1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه جیوه(II) اکسید', r: ['HgO'], p: ['Hg', 'O2'], k: [2, 2, 1] },
  { c: 'decomposition', t: 'تجزیه نقره اکسید', r: ['Ag2O'], p: ['Ag', 'O2'], k: [2, 4, 1] },
  { c: 'decomposition', t: 'تجزیه سرب(II) نیترات', r: ['Pb(NO3)2'], p: ['PbO', 'NO2', 'O2'], k: [2, 2, 4, 1] },
  { c: 'decomposition', t: 'تجزیه کلسیم نیترات', r: ['Ca(NO3)2'], p: ['CaO', 'NO2', 'O2'], k: [2, 2, 4, 1] },
  { c: 'decomposition', t: 'تجزیه هیدروکسید کلسیم', r: ['Ca(OH)2'], p: ['CaO', 'H2O'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه هیدروکسید مس(II)', r: ['Cu(OH)2'], p: ['CuO', 'H2O'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه هیدروکسید آهن(III)', r: ['Fe(OH)3'], p: ['Fe2O3', 'H2O'], k: [2, 1, 3] },
  { c: 'decomposition', t: 'تجزیه هیدروکسید آلومینیم', r: ['Al(OH)3'], p: ['Al2O3', 'H2O'], k: [2, 1, 3] },
  { c: 'decomposition', t: 'تجزیه اسید کربنیک', r: ['H2CO3'], p: ['CO2', 'H2O'], k: [1, 1, 1] },
  { c: 'decomposition', t: 'تجزیه آمونیوم نیتریت', r: ['NH4NO2'], p: ['N2', 'H2O'], k: [1, 1, 2] },

  // ---------- 4. Single replacement (20) ----------
  { c: 'single_replacement', t: 'واکنش روی با اسید کلریدریک', r: ['Zn', 'HCl'], p: ['ZnCl2', 'H2'], k: [1, 2, 1, 1] },
  { c: 'single_replacement', t: 'واکنش منیزیم با اسید کلریدریک', r: ['Mg', 'HCl'], p: ['MgCl2', 'H2'], k: [1, 2, 1, 1] },
  { c: 'single_replacement', t: 'واکنش آهن با اسید کلریدریک', r: ['Fe', 'HCl'], p: ['FeCl2', 'H2'], k: [1, 2, 1, 1] },
  { c: 'single_replacement', t: 'واکنش آلومینیم با اسید کلریدریک', r: ['Al', 'HCl'], p: ['AlCl3', 'H2'], k: [2, 6, 2, 3] },
  { c: 'single_replacement', t: 'واکنش سدیم با آب', r: ['Na', 'H2O'], p: ['NaOH', 'H2'], k: [2, 2, 2, 1] },
  { c: 'single_replacement', t: 'واکنش پتاسیم با آب', r: ['K', 'H2O'], p: ['KOH', 'H2'], k: [2, 2, 2, 1] },
  { c: 'single_replacement', t: 'واکنش کلسیم با آب', r: ['Ca', 'H2O'], p: ['Ca(OH)2', 'H2'], k: [1, 2, 1, 1] },
  { c: 'single_replacement', t: 'واکنش آهن با مس(II) سولفات', r: ['Fe', 'CuSO4'], p: ['FeSO4', 'Cu'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش روی با مس(II) سولفات', r: ['Zn', 'CuSO4'], p: ['ZnSO4', 'Cu'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش منیزیم با مس(II) سولفات', r: ['Mg', 'CuSO4'], p: ['MgSO4', 'Cu'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش مس با نقره نیترات', r: ['Cu', 'AgNO3'], p: ['Cu(NO3)2', 'Ag'], k: [1, 2, 1, 2] },
  { c: 'single_replacement', t: 'واکنش آهن با نقره نیترات', r: ['Fe', 'AgNO3'], p: ['Fe(NO3)2', 'Ag'], k: [1, 2, 1, 2] },
  { c: 'single_replacement', t: 'واکنش ترمیت (آلومینیم و اکسید آهن)', r: ['Al', 'Fe2O3'], p: ['Al2O3', 'Fe'], k: [2, 1, 1, 2] },
  { c: 'single_replacement', t: 'واکنش روی با اسید سولفوریک', r: ['Zn', 'H2SO4'], p: ['ZnSO4', 'H2'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش آهن با اسید سولفوریک', r: ['Fe', 'H2SO4'], p: ['FeSO4', 'H2'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش منیزیم با اسید سولفوریک', r: ['Mg', 'H2SO4'], p: ['MgSO4', 'H2'], k: [1, 1, 1, 1] },
  { c: 'single_replacement', t: 'واکنش سدیم با اسید کلریدریک', r: ['Na', 'HCl'], p: ['NaCl', 'H2'], k: [2, 2, 2, 1] },
  { c: 'single_replacement', t: 'واکنش کلر با سدیم برمید', r: ['Cl2', 'NaBr'], p: ['NaCl', 'Br2'], k: [1, 2, 2, 1] },
  { c: 'single_replacement', t: 'واکنش کلر با پتاسیم یدید', r: ['Cl2', 'KI'], p: ['KCl', 'I2'], k: [1, 2, 2, 1] },
  { c: 'single_replacement', t: 'واکنش برم با پتاسیم یدید', r: ['Br2', 'KI'], p: ['KBr', 'I2'], k: [1, 2, 2, 1] },

  // ---------- 5. Double replacement (22) ----------
  { c: 'double_replacement', t: 'واکنش نقره نیترات و سدیم کلرید', r: ['AgNO3', 'NaCl'], p: ['AgCl', 'NaNO3'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'واکنش نقره نیترات و پتاسیم کلرید', r: ['AgNO3', 'KCl'], p: ['AgCl', 'KNO3'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'واکنش نقره نیترات و پتاسیم یدید', r: ['AgNO3', 'KI'], p: ['AgI', 'KNO3'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'واکنش باریم کلرید و سدیم سولفات', r: ['BaCl2', 'Na2SO4'], p: ['BaSO4', 'NaCl'], k: [1, 1, 1, 2] },
  { c: 'double_replacement', t: 'واکنش باریم کلرید و اسید سولفوریک', r: ['BaCl2', 'H2SO4'], p: ['BaSO4', 'HCl'], k: [1, 1, 1, 2] },
  { c: 'double_replacement', t: 'واکنش سرب(II) نیترات و پتاسیم یدید', r: ['Pb(NO3)2', 'KI'], p: ['PbI2', 'KNO3'], k: [1, 2, 1, 2] },
  { c: 'double_replacement', t: 'واکنش سرب(II) نیترات و سدیم کلرید', r: ['Pb(NO3)2', 'NaCl'], p: ['PbCl2', 'NaNO3'], k: [1, 2, 1, 2] },
  { c: 'double_replacement', t: 'واکنش کلسیم کلرید و سدیم کربنات', r: ['CaCl2', 'Na2CO3'], p: ['CaCO3', 'NaCl'], k: [1, 1, 1, 2] },
  { c: 'double_replacement', t: 'واکنش کلسیم کلرید و پتاسیم هیدروکسید', r: ['CaCl2', 'KOH'], p: ['Ca(OH)2', 'KCl'], k: [1, 2, 1, 2] },
  { c: 'double_replacement', t: 'واکنش مس(II) سولفات و سدیم هیدروکسید', r: ['CuSO4', 'NaOH'], p: ['Cu(OH)2', 'Na2SO4'], k: [1, 2, 1, 1] },
  { c: 'double_replacement', t: 'واکنش آهن(III) کلرید و سدیم هیدروکسید', r: ['FeCl3', 'NaOH'], p: ['Fe(OH)3', 'NaCl'], k: [1, 3, 1, 3] },
  { c: 'double_replacement', t: 'واکنش آهن(II) کلرید و سدیم هیدروکسید', r: ['FeCl2', 'NaOH'], p: ['Fe(OH)2', 'NaCl'], k: [1, 2, 1, 2] },
  { c: 'double_replacement', t: 'واکنش منیزیم سولفات و سدیم هیدروکسید', r: ['MgSO4', 'NaOH'], p: ['Mg(OH)2', 'Na2SO4'], k: [1, 2, 1, 1] },
  { c: 'double_replacement', t: 'خنثی‌سازی اسید کلریدریک با سدیم هیدروکسید', r: ['HCl', 'NaOH'], p: ['NaCl', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'خنثی‌سازی اسید کلریدریک با پتاسیم هیدروکسید', r: ['HCl', 'KOH'], p: ['KCl', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'خنثی‌سازی اسید سولفوریک با سدیم هیدروکسید', r: ['H2SO4', 'NaOH'], p: ['Na2SO4', 'H2O'], k: [1, 2, 1, 2] },
  { c: 'double_replacement', t: 'خنثی‌سازی اسید نیتریک با سدیم هیدروکسید', r: ['HNO3', 'NaOH'], p: ['NaNO3', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'واکنش اسید سولفوریک و کلسیم هیدروکسید', r: ['H2SO4', 'Ca(OH)2'], p: ['CaSO4', 'H2O'], k: [1, 1, 1, 2] },
  { c: 'double_replacement', t: 'خنثی‌سازی کلسیم هیدروکسید با اسید کلریدریک', r: ['HCl', 'Ca(OH)2'], p: ['CaCl2', 'H2O'], k: [2, 1, 1, 2] },
  { c: 'double_replacement', t: 'واکنش اسید استیک و سدیم هیدروکسید', r: ['CH3COOH', 'NaOH'], p: ['CH3COONa', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'double_replacement', t: 'واکنش سدیم کربنات و اسید کلریدریک', r: ['Na2CO3', 'HCl'], p: ['NaCl', 'H2O', 'CO2'], k: [1, 2, 2, 1, 1] },
  { c: 'double_replacement', t: 'واکنش کلسیم کربنات و اسید کلریدریک', r: ['CaCO3', 'HCl'], p: ['CaCl2', 'H2O', 'CO2'], k: [1, 2, 1, 1, 1] },

  // ---------- 6. Miscellaneous (21) ----------
  { c: 'miscellaneous', t: 'واکنش آمونیوم کلرید و سدیم هیدروکسید', r: ['NH4Cl', 'NaOH'], p: ['NaCl', 'NH3', 'H2O'], k: [1, 1, 1, 1, 1] },
  { c: 'miscellaneous', t: 'اکسایش اسید کلریدریک با منگنز دی‌اکسید', r: ['MnO2', 'HCl'], p: ['MnCl2', 'Cl2', 'H2O'], k: [1, 4, 1, 1, 2] },
  { c: 'miscellaneous', t: 'واکنش مس با اسید نیتریک غلیظ', r: ['Cu', 'HNO3'], p: ['Cu(NO3)2', 'NO2', 'H2O'], k: [1, 4, 1, 2, 2] },
  { c: 'miscellaneous', t: 'واکنش مس با اسید نیتریک رقیق', r: ['Cu', 'HNO3'], p: ['Cu(NO3)2', 'NO', 'H2O'], k: [3, 8, 3, 2, 4] },
  { c: 'miscellaneous', t: 'واکنش مس با اسید سولفوریک غلیظ', r: ['Cu', 'H2SO4'], p: ['CuSO4', 'SO2', 'H2O'], k: [1, 2, 1, 1, 2] },
  { c: 'miscellaneous', t: 'واکنش کربن با اسید سولفوریک غلیظ', r: ['C', 'H2SO4'], p: ['CO2', 'SO2', 'H2O'], k: [1, 2, 1, 2, 2] },
  { c: 'miscellaneous', t: 'اکسایش کاتالیزوری آمونیاک', r: ['NH3', 'O2'], p: ['NO', 'H2O'], k: [4, 5, 4, 6] },
  { c: 'miscellaneous', t: 'واکنش دی‌اکسید نیتروژن با آب', r: ['NO2', 'H2O'], p: ['HNO3', 'NO'], k: [3, 1, 2, 1] },
  { c: 'miscellaneous', t: 'واکنش جوش شیرین با سدیم هیدروکسید', r: ['NaHCO3', 'NaOH'], p: ['Na2CO3', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'miscellaneous', t: 'واکنش جوش شیرین با اسید سولفوریک', r: ['NaHCO3', 'H2SO4'], p: ['Na2SO4', 'H2O', 'CO2'], k: [2, 1, 1, 2, 2] },
  { c: 'miscellaneous', t: 'فتوسنتز', r: ['CO2', 'H2O'], p: ['C6H12O6', 'O2'], k: [6, 6, 1, 6] },
  { c: 'miscellaneous', t: 'تخمیر گلوکز', r: ['C6H12O6'], p: ['C2H5OH', 'CO2'], k: [1, 2, 2] },
  { c: 'miscellaneous', t: 'تولید استیلن از کاربید کلسیم', r: ['CaC2', 'H2O'], p: ['Ca(OH)2', 'C2H2'], k: [1, 2, 1, 1] },
  { c: 'miscellaneous', t: 'کلریناسیون متان (یک مرحله)', r: ['CH4', 'Cl2'], p: ['CH3Cl', 'HCl'], k: [1, 1, 1, 1] },
  { c: 'miscellaneous', t: 'کلریناسیون متان (دو مرحله)', r: ['CH4', 'Cl2'], p: ['CH2Cl2', 'HCl'], k: [1, 2, 1, 2] },
  { c: 'miscellaneous', t: 'آب‌دار شدن اتن', r: ['C2H4', 'H2O'], p: ['C2H5OH'], k: [1, 1, 1] },
  { c: 'miscellaneous', t: 'هیدروژن‌دار کردن اتن', r: ['C2H4', 'H2'], p: ['C2H6'], k: [1, 1, 1] },
  { c: 'miscellaneous', t: 'هیدروژن‌دار کردن استیلن', r: ['C2H2', 'H2'], p: ['C2H4'], k: [1, 1, 1] },
  { c: 'miscellaneous', t: 'استری شدن اسید استیک و اتانول', r: ['CH3COOH', 'C2H5OH'], p: ['CH3COOC2H5', 'H2O'], k: [1, 1, 1, 1] },
  { c: 'miscellaneous', t: 'اکسایش اسید کلریدریک با پتاسیم پرمنگنات', r: ['KMnO4', 'HCl'], p: ['KCl', 'MnCl2', 'Cl2', 'H2O'], k: [2, 16, 2, 2, 5, 8] },
  { c: 'miscellaneous', t: 'الکترولیز محلول سدیم کلرید (کلر-قلیا)', r: ['NaCl', 'H2O'], p: ['NaOH', 'H2', 'Cl2'], k: [2, 2, 2, 1, 1] },
];

const speciesName = (f) => SPECIES_NAMES[f] || f;
const rxnState = { cat: 'all', query: '', idx: 0, balanced: false };

function reactionFiltered() {
  const q = rxnState.query.trim().toLowerCase();
  return REACTIONS.filter((rxn) => {
    if (rxnState.cat !== 'all' && rxn.c !== rxnState.cat) return false;
    if (!q) return true;
    if (rxn.t.toLowerCase().includes(q)) return true;
    return [...rxn.r, ...rxn.p].some((f) => f.toLowerCase().includes(q) || speciesName(f).includes(rxnState.query.trim()) || speciesName(f).toLowerCase().includes(q));
  });
}

function reactionSideHtml(list, coeffs, offset, balanced) {
  return list.map((f, i) => {
    const c = balanced ? coeffs[offset + i] : 1;
    return `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0.25rem 0.3rem">
      <span dir="ltr" style="font-size:1.28rem;color:#f1f5f9">${c > 1 ? c + ' ' : ''}${formulaHtml(f)}</span>
      <span style="font-size:0.68rem;font-weight:500;color:#94a3b8;margin-top:0.15rem">${escHtml(speciesName(f))}</span>
    </span>`;
  }).join('<span style="font-size:1.15rem;color:#38e8ff;margin:0 0.1rem">+</span>');
}

function reactionEquationHtml(rxn, balanced) {
  return `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.25rem">
    ${reactionSideHtml(rxn.r, rxn.k, 0, balanced)}
    <span style="font-size:1.5rem;color:#fbbf24;margin:0 0.5rem">⟶</span>
    ${reactionSideHtml(rxn.p, rxn.k, rxn.r.length, balanced)}
  </div>`;
}

function updateReactionUI() {
  const list = reactionFiltered();
  const sel = $('rxnSelect');
  if (!list.length) {
    sel.innerHTML = '<option value="">موردی پیدا نشد</option>';
    $('rxnEquationBox').innerHTML = '<span class="muted-text">واکنشی با این فیلتر پیدا نشد.</span>';
    $('rxnNotesText').textContent = '';
    $('rxnCategoryBadge').textContent = '';
    $('rxnBalancePill').textContent = '—';
    return;
  }
  if (!list.includes(REACTIONS[rxnState.idx])) {
    rxnState.idx = REACTIONS.indexOf(list[0]);
    rxnState.balanced = false;
  }
  sel.innerHTML = list.map((rxn) => `<option value="${REACTIONS.indexOf(rxn)}">${escHtml(rxn.t)} — ${escHtml(rxn.r.join(' + '))} → ${escHtml(rxn.p.join(' + '))}</option>`).join('');
  sel.value = String(rxnState.idx);
  const rxn = REACTIONS[rxnState.idx];
  $('rxnCategoryBadge').textContent = RXN_CATS[rxn.c];
  const pill = $('rxnBalancePill');
  pill.textContent = rxnState.balanced ? 'موازنه‌شده' : 'ناموازنه';
  pill.className = `status-pill ${rxnState.balanced ? 'balanced' : 'unbalanced'}`;
  $('rxnEquationBox').innerHTML = reactionEquationHtml(rxn, rxnState.balanced);
  $('rxnNotesText').textContent = rxnState.balanced
    ? `معادله موازنه شد: ضرایب [${rxn.k.join('، ')}] به ترتیب برای ${[...rxn.r, ...rxn.p].join('، ')} قرار گرفتند. تعداد اتم‌های هر عنصر در دو طرف برابر است.`
    : 'این معادله هنوز موازنه نشده است. روی دکمه «موازنه کن» بزنید تا ضرایب درست و نام ترکیبات زیر فرمول‌ها نمایش داده شود.';
}

function initReactionsModule() {
  if (initReactionsModule.done) return;
  initReactionsModule.done = true;
  const catSel = $('rxnCategorySelect');
  rxnState.cat = catSel.value || 'all';
  rxnState.query = $('rxnSearchInput').value || '';
  rxnState.idx = 0;
  rxnState.balanced = false;
  updateReactionUI();

  catSel.addEventListener('change', () => { rxnState.cat = catSel.value; rxnState.balanced = false; updateReactionUI(); });
  $('rxnSearchInput').addEventListener('input', (e) => { rxnState.query = e.target.value; rxnState.balanced = false; updateReactionUI(); });
  $('rxnSelect').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === '') return;
    rxnState.idx = +v;
    rxnState.balanced = false;
    updateReactionUI();
  });
  $('balanceReactionBtn').addEventListener('click', () => { rxnState.balanced = true; updateReactionUI(); });
  $('resetReactionBtn').addEventListener('click', () => { rxnState.balanced = false; updateReactionUI(); });
}
// =====================================================================
//  MODULE 5 — STOICHIOMETRY
// =====================================================================
const AVOGADRO = 6.022e23;
const UNIT_FA = { g: 'گرم (g)', mol: 'مول (mol)', volume: 'لیتر (L)', particles: 'ذره' };
const UNIT_SYM = { g: 'g', mol: 'mol', volume: 'L', particles: 'ذره' };
const stoichState = {
  rxnIdx: 0, knownIdx: 0, unknownIdx: 1, knownUnit: 'g', unknownUnit: 'g', gasMode: 'stp', density: 1.25,
  purityMode: 'none', purity: 80, yieldMode: 'none', yieldPct: 75, knownValue: 10, steps: [], shown: 0, calc: null,
};

function stoichSpecies() {
  const rxn = REACTIONS[stoichState.rxnIdx];
  const list = [];
  rxn.r.forEach((f, i) => list.push({ f, name: speciesName(f), coeff: rxn.k[i], side: 'واکنش‌دهنده' }));
  rxn.p.forEach((f, i) => list.push({ f, name: speciesName(f), coeff: rxn.k[rxn.r.length + i], side: 'فرآورده' }));
  return list;
}

function fillStoichReactionSelect() {
  const sel = $('stoichReactionSelect');
  sel.innerHTML = REACTIONS.map((r, i) => `<option value="${i}">${escHtml(r.t)} — ${escHtml(r.r.join(' + '))} → ${escHtml(r.p.join(' + '))}</option>`).join('');
  sel.value = String(stoichState.rxnIdx);
}

function fillStoichSpeciesSelects() {
  const sp = stoichSpecies();
  const opts = sp.map((s, i) => `<option value="${i}">${escHtml(s.f)} — ${escHtml(s.name)} (${s.side}، ضریب ${s.coeff})</option>`).join('');
  $('stoichKnownSelect').innerHTML = opts;
  $('stoichUnknownSelect').innerHTML = opts;
  if (!(stoichState.knownIdx >= 0 && stoichState.knownIdx < sp.length)) stoichState.knownIdx = 0;
  if (!(stoichState.unknownIdx >= 0 && stoichState.unknownIdx < sp.length)) stoichState.unknownIdx = 0;
  $('stoichKnownSelect').value = String(stoichState.knownIdx);
  $('stoichUnknownSelect').value = String(stoichState.unknownIdx);
}

function readStoichInputs() {
  const s = stoichState;
  s.rxnIdx = +$('stoichReactionSelect').value || 0;
  s.knownIdx = +$('stoichKnownSelect').value || 0;
  const unk = $('stoichUnknownSelect').value;
  s.unknownIdx = unk === '' ? 0 : +unk;
  s.knownUnit = $('stoichKnownUnitSelect').value;
  s.unknownUnit = $('stoichUnknownUnitSelect').value;
  s.gasMode = $('stoichGasConditionSelect').value;
  s.density = parseFloat($('stoichDensityInput').value);
  if (!isFinite(s.density)) s.density = 0;
  s.purityMode = $('stoichPurityModeSelect').value;
  s.purity = parseFloat($('stoichPurityInput').value);
  if (!isFinite(s.purity) || s.purity <= 0) s.purity = 100;
  s.purity = Math.min(100, s.purity);
  s.yieldMode = $('stoichYieldModeSelect').value;
  s.yieldPct = parseFloat($('stoichYieldInput').value);
  if (!isFinite(s.yieldPct) || s.yieldPct <= 0) s.yieldPct = 100;
  s.yieldPct = Math.min(100, s.yieldPct);
  s.knownValue = parseFloat($('stoichKnownValueInput').value);
  if (!isFinite(s.knownValue)) s.knownValue = 0;
}

function buildStoichSteps() {
  const s = stoichState;
  const sp = stoichSpecies();
  const known = sp[s.knownIdx] || sp[0];
  const unknown = sp[s.unknownIdx] || sp[sp.length - 1];
  const kM = molarMass(known.f);
  const uM = molarMass(unknown.f);
  const steps = [];
  let val = s.knownValue;
  let warn = '';
  const addStep = (title, desc, num, den, factor) => {
    const before = val;
    val = val * factor;
    steps.push({ title, desc, num, den, factor, before, after: val });
  };

  // 1) purity (input is the impure material)
  if (s.purityMode === 'impure_to_pure') {
    addStep('تبدیل ماده ناخالص به خالص',
      `مقدار داده‌شده ماده ناخالص را در کسر خلوص ضرب می‌کنیم (${fmtNum(s.purity)} گرم ماده خالص در هر 100 گرم ماده ناخالص).`,
      `${fmtNum(s.purity)} g ماده خالص`, '100 g ماده ناخالص', s.purity / 100);
  }

  // 2) known substance -> mol
  if (s.knownUnit === 'g') {
    addStep('تبدیل جرم ماده معلوم به مول',
      `جرم ماده معلوم را بر جرم مولی آن تقسیم می‌کنیم. جرم مولی ${known.f} برابر ${fmtNum(kM, 3)} g/mol است.`,
      `1 mol ${formulaHtml(known.f)}`, `${fmtNum(kM, 3)} g`, 1 / kM);
  } else if (s.knownUnit === 'volume') {
    if (!isGasFormula(known.f)) warn = `توجه: ${known.f} در شرایط استاندارد گاز نیست؛ رابطه حجم مولی فقط برای گازها درست است.`;
    if (s.gasMode === 'stp') {
      addStep('تبدیل حجم گاز در شرایط STP به مول',
        'در شرایط STP، هر 1 مول از هر گاز 22.4 لیتر حجم دارد.',
        `1 mol ${formulaHtml(known.f)}`, '22.4 L', 1 / 22.4);
    } else {
      if (!(s.density > 0)) warn = 'چگالی ماده گازی باید بزرگ‌تر از صفر باشد.';
      addStep('تبدیل حجم گاز به جرم (شرایط غیر STP)',
        `با استفاده از چگالی ${fmtNum(s.density)} g/L، جرم ماده گازی را به دست می‌آوریم.`,
        `${fmtNum(s.density)} g ماده`, '1 L ماده', s.density);
      addStep('تبدیل جرم ماده معلوم به مول',
        `جرم به دست‌آمده را بر جرم مولی ${known.f} تقسیم می‌کنیم.`,
        `1 mol ${formulaHtml(known.f)}`, `${fmtNum(kM, 3)} g`, 1 / kM);
    }
  } else if (s.knownUnit === 'particles') {
    addStep('تبدیل تعداد ذرات به مول',
      'تعداد ذرات را بر عدد آووگادرو (6.022 × 10²³) تقسیم می‌کنیم.',
      '1 mol ماده', '6.022 × 10²³ ذره', 1 / AVOGADRO);
  }

  // 3) mole ratio from balanced coefficients
  addStep('نسبت مولی از ضرایب موازنه',
    `در معادله موازنه‌شده، نسبت مول ماده مجهول به ماده معلوم ${unknown.coeff} به ${known.coeff} است.`,
    `${toFa(unknown.coeff)} mol ${formulaHtml(unknown.f)}`, `${toFa(known.coeff)} mol ${formulaHtml(known.f)}`, unknown.coeff / known.coeff);

  // 4) mol -> unknown unit
  if (s.unknownUnit === 'g') {
    addStep('تبدیل مول به جرم ماده مجهول',
      `مول ماده مجهول را در جرم مولی آن ضرب می‌کنیم. جرم مولی ${unknown.f} برابر ${fmtNum(uM, 3)} g/mol است.`,
      `${fmtNum(uM, 3)} g`, `1 mol ${formulaHtml(unknown.f)}`, uM);
  } else if (s.unknownUnit === 'volume') {
    if (!isGasFormula(unknown.f)) warn = warn || `توجه: ${unknown.f} در شرایط استاندارد گاز نیست؛ رابطه حجم مولی فقط برای گازها درست است.`;
    if (s.gasMode === 'stp') {
      addStep('تبدیل مول به حجم گاز در شرایط STP',
        'در شرایط STP، هر 1 مول از هر گاز 22.4 لیتر حجم دارد.',
        '22.4 L', `1 mol ${formulaHtml(unknown.f)}`, 22.4);
    } else {
      addStep('تبدیل مول به جرم ماده مجهول',
        `ابتدا مول را در جرم مولی ${unknown.f} ضرب می‌کنیم.`,
        `${fmtNum(uM, 3)} g`, `1 mol ${formulaHtml(unknown.f)}`, uM);
      if (!(s.density > 0)) warn = 'چگالی ماده گازی باید بزرگ‌تر از صفر باشد.';
      addStep('تبدیل جرم به حجم (شرایط غیر STP)',
        `با چگالی ${fmtNum(s.density)} g/L، جرم را بر چگالی تقسیم می‌کنیم تا حجم به دست آید.`,
        '1 L ماده', `${fmtNum(s.density)} g`, s.density > 0 ? 1 / s.density : 0);
    }
  } else if (s.unknownUnit === 'particles') {
    addStep('تبدیل مول به تعداد ذرات',
      'مول ماده مجهول را در عدد آووگادرو (6.022 × 10²³) ضرب می‌کنیم.',
      '6.022 × 10²³ ذره', '1 mol ماده', AVOGADRO);
  }

  // 5) purity (output is the impure material)
  if (s.purityMode === 'pure_to_impure') {
    addStep('تبدیل ماده خالص به ماده ناخالص (کسر آخر)',
      `مقدار خالص را در نسبت 100 گرم ناخالص به ${fmtNum(s.purity)} گرم خالص ضرب می‌کنیم.`,
      '100 g ماده ناخالص', `${fmtNum(s.purity)} g ماده خالص`, 100 / s.purity);
  }

  // 6) percent yield
  if (s.yieldMode === 'theoretical_to_actual') {
    addStep('اعمال بازده درصدی (کسر آخر)',
      `برای به دست آوردن مقدار عملی فرآورده، مقدار نظری را در R/100 ضرب می‌کنیم: R = ${fmtNum(s.yieldPct)}٪.`,
      `${fmtNum(s.yieldPct)} g عملی`, '100 g نظری', s.yieldPct / 100);
  } else if (s.yieldMode === 'actual_to_theoretical') {
    addStep('اعمال بازده درصدی برای واکنش‌دهنده (کسر آخر)',
      `برای به دست آوردن مقدار اولیه واکنش‌دهنده از روی مقدار عملی فرآورده، آن را در 100/R ضرب می‌کنیم: R = ${fmtNum(s.yieldPct)}٪.`,
      '100 g نظری', `${fmtNum(s.yieldPct)} g عملی`, 100 / s.yieldPct);
  }

  return { known, unknown, kM, uM, steps, finalVal: val, warn };
}

function renderStoichChain() {
  const s = stoichState;
  const calc = s.calc;
  if (!calc) return;
  const total = calc.steps.length;
  const shown = Math.min(s.shown, total);
  const chain = $('linearFractionChain');
  const breakdown = $('stoichStepBreakdownList');
  const resultBox = $('stoichResultPanel');

  $('stoichStepCounter').textContent = `گام ${toFa(shown)} از ${toFa(total)} اضافه شده`;

  if (shown === 0) {
    chain.innerHTML = '<span class="chain-placeholder" dir="rtl">برای شروع ساخت زنجیره کسرها، روی دکمه «افزودن گام بعدی» کلیک کنید.</span>';
  } else {
    let html = `<span class="chain-fraction-item"><strong dir="ltr" style="color:#fde68a">${fmtNum(s.knownValue)} ${UNIT_SYM[s.knownUnit]}</strong><span class="step-tag">${formulaHtml(calc.known.f)}</span></span>`;
    for (let i = 0; i < shown; i++) {
      const st = calc.steps[i];
      html += `<span class="chain-fraction-item"><span class="times-sign">×</span>${fracHtml(st.num, st.den)}<span class="step-tag">گام ${toFa(i + 1)}</span></span>`;
    }
    chain.innerHTML = html;
  }

  breakdown.innerHTML = calc.steps.slice(0, shown).map((st, i) => `
    <div class="stoich-step-card">
      <strong>گام ${toFa(i + 1)}: ${escHtml(st.title)}</strong>
      <div style="font-weight:500;color:#cbd5e1;margin-top:0.15rem">${escHtml(st.desc)}</div>
      <div dir="ltr" style="margin-top:0.3rem;color:#7dd3fc;font-family:'Plus Jakarta Sans',monospace">${fmtNum(st.before, 4)} × ${fmtNum(st.factor, 5)} = ${fmtNum(st.after, 4)}</div>
    </div>`).join('');

  if (total > 0 && shown === total) {
    const unitWord = UNIT_FA[s.unknownUnit];
    let html = `<div>پاسخ نهایی: ماده مجهول ${formulaHtml(calc.unknown.f)} (${escHtml(calc.unknown.name)}) مقدار <span dir="ltr" style="color:#38e8ff;font-size:1.1rem">${fmtNum(calc.finalVal, 4)}</span> ${unitWord} است.</div>`;
    html += `<div style="font-weight:500;font-size:0.85rem;margin-top:0.4rem;color:#cbd5e1">نسبت مولی از معادله موازنه‌شده: ${toFa(calc.known.coeff)} mol ${formulaHtml(calc.known.f)} : ${toFa(calc.unknown.coeff)} mol ${formulaHtml(calc.unknown.f)} — جرم مولی معلوم ${fmtNum(calc.kM, 3)} g/mol، مجهول ${fmtNum(calc.uM, 3)} g/mol.</div>`;
    if (calc.warn) html += `<div style="color:#fda4af;font-weight:600;margin-top:0.45rem">${escHtml(calc.warn)}</div>`;
    resultBox.innerHTML = html;
  } else {
    resultBox.innerHTML = '<span class="muted-text">پس از نمایش همه گام‌ها، پاسخ نهایی این بخش نمایش داده می‌شود.</span>';
  }
}

function refreshStoich({ resetShown = true } = {}) {
  readStoichInputs();
  stoichState.calc = buildStoichSteps();
  if (resetShown) stoichState.shown = 0;
  const calc = stoichState.calc;
  const s = stoichState;
  let massSub = `M(${calc.known.f}) = ${fmtNum(calc.kM, 2)} g/mol`;
  if (calc.unknown.f !== calc.known.f) massSub += ` • M(${calc.unknown.f}) = ${fmtNum(calc.uM, 2)} g/mol`;
  $('stageMassSub').textContent = massSub;
  $('stageMolesSub').textContent = `نسبت ضرایب: ${toFa(calc.known.coeff)} : ${toFa(calc.unknown.coeff)}`;
  $('stageParticlesSub').innerHTML = 'N<sub>A</sub> = 6.022 × 10²³';
  $('stoichStageStatus').textContent = `تبدیل ${UNIT_FA[s.knownUnit]} به ${UNIT_FA[s.unknownUnit]} — ماده معلوم: ${calc.known.f} (${calc.known.name}) ← ماده مجهول: ${calc.unknown.f} (${calc.unknown.name})`;
  renderStoichChain();
}

// ---------------------- stage diagram animation ----------------------
const STAGE_BOXES = ['boxMass', 'boxMoles', 'boxParticles'];
const STAGE_ARROWS = ['arrowMassToMol', 'arrowMolToMass', 'arrowMolToParticles', 'arrowParticlesToMol'];
const stageAnim = { active: false, seq: [], idx: 0, acc: 0, last: 0 };

function setStageHighlight(id) {
  for (const elId of [...STAGE_BOXES, ...STAGE_ARROWS]) {
    const el = $(elId);
    if (!el) continue;
    el.classList.toggle('active-rect', elId === id && STAGE_BOXES.includes(elId));
    el.classList.toggle('highlighted', elId === id && STAGE_ARROWS.includes(elId));
  }
}

function buildStageSequence() {
  const s = stoichState;
  const seq = [];
  if (s.knownUnit === 'g' || s.knownUnit === 'volume') seq.push('boxMass', 'arrowMassToMol');
  else if (s.knownUnit === 'particles') seq.push('boxParticles', 'arrowParticlesToMol');
  seq.push('boxMoles');
  if (s.unknownUnit === 'g' || s.unknownUnit === 'volume') seq.push('arrowMolToMass', 'boxMass');
  else if (s.unknownUnit === 'particles') seq.push('arrowMolToParticles', 'boxParticles');
  return seq;
}

function stepStageAnim(ts) {
  if (!stageAnim.active) return;
  const raw = stageAnim.last ? Math.min(0.05, (ts - stageAnim.last) / 1000) : 0.016;
  stageAnim.last = ts;
  if (!state.paused) {
    stageAnim.acc += raw * state.speed;
    if (stageAnim.acc >= 0.85) {
      stageAnim.acc = 0;
      stageAnim.idx++;
      if (stageAnim.idx >= stageAnim.seq.length) {
        stageAnim.active = false;
        return;
      }
      setStageHighlight(stageAnim.seq[stageAnim.idx]);
    }
  }
  requestAnimationFrame(stepStageAnim);
}

function playStageAnimation() {
  const seq = buildStageSequence();
  stageAnim.seq = seq;
  stageAnim.idx = 0;
  stageAnim.acc = 0;
  stageAnim.last = 0;
  stageAnim.active = true;
  setStageHighlight(seq[0]);
  requestAnimationFrame(stepStageAnim);
}

function initStoichModule() {
  if (initStoichModule.done) return;
  initStoichModule.done = true;

  stoichState.rxnIdx = 0;
  fillStoichReactionSelect();
  const firstRxn = REACTIONS[stoichState.rxnIdx];
  stoichState.knownIdx = 0;
  stoichState.unknownIdx = firstRxn.r.length;
  fillStoichSpeciesSelects();
  refreshStoich();

  $('stoichReactionSelect').addEventListener('change', () => {
    stoichState.rxnIdx = +$('stoichReactionSelect').value || 0;
    const rxn = REACTIONS[stoichState.rxnIdx];
    stoichState.knownIdx = 0;
    stoichState.unknownIdx = rxn.r.length;
    fillStoichSpeciesSelects();
    refreshStoich();
  });
  const plainIds = ['stoichKnownSelect', 'stoichUnknownSelect', 'stoichKnownUnitSelect', 'stoichUnknownUnitSelect', 'stoichGasConditionSelect', 'stoichDensityInput', 'stoichPurityModeSelect', 'stoichPurityInput', 'stoichYieldModeSelect', 'stoichYieldInput', 'stoichKnownValueInput'];
  for (const id of plainIds) {
    const el = $(id);
    el.addEventListener('change', () => refreshStoich());
    if (el.type === 'number') el.addEventListener('input', () => refreshStoich());
  }
  $('stoichProblemTypeSelect').addEventListener('change', (e) => {
    const t = e.target.value;
    const setVal = (id, v) => { $(id).value = v; };
    if (t === 'mole_mole') { setVal('stoichKnownUnitSelect', 'mol'); setVal('stoichUnknownUnitSelect', 'mol'); }
    else if (t === 'mass_mass') { setVal('stoichKnownUnitSelect', 'g'); setVal('stoichUnknownUnitSelect', 'g'); }
    else if (t === 'mass_vol_stp') { setVal('stoichKnownUnitSelect', 'g'); setVal('stoichUnknownUnitSelect', 'volume'); setVal('stoichGasConditionSelect', 'stp'); }
    else if (t === 'mass_vol_non_stp') { setVal('stoichKnownUnitSelect', 'g'); setVal('stoichUnknownUnitSelect', 'volume'); setVal('stoichGasConditionSelect', 'non_stp'); }
    else if (t === 'particles_mole') { setVal('stoichKnownUnitSelect', 'particles'); setVal('stoichUnknownUnitSelect', 'mol'); }
    refreshStoich();
  });
  $('addStoichStepBtn').addEventListener('click', () => {
    const total = stoichState.calc ? stoichState.calc.steps.length : 0;
    if (stoichState.shown < total) { stoichState.shown++; renderStoichChain(); }
  });
  $('showAllStoichStepsBtn').addEventListener('click', () => {
    stoichState.shown = stoichState.calc ? stoichState.calc.steps.length : 0;
    renderStoichChain();
  });
  $('resetStoichStepsBtn').addEventListener('click', () => { stoichState.shown = 0; renderStoichChain(); });
  $('playStageMotionBtn').addEventListener('click', playStageAnimation);
  $('replayStageMotionBtn').addEventListener('click', playStageAnimation);
}
// =====================================================================
//  MODULE 6 — PERIODIC TABLE (118 elements)
// =====================================================================
const periodicState = { query: '', selectedZ: null };
const periodicCells = new Map(); // z -> [cells]

function edotHtml(sym, ve, large = false) {
  // Standard Lewis (electron-dot) rule: the first four valence electrons go
  // singly on the right, left, top and bottom sides; the 5th to 8th electrons
  // pair up on the top, bottom, right and left sides, in that order.
  const n = Math.max(0, Math.min(8, Math.round(Number(ve) || 0)));
  const isHelium = sym === 'He' && n === 2;
  const single = [n >= 1, n >= 2, n >= 3, n >= 4]; // right, left, top, bottom
  const paired = [n >= 5, n >= 6, n >= 7, n >= 8]; // top, bottom, right, left
  // Helium (1s²) is a duet complete shell: both electrons stay paired on one side.
  const r = isHelium ? 0 : (single[0] ? 1 : 0) + (paired[2] ? 1 : 0);
  const l = isHelium ? 0 : (single[1] ? 1 : 0) + (paired[3] ? 1 : 0);
  const t = isHelium ? 2 : (single[2] ? 1 : 0) + (paired[0] ? 1 : 0);
  const b = isHelium ? 0 : (single[3] ? 1 : 0) + (paired[1] ? 1 : 0);
  const pips = (n) => '<span class="edot-pip"></span>'.repeat(n);
  return `<span class="edot-grid-box${large ? ' large' : ''}" dir="ltr">
    <span class="edot-side-top">${pips(t)}</span>
    <span class="edot-side-left">${pips(l)}</span>
    <span class="edot-sym-center">${sym}</span>
    <span class="edot-side-right">${pips(r)}</span>
    <span class="edot-side-bottom">${pips(b)}</span>
  </span>`;
}

function buildPeriodicGrids() {
  const grids = { elements: $('periodicGrid118'), lewis: $('lewisGrid118'), ions: $('ionsGrid118') };
  // detail cards are children of the grids, so keep their references before clearing
  const details = {
    elements: $('periodicDetailElements'),
    lewis: $('periodicDetailLewis'),
    ions: $('periodicDetailIons'),
  };
  for (const key in grids) { grids[key].innerHTML = ''; }
  periodicCells.clear();
  const placeholders = {
    elements: 'روی هر عنصر کلیک کنید تا عدد اتمی، عدد جرمی، جرم اتمی میانگین و نام آن در این کادر نمایش داده شود.',
    lewis: 'روی هر عنصر کلیک کنید تا شکل منظم قرارگیری الکترون‌های ظرفیت اطراف نماد شیمیایی نمایش داده شود.',
    ions: 'روی هر عنصر کلیک کنید تا بارهای معمول و نام صحیح یون‌های آن نمایش داده شود.',
  };
  for (const key in details) {
    details[key].innerHTML = `<div class="detail-placeholder">${placeholders[key]}</div>`;
    details[key].style.gridRow = '1 / 4';
    details[key].style.gridColumn = '4 / 12';
  }
  grids.elements.appendChild(details.elements);
  grids.lewis.appendChild(details.lewis);
  grids.ions.appendChild(details.ions);

  for (const el of ELEMENTS) {
    const ionTxt = el.ions.length ? ionLabel(el.sym, el.ions[0]) : '—';
    const ionName = el.ions.length ? ionNameFa(el, el.ions[0]) : '—';
    const firstIonCfg = el.ions.length ? (el.ions[0] > 0 ? ionConfigList(el, el.ions[0]) : fillConfig(el.z - el.ions[0])) : null;
    const ionCore = firstIonCfg ? (nobleCoreInfo(el.z - el.ions[0], firstIonCfg).core || '—') : '—';
    const cellConfigs = [
      { mode: 'elements', html: `<span class="el-z">${el.z}</span><span class="el-sym">${el.sym}</span><span class="el-name-fa">${el.fa}</span><span class="el-sub-badge" dir="ltr">${fmtNum(el.mass, 2)}</span>` },
      { mode: 'lewis', html: `<span class="el-z">${el.z}</span>${edotHtml(el.sym, el.valence, false)}<span class="el-name-fa">${el.fa}</span>` },
      { mode: 'ions', html: `<span class="el-z">${el.z}</span><span class="el-ion-name" title="${ionName}">${ionName}</span><span class="el-sym el-ion-sym" dir="ltr">${ionTxt}</span><span class="el-sub-badge" dir="ltr">${ionCore && ionCore !== '—' ? `[${ionCore}]` : '—'}</span>` },
    ];
    const cells = [];
    for (const cfg of cellConfigs) {
      const cell = document.createElement('div');
      cell.className = `element-cell block-${el.block}`;
      cell.style.gridRow = String(el.row);
      cell.style.gridColumn = String(el.col);
      cell.dataset.z = String(el.z);
      cell.dataset.mode = cfg.mode;
      cell.title = `${el.z} — ${el.sym} — ${el.fa} (${el.en})${cfg.mode === 'ions' && el.ions.length ? ` — ${ionName} ${ionTxt}` : ''}`;
      cell.innerHTML = cfg.html;
      cell.addEventListener('click', () => selectPeriodicElement(el.z));
      grids[cfg.mode].appendChild(cell);
      cells.push(cell);
    }
    if (el.block === 'f') {
      for (const cell of cells) cell.title += ' — سری لانتانید/اکتینید';
    }
    periodicCells.set(el.z, cells);
  }
}

function showPeriodicDetail(el) {
  const cfgFull = nobleCoreText(el.z);
  const configStr = configText(fillConfig(el.z));
  const detailEl = $('periodicDetailElements');
  detailEl.innerHTML = `
    <div class="top-detail-header">
      <strong style="font-size:0.9rem;color:#38e8ff">${el.fa} — ${escHtml(el.en)}</strong>
      <span class="badge">Z = ${el.z}</span>
    </div>
    <div class="top-detail-body">
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:62px;border-right:1px solid rgba(125,211,252,0.18);padding-right:0.55rem">
        <span style="font-size:1.85rem;font-weight:800;line-height:1.1" dir="ltr">${el.sym}</span>
        <span style="font-size:0.68rem;color:#94a3b8" dir="ltr">${el.block}-block</span>
      </div>
      <div class="top-detail-metrics">
        <span>عدد اتمی: <strong>${el.z}</strong></span>
        <span>جرم اتمی میانگین: <strong>${fmtNum(el.mass, 3)} u</strong></span>
        <span>دوره: <strong>${el.period}</strong></span>
        <span>گروه: <strong>${el.group}</strong></span>
        <span>الکترون ظرفیت: <strong>${el.valence}${el.valenceApprox ? ' (تقریبی/نمایشی)' : ''}</strong></span>
        <span>دسته: <strong>${el.block}-block</strong></span>
      </div>
    </div>
    <div style="margin-top:0.28rem;font-size:0.7rem;color:#cbd5e1;text-align:center">آرایش الکترونی: <span dir="ltr" style="color:#7dd3fc">${cfgFull}</span></div>`;

  const detailLewis = $('periodicDetailLewis');
  detailLewis.innerHTML = `
    <div class="top-detail-header">
      <strong style="font-size:0.9rem;color:#38e8ff">${el.fa} — ${el.sym}</strong>
      <span class="badge">ساختار الکترون-نقطه‌ای</span>
    </div>
    <div class="top-detail-body" style="justify-content:center">
      <div style="display:flex;flex-direction:column;align-items:center;gap:0.3rem">
        ${edotHtml(el.sym, el.valence, true)}
        <span style="font-size:0.72rem;color:#cbd5e1">${toFa(el.valence)} الکترون ظرفیت</span>
      </div>
      <div class="top-detail-metrics" style="grid-template-columns:1fr">
        <span>دوره / گروه: <strong>${el.period} / ${el.group}</strong></span>
        <span>الکترون‌های ظرفیت${el.valenceApprox ? ' (تقریبی/نمایشی)' : ''}: <strong>${el.valence}</strong></span>
        <span>جرم اتمی: <strong>${fmtNum(el.mass, 3)} u</strong></span>
        <span style="grid-column:1/-1">آرایش: <span dir="ltr" style="color:#7dd3fc">${cfgFull}</span></span>
      </div>
    </div>
    ${el.valenceApprox ? '<div class="muted-text" style="margin-top:0.3rem;text-align:center;font-size:0.68rem">برای عناصر واسطه (بلوک d) و سری لانتانید/اکتینید این نمایش الکترون-نقطه‌ای تقریبی/نمایشی است؛ تعداد دقیق الکترون‌های ظرفیت از آرایش الکترونی بالا به دست می‌آید.</div>' : ''}`;

  const detailIons = $('periodicDetailIons');
  let ionRows = '';
  if (!el.ions.length) {
    ionRows = '<div class="detail-placeholder">برای این عنصر یون معمول ثبت‌نشده‌ای در این جدول وجود ندارد.</div>';
  } else {
    ionRows = el.ions.map((c) => {
      const electrons = el.z - c;
      const label = ionLabel(el.sym, c);
      const cfgList = c > 0 ? ionConfigList(el, c) : fillConfig(electrons);
      const core = nobleCoreInfo(electrons, cfgList).core;
      const cfg = nobleCoreText(electrons, cfgList);
      const kindFa = c > 0 ? 'کاتیون' : 'آنیون';
      const name = ionNameFa(el, c);
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;background:rgba(6,16,30,0.6);border:1px solid rgba(125,211,252,0.14);border-radius:8px;padding:0.2rem 0.5rem">
        <strong dir="ltr" style="color:#38e8ff">${label}</strong>
        <span style="flex:1;font-weight:700">${name} <span style="font-weight:500;color:#94a3b8;font-size:0.66rem">(${kindFa})</span></span>
        <span dir="ltr" style="color:#5eead4;font-size:0.68rem">${cfg}</span>
      </div>`;
    }).join('');
  }
  detailIons.innerHTML = `
    <div class="top-detail-header">
      <strong style="font-size:0.9rem;color:#38e8ff">${el.fa} — ${el.sym}</strong>
      <span class="badge">بار یون تک‌اتمی، عدد اکسایش و آرایش گاز نجیب</span>
    </div>
    <div style="font-size:0.66rem;color:#94a3b8;margin-bottom:0.2rem">فهرست زیر <strong>بار یون تک‌اتمی متداول</strong> (تعداد الکترون جابه‌جاشده در تشکیل یون) را نشان می‌دهد؛ با <strong>عدد اکسایش</strong> یکی نیست.</div>
    <div style="display:flex;flex-direction:column;gap:0.25rem;overflow-y:auto;max-height:150px;padding-left:0.1rem">${ionRows}</div>
    <div style="margin-top:0.3rem;font-size:0.68rem;color:#fde68a">عددهای اکسایش متداول (متفاوت از بار یون): <strong dir="ltr">${(OX_STATES[el.sym] || []).length ? OX_STATES[el.sym].map((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + v).join(', ') : '—'}</strong></div>`;
}

function selectPeriodicElement(z) {
  periodicState.selectedZ = z;
  for (const [, cells] of periodicCells) for (const cell of cells) cell.classList.remove('selected-cell');
  const cells = periodicCells.get(z);
  if (cells) for (const cell of cells) cell.classList.add('selected-cell');
  showPeriodicDetail(ELEMENT_BY_Z.get(z));
}

function applyPeriodicFilter() {
  const raw = periodicState.query.trim();
  const q = raw.toLowerCase();
  let visibleCount = 0;
  for (const el of ELEMENTS) {
    let ok = true;
    if (q) {
      ok = el.sym.toLowerCase().includes(q) || el.en.toLowerCase().includes(q) || el.fa.includes(raw) || String(el.z) === q || String(el.z).startsWith(q);
    }
    const cells = periodicCells.get(el.z) || [];
    for (const cell of cells) cell.style.visibility = ok ? '' : 'hidden';
    if (ok) visibleCount++;
  }
  if (raw && visibleCount === 0) {
    for (const id of ['periodicDetailElements', 'periodicDetailLewis', 'periodicDetailIons']) {
      $(id).innerHTML = `<div class="detail-placeholder">عنصری با «${escHtml(raw)}» پیدا نشد.</div>`;
    }
  } else if (periodicState.selectedZ && !q) {
    showPeriodicDetail(ELEMENT_BY_Z.get(periodicState.selectedZ));
  } else if (q && visibleCount > 0 && !periodicState.selectedZ) {
    // keep placeholder
  }
}

function initPeriodicModule() {
  if (initPeriodicModule.done) return;
  initPeriodicModule.done = true;
  buildPeriodicGrids();

  $$('.pmode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.pmode;
      $$('.pmode-btn').forEach((b) => b.classList.toggle('active', b === btn));
      $$('.pmode-panel').forEach((p) => p.classList.toggle('active', p.id === `pmode-${mode}`));
    });
  });
  $('periodicSearchInput').addEventListener('input', (e) => {
    periodicState.query = e.target.value;
    applyPeriodicFilter();
  });
  applyPeriodicFilter();
  // preselect a familiar element (Na) to make the table come alive
  selectPeriodicElement(11);
}

// =====================================================================
//  TAB ROUTING + BOOT
// =====================================================================
const moduleInits = {
  'atom-model': () => initAtomModule(),
  'ion-lattice': () => initIonLatticeModule(),
  'lewis-molecules': () => initLewisModule(),
  'organic-c20': () => initOrganicModule(),
  'reactions-balance': () => initReactionsModule(),
  'stoichiometry-lab': () => initStoichModule(),
  'periodic-tables': () => initPeriodicModule(),
};
const shownTabs = new Set();
function onTabShown(tab) {
  if (!moduleInits[tab]) return;
  if (!shownTabs.has(tab)) {
    shownTabs.add(tab);
    try {
      moduleInits[tab]();
    } catch (err) {
      console.error('Module init failed for', tab, err);
    }
  } else {
    // the scene of this tab was released when the tab was hidden; build it again
    if (tab === 'atom-model' && !(atomState.ctx && atomState.ctx.rig)) {
      try { buildAtomScene(); } catch (err) { console.error('Atom scene rebuild failed', err); }
    }
    if (tab === 'ion-lattice' && latticeState.stage === 'lattice' && !latticeState.rig && IONIC_COMPOUNDS[latticeState.compoundIdx]) {
      try { buildLatticeScene(); } catch (err) { console.error('Lattice scene rebuild failed', err); }
    }
  }
  setTimeout(resizeAllRigs, 80);
  setTimeout(resizeAllRigs, 350);
}

(function boot() {
  loadThree().then(() => {
    try {
      initShell();
    } catch (err) {
      console.error('Shell init error', err);
    }
    onTabShown(state.activeTab);
    requestAnimationFrame(masterLoop);
  });
})();

