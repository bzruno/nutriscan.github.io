/* ============================================================
   NUTRISCAN — app.js · modern rewrite
   ============================================================ */

// ════════════════════════════════════════════════════════════
//  CONSTANTS
// ════════════════════════════════════════════════════════════
const CATS = [
  { id:'fruits',     label:'Frutas',        tag:'fruits'     },
  { id:'vegetables', label:'Vegetais',       tag:'vegetables' },
  { id:'meats',      label:'Carnes',         tag:'meats'      },
  { id:'dairy',      label:'Laticínios',     tag:'dairies'    },
  { id:'cereals',    label:'Cereais',        tag:'cereals'    },
  { id:'legumes',    label:'Leguminosas',    tag:'legumes'    },
  { id:'seafood',    label:'Frutos do Mar',  tag:'seafood'    },
  { id:'eggs',       label:'Ovos',           tag:'eggs'       },
  { id:'nuts',       label:'Oleaginosas',    tag:'nuts'       },
  { id:'breads',     label:'Pães',           tag:'breads'     },
  { id:'pasta',      label:'Massas',         tag:'pastas'     },
  { id:'snacks',     label:'Snacks',         tag:'snacks'     },
  { id:'chocolates', label:'Chocolates',     tag:'chocolates' },
  { id:'beverages',  label:'Bebidas',        tag:'beverages'  },
];

const CAT_COLORS = {
  fruits:'#F59E0B', vegetables:'#10B981', meats:'#EF4444',
  dairy:'#60A5FA',  cereals:'#A78BFA',    legumes:'#84CC16',
  seafood:'#3B82F6',eggs:'#EAB308',       nuts:'#D97706',
  breads:'#CA8A04', pasta:'#C2410C',      snacks:'#7C3AED',
  chocolates:'#92400E', beverages:'#06B6D4',
};

const MAC_COLORS = {
  protein: '#2563EB',
  carbs:   '#F59E0B',
  fat:     '#E11D48',
  fiber:   '#10B981',
};

const ACTIVITY_LABELS = {
  1.2:   'Sedentário',
  1.375: 'Leve',
  1.55:  'Moderado',
  1.725: 'Intenso',
  1.9:   'Atleta',
};

// ════════════════════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════════════════════
var LOCAL_FOODS = [];
var cache = {};

var S = {
  table: [],       // [{ product, portion, meal: 'breakfast|lunch|snack|dinner|supper'|'', checked: bool }]
  tableDate: null, // 'YYYY-MM-DD' — which date this diet applies to (defaults to today)
  currentProduct: null,
  portion: 100,
  activeCategory: null,
  viewMode: 'list',
  sortAZ: false,
  currentProducts: [],
  currentTitle: '',
  profile: null,
  history: {},
  viewMonth: null,
  editingDay: null,
};

const MEAL_OPTIONS = [
  { v: '',          lbl: 'Sem refeição',     short: '—',       emoji: '' },
  { v: 'breakfast', lbl: 'Café da manhã',    short: 'Café',    emoji: '☕' },
  { v: 'lunch',     lbl: 'Almoço',           short: 'Almoço',  emoji: '🍽️' },
  { v: 'snack',     lbl: 'Lanche da tarde',  short: 'Lanche',  emoji: '🥨' },
  { v: 'dinner',    lbl: 'Jantar',           short: 'Jantar',  emoji: '🌙' },
  { v: 'supper',    lbl: 'Ceia',             short: 'Ceia',    emoji: '🍵' },
];

// ════════════════════════════════════════════════════════════
//  UTILITIES
// ════════════════════════════════════════════════════════════
function nut(product, key, fallback) {
  if (fallback === undefined) fallback = 0;
  if (!product) return fallback;
  var MAP = {
    'energy-kcal':'kcal', 'proteins':'prot', 'carbohydrates':'carb',
    'fat':'fat', 'fiber':'fiber', 'fiber-dietary':'fiber',
  };
  var f = MAP[key] !== undefined ? MAP[key] : key;
  var v = product[f];
  return (v !== null && v !== undefined && !isNaN(+v)) ? +v : fallback;
}
function catStr(p) { return Array.isArray(p.cat) ? p.cat.join(',') : (p.cat || ''); }
function fmt(v, dec) {
  if (dec === undefined) dec = 1;
  if (v === null || v === undefined || isNaN(+v)) return '—';
  return parseFloat(v).toFixed(dec);
}
function fmtInt(v) {
  if (v === null || v === undefined || isNaN(+v)) return '—';
  return Math.round(+v).toLocaleString('pt-BR');
}
function shortName(n) { if (!n) return 'Item'; return n.split(' ').slice(0, 3).join(' '); }

function unitLabel(p) {
  if (!p) return 'g';
  if (p.unit === 'un') return 'un';
  if (p.unit === 'ml') return 'ml';
  return 'g';
}
function defaultPortion(p) { return (p && p.unit === 'un') ? 1 : 100; }
function portionFactor(p, portion) {
  if (p && p.unit === 'un' && p.unitG) return (portion * p.unitG) / 100;
  return portion / 100;
}

// ── FOOD ICON / BG ─────────────────────────────────────────
function foodColor(p) {
  var c = catStr(p).toLowerCase();
  if (c.includes('fruit'))                                             return '#F59E0B';
  if (c.includes('vegetable'))                                         return '#10B981';
  if (c.includes('legume') || c.includes('bean'))                      return '#84CC16';
  if (c.includes('poultry') || c.includes('chicken'))                  return '#F97316';
  if (c.includes('meat') || c.includes('beef') || c.includes('pork'))  return '#EF4444';
  if (c.includes('fish') || c.includes('seafood'))                     return '#3B82F6';
  if (c.includes('egg'))                                               return '#EAB308';
  if (c.includes('cheese'))                                            return '#F59E0B';
  if (c.includes('dairy') || c.includes('milk'))                       return '#60A5FA';
  if (c.includes('nut') || c.includes('seed'))                         return '#D97706';
  if (c.includes('bread') || c.includes('bakery'))                     return '#CA8A04';
  if (c.includes('cereal') || c.includes('grain'))                     return '#A78BFA';
  if (c.includes('chocolate'))                                         return '#92400E';
  if (c.includes('sweet') || c.includes('candy'))                      return '#EC4899';
  if (c.includes('beverage') || c.includes('drink') || c.includes('juice')) return '#06B6D4';
  if (c.includes('snack'))                                             return '#7C3AED';
  if (c.includes('pasta') || c.includes('noodle'))                     return '#C2410C';
  if (c.includes('oil') || c.includes('sauce'))                        return '#65A30D';
  return '#6B7280';
}
function foodIcon(p, size) {
  var color = foodColor(p);
  var words = (p.name || '').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  var letters = words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : (words[0] || '?').slice(0, 2).toUpperCase();
  return '<span class="food-icon food-icon-' + (size || 'lg') + '" style="background:' + color + '">' + letters + '</span>';
}
function cardBg(p) {
  var c = catStr(p).toLowerCase();
  if (c.includes('fruit'))                                             return 'linear-gradient(145deg,#FFF7ED,#FFFBEB)';
  if (c.includes('vegetable') || c.includes('legume') || c.includes('bean')) return 'linear-gradient(145deg,#F0FDF4,#ECFDF5)';
  if (c.includes('poultry') || c.includes('chicken'))                  return 'linear-gradient(145deg,#FFF7ED,#FFEDD5)';
  if (c.includes('meat') || c.includes('beef') || c.includes('pork'))  return 'linear-gradient(145deg,#FFF1F2,#FEE2E2)';
  if (c.includes('fish') || c.includes('seafood'))                     return 'linear-gradient(145deg,#EFF6FF,#DBEAFE)';
  if (c.includes('egg'))                                               return 'linear-gradient(145deg,#FEFCE8,#FEF9C3)';
  if (c.includes('cheese'))                                            return 'linear-gradient(145deg,#FFFBEB,#FEF3C7)';
  if (c.includes('dairy') || c.includes('milk'))                       return 'linear-gradient(145deg,#F0F9FF,#E0F2FE)';
  if (c.includes('nut') || c.includes('seed'))                         return 'linear-gradient(145deg,#FFF7ED,#FEF3C7)';
  if (c.includes('bread') || c.includes('bakery'))                     return 'linear-gradient(145deg,#FFFBEB,#FEF9C3)';
  if (c.includes('cereal') || c.includes('grain') || c.includes('pasta')) return 'linear-gradient(145deg,#FFFBEB,#FEF3C7)';
  if (c.includes('beverage') || c.includes('drink') || c.includes('juice')) return 'linear-gradient(145deg,#ECFEFF,#CFFAFE)';
  return 'linear-gradient(145deg,#F9FAFB,#F3F4F6)';
}

// ════════════════════════════════════════════════════════════
//  SEARCH
// ════════════════════════════════════════════════════════════
function normalizeStr(s) {
  return (s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '');
}
function searchLocal(query) {
  var terms = normalizeStr(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return LOCAL_FOODS.filter(function(f) {
    var n = normalizeStr(f.name);
    return terms.every(function(t) { return n.includes(t); });
  });
}
var CAT_KEYS = {
  fruits:['fruit'], vegetables:['vegetable'], dairies:['dairy','milk','cheese'],
  meats:['meat','poultry','chicken','beef','pork'], cereals:['cereal','grain'],
  beverages:['beverage','drink','juice'], snacks:['snack'], seafood:['fish','seafood'],
  legumes:['legume','bean'], chocolates:['chocolate'], breads:['bread','bakery'],
  pastas:['pasta'], nuts:['nut','seed'], eggs:['egg'],
};
function catLocal(tag) {
  var keys = CAT_KEYS[tag] || [tag];
  return LOCAL_FOODS.filter(function(f) {
    var cats = Array.isArray(f.cat) ? f.cat : (f.cat || '').split(',');
    return keys.some(function(k) { return cats.some(function(c) { return c.trim().toLowerCase().includes(k); }); });
  });
}

// ════════════════════════════════════════════════════════════
//  LOCALSTORAGE
// ════════════════════════════════════════════════════════════
function storeTable() {
  try {
    var data = {
      date: S.tableDate || todayKey(),
      items: S.table.map(function(i) { return {
        code: i.product.code,
        portion: i.portion,
        meal: i.meal || '',
        checked: i.checked !== false,
      }; }),
    };
    localStorage.setItem('ns_table', JSON.stringify(data));
  } catch(e) {}
}
function loadTable() {
  try {
    var raw = JSON.parse(localStorage.getItem('ns_table') || 'null');
    var items = [], date = todayKey();
    if (Array.isArray(raw)) { items = raw; }                    // legacy format
    else if (raw && typeof raw === 'object') {
      items = raw.items || [];
      if (raw.date) date = raw.date;
    }
    S.tableDate = date;
    items.forEach(function(it) {
      var p = LOCAL_FOODS.find(function(f) { return f.code === it.code; });
      if (p) {
        cache[p.code] = p;
        S.table.push({
          product: p,
          portion: it.portion || defaultPortion(p),
          meal:    it.meal || '',
          checked: it.checked !== false,
        });
      }
    });
  } catch(e) {}
  if (!S.tableDate) S.tableDate = todayKey();
}
function storeProfile() {
  try { localStorage.setItem('ns_profile', JSON.stringify(S.profile || null)); } catch(e) {}
}
function loadProfile() {
  try {
    var p = JSON.parse(localStorage.getItem('ns_profile') || 'null');
    if (p && typeof p === 'object') S.profile = p;
  } catch(e) {}
}
function storeHistory() {
  try { localStorage.setItem('ns_history', JSON.stringify(S.history || {})); } catch(e) {}
}
function loadHistory() {
  try {
    var h = JSON.parse(localStorage.getItem('ns_history') || '{}');
    if (h && typeof h === 'object') S.history = h;
  } catch(e) {}
}

// ════════════════════════════════════════════════════════════
//  METRICS — BMR / TDEE / IMC / BF / GOAL
// ════════════════════════════════════════════════════════════
function computeBMR(p) {
  // Mifflin-St Jeor
  if (!p) return 0;
  var w = +p.weight, h = +p.height, a = +p.age;
  if (p.sex === 'F') return 10*w + 6.25*h - 5*a - 161;
  return 10*w + 6.25*h - 5*a + 5;
}
function computeTDEE(p) { return computeBMR(p) * (+(p && p.activity) || 1.2); }
function computeIMC(p) {
  if (!p || !p.weight || !p.height) return 0;
  var m = p.height / 100;
  return p.weight / (m*m);
}
function imcZone(imc) {
  if (!imc) return { label:'—', cls:'' };
  if (imc < 18.5) return { label:'Abaixo do peso', cls:'low' };
  if (imc < 25)   return { label:'Peso normal',   cls:'ok' };
  if (imc < 30)   return { label:'Sobrepeso',     cls:'over' };
  return              { label:'Obesidade',       cls:'obese' };
}
function computeBF(p) {
  // US Navy body-fat formula — metric version (waist/neck/hip/height in cm)
  if (!p || !p.waist || !p.neck || !p.height) return null;
  var h = +p.height, w = +p.waist, n = +p.neck;
  var bf;
  if (p.sex === 'F') {
    if (!p.hip) return null;
    var hip = +p.hip;
    if (w + hip - n <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.22100 * Math.log10(h)) - 450;
  } else {
    if (w - n <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
  }
  return (isFinite(bf) && bf > 0 && bf < 75) ? bf : null;
}
function bfZone(sex, bf) {
  if (bf == null) return { label:'—', cls:'' };
  if (sex === 'F') {
    if (bf < 14) return { label:'Essencial', cls:'low' };
    if (bf < 21) return { label:'Atlética',  cls:'ok' };
    if (bf < 25) return { label:'Fitness',   cls:'ok' };
    if (bf < 32) return { label:'Aceitável', cls:'over' };
    return            { label:'Alta',       cls:'obese' };
  }
  if (bf < 6)  return { label:'Essencial',  cls:'low' };
  if (bf < 14) return { label:'Atlética',   cls:'ok' };
  if (bf < 18) return { label:'Fitness',    cls:'ok' };
  if (bf < 25) return { label:'Aceitável',  cls:'over' };
  return            { label:'Alta',         cls:'obese' };
}
// Fat-Free Mass Index (Kouri, 1995). Adjusted FFMI normalizes to 1.8m reference.
function computeFFMI(p) {
  if (!p || !p.weight || !p.height) return null;
  var bf = computeBF(p);
  if (bf == null) return null;
  var hM = p.height / 100;
  var ffm = p.weight * (1 - bf/100);
  var ffmi = ffm / (hM * hM);
  var adjusted = ffmi + 6.1 * (1.8 - hM);
  return { ffmi: ffmi, adjusted: adjusted, ffm: ffm, fatMass: p.weight - ffm };
}
function ffmiZone(sex, ffmi) {
  if (ffmi == null) return { label:'—', cls:'' };
  if (sex === 'F') {
    if (ffmi < 15)   return { label:'Abaixo da média', cls:'low' };
    if (ffmi < 17)   return { label:'Média',           cls:'ok' };
    if (ffmi < 19)   return { label:'Acima da média',  cls:'ok' };
    if (ffmi < 21.5) return { label:'Atlética',        cls:'over' };
    return                { label:'Excepcional',     cls:'obese' };
  }
  if (ffmi < 18) return { label:'Abaixo da média',    cls:'low' };
  if (ffmi < 20) return { label:'Média',              cls:'ok' };
  if (ffmi < 22) return { label:'Acima da média',     cls:'ok' };
  if (ffmi < 23) return { label:'Musculoso',          cls:'over' };
  if (ffmi < 25) return { label:'Muito musculoso',    cls:'over' };
  return            { label:'Acima do limite natural', cls:'obese' };
}

// Daily target kcal based on goal
function computeTargetKcal(p) {
  var tdee = computeTDEE(p);
  if (!tdee || !p.goal || p.goal === 'maintain') return { kcal: tdee, delta: 0, signal: 'maintain' };
  var pace = +p.pace || 0.5; // kg/week
  var kcalDelta = Math.round((pace * 7700) / 7); // 7700 kcal ≈ 1 kg
  if (p.goal === 'lose') return { kcal: Math.max(1200, tdee - kcalDelta), delta: -kcalDelta, signal: 'lose' };
  return { kcal: tdee + kcalDelta, delta: +kcalDelta, signal: 'gain' };
}
function macroTargets(p) {
  if (p && p.customMacros && p.customMacros.enabled) {
    var cm = p.customMacros;
    var fixedK = +cm.kcal || 0;
    var autoK  = computeTargetKcal(p).kcal || 0;
    // New percentage-based format
    if (cm.pctP != null || cm.pctC != null || cm.pctF != null) {
      var kcal = fixedK > 0 ? fixedK : autoK;
      var pP = +cm.pctP || 0, pC = +cm.pctC || 0, pF = +cm.pctF || 0;
      return {
        kcal: Math.round(kcal),
        prot: Math.round(kcal * pP / 100 / 4),
        carb: Math.round(kcal * pC / 100 / 4),
        fat:  Math.round(kcal * pF / 100 / 9),
      };
    }
    // Legacy grams-based format
    var pr = +cm.prot || 0, cb = +cm.carb || 0, ft = +cm.fat || 0;
    var kcalL = fixedK > 0 ? fixedK : Math.round(pr*4 + cb*4 + ft*9);
    return { kcal: Math.round(kcalL), prot: pr, carb: cb, fat: ft };
  }
  // Protein: 1.8 g/kg (cut → 2.0 g/kg), Fat: 25%, Carbs: rest
  var t = computeTargetKcal(p);
  if (!t.kcal) return null;
  var w = +p.weight || 0;
  var proteinGperKg = p.goal === 'lose' ? 2.0 : (p.goal === 'gain' ? 1.8 : 1.6);
  var proteinG = Math.round(w * proteinGperKg);
  var fatKcal = t.kcal * 0.25;
  var fatG = Math.round(fatKcal / 9);
  var remKcal = Math.max(0, t.kcal - (proteinG * 4) - fatKcal);
  var carbG = Math.round(remKcal / 4);
  return { kcal: Math.round(t.kcal), prot: proteinG, carb: carbG, fat: fatG };
}

function goalTimelineWeeks(p) {
  if (!p || !p.goal || p.goal === 'maintain' || !p.goalKg || !p.pace) return 0;
  return Math.ceil((+p.goalKg) / (+p.pace));
}
function healthyWeightRange(p) {
  if (!p || !p.height) return null;
  var hM = p.height / 100;
  return {
    min:   18.5 * hM * hM,
    max:   24.9 * hM * hM,
    lowIMC: 15 * hM * hM,
    topIMC: 40 * hM * hM,
    overweight: 30 * hM * hM,
  };
}
function targetWeight(p) {
  if (!p || !p.weight) return 0;
  if (p.targetWeight != null && +p.targetWeight > 0) return +p.targetWeight;
  // Legacy fallback (pre-targetWeight profiles stored goalKg only)
  var kg = +p.goalKg || 0;
  if (p.goal === 'lose') return Math.max(30, p.weight - kg);
  if (p.goal === 'gain') return p.weight + kg;
  return p.weight;
}
function targetDate(p) {
  var w = goalTimelineWeeks(p);
  if (!w) return null;
  var d = new Date();
  d.setDate(d.getDate() + w * 7);
  return d;
}

// ════════════════════════════════════════════════════════════
//  TICKER — top status bar
// ════════════════════════════════════════════════════════════
function renderTicker() {
  var el = document.getElementById('ticker');
  if (!el) return;

  var p = S.profile;
  if (!p) {
    el.innerHTML = '<div class="ticker-empty">'
      + '<span>Configure seu perfil para ver sua meta diária de calorias e macros — <strong>leva 30 segundos</strong>.</span>'
      + '<button class="te-btn" onclick="openProfile()">Configurar meta</button>'
      + '</div>';
    return;
  }

  var tot = tableTotal();
  var m   = macroTargets(p);
  if (!m) { el.innerHTML = ''; return; }
  var pct = Math.min(140, Math.round((tot.kcal / m.kcal) * 100));
  var over = tot.kcal > m.kcal;
  var remaining = Math.round(m.kcal - tot.kcal);
  var phrase;
  if (remaining > 0)       phrase = 'Faltam <strong>' + fmtInt(remaining) + ' kcal</strong> para atingir sua meta diária';
  else if (remaining >= -50) phrase = '<strong>Meta atingida!</strong> Você está no alvo de calorias do dia';
  else                       phrase = 'Você ultrapassou a meta em <strong>' + fmtInt(-remaining) + ' kcal</strong>';

  el.innerHTML = '<div class="ticker-card">'
    + '<div class="ticker-icon">'
    +   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2"><path d="M12 2v4"/><path d="m16.2 7.8 2.8-2.8"/><path d="M22 12h-4"/><path d="m16.2 16.2 2.8 2.8"/><path d="M12 18v4"/><path d="m4.9 19.1 2.8-2.8"/><path d="M2 12h4"/><path d="m4.9 4.9 2.8 2.8"/></svg>'
    + '</div>'
    + '<div class="ticker-main">'
    +   '<div class="ticker-title">Meta diária</div>'
    +   '<div class="ticker-phrase">' + phrase + '</div>'
    +   '<div class="ticker-bar"><div class="ticker-bar-fill' + (over ? ' over' : '') + '" style="width:' + Math.min(100,pct) + '%"></div></div>'
    + '</div>'
    + '<div class="ticker-metrics">'
    +   '<div class="ticker-metric"><div class="tm-val">' + fmtInt(tot.kcal) + ' / ' + fmtInt(m.kcal) + '</div><div class="tm-lbl">Kcal</div></div>'
    +   '<div class="ticker-metric tm-p"><div class="tm-val">' + fmt(tot.prot,0) + '/' + m.prot + 'g</div><div class="tm-lbl">Proteína</div></div>'
    +   '<div class="ticker-metric tm-c"><div class="tm-val">' + fmt(tot.carb,0) + '/' + m.carb + 'g</div><div class="tm-lbl">Carboidratos</div></div>'
    +   '<div class="ticker-metric tm-f"><div class="tm-val">' + fmt(tot.fat,0)  + '/' + m.fat  + 'g</div><div class="tm-lbl">Gordura</div></div>'
    + '</div>'
    + '</div>';
}

// ════════════════════════════════════════════════════════════
//  INSIGHTS — ready-made phrases
// ════════════════════════════════════════════════════════════
function renderInsights() {
  var el = document.getElementById('insights');
  if (!el) return;
  var p = S.profile;
  if (!p) {
    el.innerHTML = '<div class="insight-card c-info">'
      + '<div class="ic-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg></div>'
      + '<div class="ic-label">Comece por aqui</div>'
      + '<div class="ic-phrase">Configure seu <strong>peso, altura e meta</strong> para desbloquear frases e cálculos personalizados.</div>'
      + '</div>';
    return;
  }

  var cards = [];
  var bmr   = Math.round(computeBMR(p));
  var tdee  = Math.round(computeTDEE(p));
  var tgt   = computeTargetKcal(p);
  var m     = macroTargets(p);
  var tot   = tableTotal();
  var weeks = goalTimelineWeeks(p);
  var dKcal = Math.abs(tgt.delta);

  // 1) Goal timeline
  if (p.goal === 'lose' && weeks > 0) {
    cards.push({
      cls: 'c-accent',
      ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>',
      label: 'Meta de perda',
      phrase: 'Com um déficit de <strong>' + dKcal + ' kcal/dia</strong>, você perderia <strong>' + p.goalKg + ' kg em ' + weeks + ' semanas</strong> (≈ ' + Math.round(weeks/4.3) + ' meses).'
    });
  } else if (p.goal === 'gain' && weeks > 0) {
    cards.push({
      cls: 'c-accent',
      ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
      label: 'Meta de ganho',
      phrase: 'Com superávit de <strong>+' + dKcal + ' kcal/dia</strong>, você ganharia <strong>' + p.goalKg + ' kg em ' + weeks + ' semanas</strong>.'
    });
  } else {
    cards.push({
      cls: '',
      ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>',
      label: 'Manutenção',
      phrase: 'Para manter seu peso atual, consuma <strong>' + fmtInt(tdee) + ' kcal por dia</strong>.'
    });
  }

  // 2) Remaining kcal today
  if (m) {
    var remaining = m.kcal - tot.kcal;
    if (remaining > 0) {
      cards.push({
        cls: '',
        ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 6v6l4 2"/><circle cx="12" cy="12" r="10"/></svg>',
        label: 'Hoje',
        phrase: 'Você pode consumir mais <strong>' + fmtInt(remaining) + ' kcal</strong> hoje para chegar na sua meta.'
      });
    } else if (remaining >= -50) {
      cards.push({
        cls: '',
        ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="20 6 9 17 4 12"/></svg>',
        label: 'Hoje',
        phrase: '<strong>Parabéns!</strong> Você está no alvo de calorias do dia. Mantenha assim.'
      });
    } else {
      cards.push({
        cls: 'c-accent',
        ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        label: 'Atenção',
        phrase: 'Você ultrapassou sua meta em <strong>' + fmtInt(-remaining) + ' kcal</strong> hoje.'
      });
    }

    // 3) Protein status
    var protDiff = m.prot - tot.prot;
    if (protDiff > 5) {
      cards.push({
        cls: 'c-prot',
        ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 3h12l-2 4h-8z"/><path d="M8 7v14h8V7"/></svg>',
        label: 'Proteína',
        phrase: 'Você precisa de <strong>+' + Math.round(protDiff) + 'g de proteína</strong> para bater a meta (' + m.prot + 'g).'
      });
    } else {
      cards.push({
        cls: 'c-prot',
        ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="20 6 9 17 4 12"/></svg>',
        label: 'Proteína',
        phrase: 'Meta de proteína <strong>atingida</strong> (' + fmt(tot.prot,0) + 'g / ' + m.prot + 'g). Ótimo para preservar músculo.'
      });
    }
  }

  // 4) BMR info
  cards.push({
    cls: 'c-info',
    ico: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 2a7 7 0 017 7c0 2.9-1.7 5.4-4.2 6.5L14 22h-4l-.8-6.5A7 7 0 0112 2z"/></svg>',
    label: 'Metabolismo basal',
    phrase: 'Seu corpo queima <strong>' + fmtInt(bmr) + ' kcal em repouso</strong>, e <strong>' + fmtInt(tdee) + ' kcal/dia</strong> considerando sua atividade (' + ACTIVITY_LABELS[p.activity] + ').'
  });

  el.innerHTML = cards.map(function(c) {
    return '<div class="insight-card ' + c.cls + '">'
      + '<div class="ic-ico">' + c.ico + '</div>'
      + '<div class="ic-label">' + c.label + '</div>'
      + '<div class="ic-phrase">' + c.phrase + '</div>'
      + '</div>';
  }).join('');
}

// ════════════════════════════════════════════════════════════
//  CALCULATOR CARDS
// ════════════════════════════════════════════════════════════
function renderCalcCards() {
  var el = document.getElementById('calcGrid');
  if (!el) return;
  var p = S.profile;

  if (!p) {
    el.innerHTML = emptyHeroCard()
      + emptyCalcCard('IMC',    'Peso + altura',       'M3 9h18M3 15h18M9 3v18M15 3v18')
      + emptyCalcCard('TDEE',   'Perfil completo',     'M13 2L3 14h9l-1 8 10-12h-9z')
      + emptyCalcCard('BF %',   'Cintura + pescoço',   'M12 2a5 5 0 0 0-5 5v12a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z')
      + emptyCalcCard('FFMI',   'Requer BF %',         'M6.5 6.5L17.5 17.5 M17.5 6.5 L6.5 17.5');
    return;
  }

  var imc   = computeIMC(p);
  var imcZ  = imcZone(imc);
  var bmr   = computeBMR(p);
  var tdee  = computeTDEE(p);
  var bf    = computeBF(p);
  var bfZ   = bf != null ? bfZone(p.sex, bf) : { label:'—', cls:'' };
  var ffmiObj = computeFFMI(p);
  var ffmiZ = ffmiObj ? ffmiZone(p.sex, ffmiObj.ffmi) : { label:'—', cls:'' };
  var tgt   = computeTargetKcal(p);
  var m     = macroTargets(p);
  var weeks = goalTimelineWeeks(p);

  // ─────────────────────── HERO GOAL CARD ───────────────────────
  var goalEyebrow, goalHeadline, goalSub, deltaTag;
  if (p.goal === 'lose') {
    goalEyebrow = 'Plano de emagrecimento';
    goalHeadline = 'Perder <strong>' + p.goalKg + ' kg</strong> em <strong>' + weeks + ' semanas</strong>';
    goalSub = 'Déficit de ' + Math.abs(tgt.delta) + ' kcal/dia · chega em ≈ ' + Math.max(1, Math.round(weeks/4.3)) + ' meses';
    deltaTag = '−' + Math.abs(tgt.delta) + ' kcal';
  } else if (p.goal === 'gain') {
    goalEyebrow = 'Plano de ganho de massa';
    goalHeadline = 'Ganhar <strong>' + p.goalKg + ' kg</strong> em <strong>' + weeks + ' semanas</strong>';
    goalSub = 'Superávit de ' + tgt.delta + ' kcal/dia · chega em ≈ ' + Math.max(1, Math.round(weeks/4.3)) + ' meses';
    deltaTag = '+' + tgt.delta + ' kcal';
  } else {
    goalEyebrow = 'Plano de manutenção';
    goalHeadline = 'Manter <strong>' + p.weight + ' kg</strong> com energia constante';
    goalSub = 'Gasto calórico estimado baseado no seu perfil';
    deltaTag = '± 0 kcal';
  }

  var macrosBlock = '';
  if (m) {
    var totalMacroKcal = (m.prot*4) + (m.carb*4) + (m.fat*9) || 1;
    var pPct = Math.round((m.prot*4) / totalMacroKcal * 100);
    var cPct = Math.round((m.carb*4) / totalMacroKcal * 100);
    var fPct = Math.max(0, 100 - pPct - cPct);
    macrosBlock =
        '<div class="hero-macro-title">Distribuição de macros</div>'
      + '<div class="hero-macro-bar">'
      +   '<div class="hmb-seg hmb-p" style="width:' + pPct + '%"></div>'
      +   '<div class="hmb-seg hmb-c" style="width:' + cPct + '%"></div>'
      +   '<div class="hmb-seg hmb-f" style="width:' + fPct + '%"></div>'
      + '</div>'
      + '<div class="hero-macro-legend">'
      +   '<div class="hml hml-p"><div class="hml-dot"></div><div><div class="hml-val">' + m.prot + '<span>g</span></div><div class="hml-lbl">Proteína · ' + pPct + '%</div></div></div>'
      +   '<div class="hml hml-c"><div class="hml-dot"></div><div><div class="hml-val">' + m.carb + '<span>g</span></div><div class="hml-lbl">Carbs · ' + cPct + '%</div></div></div>'
      +   '<div class="hml hml-f"><div class="hml-dot"></div><div><div class="hml-val">' + m.fat  + '<span>g</span></div><div class="hml-lbl">Gordura · ' + fPct + '%</div></div></div>'
      + '</div>';
  }

  var heroDate = targetDate(p);
  var heroFoot = (heroDate && p.goal !== 'maintain')
    ? '<div class="wm-foot-line wm-foot-date">Previsão: <strong>' + fmtDate(heroDate) + '</strong></div>'
    : '';

  var heroCard = '<div class="calc-card cc-hero" onclick="openProfile()">'
    + '<div class="hero-bg"></div>'
    + '<div class="hero-grid">'
    +   '<div class="hero-left">'
    +     '<div class="hero-eyebrow">'
    +       '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
    +       goalEyebrow
    +     '</div>'
    +     '<div class="hero-big">' + (m ? fmtInt(m.kcal) : '—') + '<span class="hero-unit">kcal/dia</span></div>'
    +     '<div class="hero-tagrow">'
    +       '<span class="hero-tag hero-tag-tdee">TDEE ' + fmtInt(tdee) + '</span>'
    +       '<span class="hero-tag hero-tag-delta">' + deltaTag + '</span>'
    +     '</div>'
    +     '<div class="hero-headline">' + goalHeadline + '</div>'
    +     '<div class="hero-sub">' + goalSub + '</div>'
    +     heroFoot
    +   '</div>'
    +   '<div class="hero-right">' + macrosBlock + '</div>'
    + '</div>'
    + '</div>';

  // ─────────────────────── IMC CARD ───────────────────────
  var imcPct = Math.max(0, Math.min(100, ((imc - 15) / 25) * 100));
  var imcCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
    + ccHead('IMC', 'índice de massa',
        '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>')
    + '<div class="cc-big">' + fmt(imc,1) + '<span class="cc-unit">kg/m²</span></div>'
    + '<span class="cc-tag ' + imcZ.cls + '">' + imcZ.label + '</span>'
    + '<div class="cc-gauge cc-gauge-imc">'
    +   '<div class="cc-gauge-marker" style="left:' + imcPct + '%"></div>'
    + '</div>'
    + '<div class="cc-gauge-scale"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>40</span></div>'
    + '<div class="cc-foot">' + p.weight + ' kg · ' + p.height + ' cm</div>'
    + '</div>';

  // ─────────────────────── TDEE CARD ───────────────────────
  var activityKcal = tdee - bmr;
  var bmrPct = Math.round((bmr / tdee) * 100);
  var tdeeCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
    + ccHead('Calorias diárias', 'gasto energético total',
        '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>')
    + '<div class="cc-big">' + fmtInt(tdee) + '<span class="cc-unit">kcal</span></div>'
    + '<span class="cc-tag ok">' + ACTIVITY_LABELS[p.activity] + '</span>'
    + '<div class="cc-stack">'
    +   '<div class="cc-stack-bar">'
    +     '<div class="css-bmr" style="width:' + bmrPct + '%"></div>'
    +     '<div class="css-act" style="width:' + (100-bmrPct) + '%"></div>'
    +   '</div>'
    +   '<div class="cc-stack-legend">'
    +     '<span><i class="d-bmr"></i>TMB ' + fmtInt(bmr) + '</span>'
    +     '<span><i class="d-act"></i>Atividade +' + fmtInt(activityKcal) + '</span>'
    +   '</div>'
    + '</div>'
    + '<div class="cc-foot">Mifflin-St Jeor × fator de atividade</div>'
    + '</div>';

  // ─────────────────────── BF CARD ───────────────────────
  var bfCard;
  if (bf != null) {
    var bfMaxScale = p.sex === 'F' ? 40 : 35;
    var bfPct = Math.max(0, Math.min(100, (bf / bfMaxScale) * 100));
    var fatMass = p.weight * (bf / 100);
    bfCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
      + ccHead('Gordura corporal', 'US Navy · método métrico',
          '<path d="M12 2a5 5 0 0 0-5 5v12a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z"/><path d="M12 8v4"/>')
      + '<div class="cc-big">' + fmt(bf,1) + '<span class="cc-unit">%</span></div>'
      + '<span class="cc-tag ' + bfZ.cls + '">' + bfZ.label + '</span>'
      + '<div class="cc-gauge cc-gauge-bf' + (p.sex === 'F' ? ' cc-gauge-bf-f' : '') + '">'
      +   '<div class="cc-gauge-marker" style="left:' + bfPct + '%"></div>'
      + '</div>'
      + '<div class="cc-gauge-scale">'
      +   (p.sex === 'F'
            ? '<span>0</span><span>14</span><span>21</span><span>25</span><span>32</span><span>40</span>'
            : '<span>0</span><span>6</span><span>14</span><span>18</span><span>25</span><span>35</span>')
      + '</div>'
      + '<div class="cc-foot">Massa gorda ≈ ' + fmt(fatMass,1) + ' kg</div>'
      + '</div>';
  } else {
    bfCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
      + ccHead('Gordura corporal', 'US Navy · método métrico',
          '<path d="M12 2a5 5 0 0 0-5 5v12a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z"/>')
      + '<div class="cc-empty">'
      +   '<div><strong>Precisa de mais dados</strong><br><span class="cc-empty-sub">cintura, pescoço' + (p.sex === 'F' ? ' e quadril' : '') + '</span></div>'
      +   '<button class="cc-empty-btn" onclick="event.stopPropagation();openProfile()">Adicionar medidas</button>'
      + '</div>'
      + '</div>';
  }

  // ─────────────────────── FFMI CARD ───────────────────────
  var ffmiCard;
  if (ffmiObj) {
    var ffmiVal = ffmiObj.ffmi;
    var ffmiMax = p.sex === 'F' ? 24 : 28;
    var ffmiPct = Math.max(0, Math.min(100, (ffmiVal / ffmiMax) * 100));
    var natPct  = Math.max(0, Math.min(100, (25 / ffmiMax) * 100));
    ffmiCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
      + ccHead('FFMI', 'índice de massa magra',
          '<path d="M6.5 6.5h3v11h-3z"/><path d="M14.5 6.5h3v11h-3z"/><path d="M9.5 12h5"/><path d="M3 10h3.5"/><path d="M17.5 10H21"/><path d="M3 14h3.5"/><path d="M17.5 14H21"/>')
      + '<div class="cc-big">' + fmt(ffmiVal,1) + '<span class="cc-unit">kg/m²</span></div>'
      + '<span class="cc-tag ' + ffmiZ.cls + '">' + ffmiZ.label + '</span>'
      + '<div class="cc-gauge cc-gauge-ffmi' + (p.sex === 'F' ? ' cc-gauge-ffmi-f' : '') + '">'
      +   '<div class="cc-gauge-marker" style="left:' + ffmiPct + '%"></div>'
      +   (p.sex === 'M' ? '<div class="cc-gauge-limit" style="left:' + natPct + '%" title="Limite natural ~25"></div>' : '')
      + '</div>'
      + '<div class="cc-gauge-scale">'
      +   (p.sex === 'F'
            ? '<span>13</span><span>15</span><span>17</span><span>19</span><span>21,5</span>'
            : '<span>16</span><span>18</span><span>20</span><span>22</span><span>25</span>')
      + '</div>'
      + '<div class="cc-foot">Massa magra ≈ ' + fmt(ffmiObj.ffm,1) + ' kg · altura ' + fmt(p.height/100,2) + ' m</div>'
      + '</div>';
  } else {
    ffmiCard = '<div class="calc-card cc-v2" onclick="openProfile()">'
      + ccHead('FFMI', 'índice de massa magra',
          '<path d="M6.5 6.5h3v11h-3z"/><path d="M14.5 6.5h3v11h-3z"/><path d="M9.5 12h5"/>')
      + '<div class="cc-empty">'
      +   '<div><strong>Calcule o BF primeiro</strong><br><span class="cc-empty-sub">FFMI usa massa magra</span></div>'
      +   '<button class="cc-empty-btn" onclick="event.stopPropagation();openProfile()">Adicionar medidas</button>'
      + '</div>'
      + '</div>';
  }

  el.innerHTML = heroCard + imcCard + tdeeCard + bfCard + ffmiCard;
}

// Weight meta card — used by the journey section.
function buildWeightCard(p) {
  if (!p) return '';
  var hr = healthyWeightRange(p);
  if (!hr) return '';
  var tw    = targetWeight(p);
  var td    = targetDate(p);
  var tgt   = computeTargetKcal(p);
  var weeks = goalTimelineWeeks(p);

  var scaleMin = hr.lowIMC, scaleMax = hr.topIMC;
  var scaleRange = scaleMax - scaleMin;
  function wPct(kg) { return Math.max(0, Math.min(100, ((kg - scaleMin) / scaleRange) * 100)); }
  var healthyMinPct    = wPct(hr.min);
  var healthyMaxPct    = wPct(hr.max);
  var overweightMaxPct = wPct(hr.overweight);
  var curPct = wPct(p.weight);
  var tgtPct = wPct(tw);

  var wmTitle, wmDelta, wmTimeline, wmDateLine, wmTagCls;
  var deltaKg = tw - p.weight;
  if (p.goal === 'lose') {
    wmTitle    = 'Perder peso até atingir a meta';
    wmDelta    = '−' + Math.abs(deltaKg).toFixed(1) + ' kg';
    wmTimeline = weeks + ' semanas · ' + p.pace + ' kg/semana · déficit ' + Math.abs(tgt.delta) + ' kcal/dia';
    wmDateLine = td ? 'Previsão: <strong>' + fmtDate(td) + '</strong>' : '';
    wmTagCls   = 'wm-tag-lose';
  } else if (p.goal === 'gain') {
    wmTitle    = 'Ganhar peso até atingir a meta';
    wmDelta    = '+' + Math.abs(deltaKg).toFixed(1) + ' kg';
    wmTimeline = weeks + ' semanas · ' + p.pace + ' kg/semana · superávit +' + tgt.delta + ' kcal/dia';
    wmDateLine = td ? 'Previsão: <strong>' + fmtDate(td) + '</strong>' : '';
    wmTagCls   = 'wm-tag-gain';
  } else {
    wmTitle    = 'Manter o peso atual';
    wmDelta    = '± 0 kg';
    wmTimeline = 'Sua faixa saudável (IMC 18,5–24,9): <strong>' + fmt(hr.min,1) + '–' + fmt(hr.max,1) + ' kg</strong>';
    wmDateLine = '';
    wmTagCls   = 'wm-tag-keep';
  }

  var tgtMarker = (p.goal !== 'maintain')
    ? '<div class="wm-marker wm-marker-tgt" style="left:' + tgtPct + '%"><div class="wmm-dot"></div><div class="wmm-lbl">Alvo<br><b>' + fmt(tw,1) + ' kg</b></div></div>'
    : '';
  var dateLineHtml = wmDateLine ? '<div class="wm-foot-line wm-foot-date">' + wmDateLine + '</div>' : '';

  return '<div class="calc-card cc-weight" onclick="openProfile()">'
    + '<div class="wm-head">'
    +   '<div class="wm-head-text">'
    +     '<span class="cc-title">Peso meta</span>'
    +     '<span class="cc-subtitle">' + wmTitle + '</span>'
    +   '</div>'
    +   '<div class="cc-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></div>'
    + '</div>'
    + '<div class="wm-stats">'
    +   '<div class="wm-stat"><div class="wm-stat-lbl">Peso atual</div><div class="wm-stat-val">' + fmt(p.weight,1) + '<span>kg</span></div></div>'
    +   '<div class="wm-arrow"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></div>'
    +   '<div class="wm-stat wm-stat-target"><div class="wm-stat-lbl">Peso alvo</div><div class="wm-stat-val">' + fmt(tw,1) + '<span>kg</span></div></div>'
    +   '<div class="wm-delta-wrap"><span class="wm-delta ' + wmTagCls + '">' + wmDelta + '</span></div>'
    + '</div>'
    + '<div class="wm-scale">'
    +   '<div class="wm-scale-bar" style="--low:' + healthyMinPct + '%;--healthy:' + healthyMaxPct + '%;--over:' + overweightMaxPct + '%;"></div>'
    +   '<div class="wm-zone-labels">'
    +     '<span class="wmz wmz-low"  style="left:0%;width:' + healthyMinPct + '%">Baixo peso</span>'
    +     '<span class="wmz wmz-ok"   style="left:' + healthyMinPct + '%;width:' + (healthyMaxPct - healthyMinPct) + '%">Saudável · ' + fmt(hr.min,1) + '–' + fmt(hr.max,1) + ' kg</span>'
    +     '<span class="wmz wmz-over" style="left:' + healthyMaxPct + '%;width:' + (overweightMaxPct - healthyMaxPct) + '%">Sobrepeso</span>'
    +     '<span class="wmz wmz-obese" style="left:' + overweightMaxPct + '%;width:' + (100 - overweightMaxPct) + '%">Obesidade</span>'
    +   '</div>'
    +   '<div class="wm-marker wm-marker-cur" style="left:' + curPct + '%"><div class="wmm-dot"></div><div class="wmm-lbl">Agora<br><b>' + fmt(p.weight,1) + ' kg</b></div></div>'
    +   tgtMarker
    +   '<div class="wm-scale-ticks">'
    +     '<span>15</span><span>18,5</span><span>25</span><span>30</span><span>40</span>'
    +     '<span class="wm-ticks-label">IMC</span>'
    +   '</div>'
    + '</div>'
    + '<div class="wm-foot">'
    +   '<div class="wm-foot-line">' + wmTimeline + '</div>'
    +   dateLineHtml
    + '</div>'
    + '</div>';
}
function fmtDate(d) {
  if (!d) return '';
  var months = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
}
function ccHead(title, subtitle, svgPath) {
  return '<div class="calc-card-head">'
    + '<div class="cc-head-text">'
    +   '<span class="cc-title">' + title + '</span>'
    +   '<span class="cc-subtitle">' + subtitle + '</span>'
    + '</div>'
    + '<div class="cc-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + svgPath + '</svg></div>'
    + '</div>';
}
function emptyHeroCard() {
  return '<div class="calc-card cc-hero cc-hero-empty" onclick="openProfile()">'
    + '<div class="hero-bg"></div>'
    + '<div class="hero-grid">'
    +   '<div class="hero-left">'
    +     '<div class="hero-eyebrow">Comece por aqui</div>'
    +     '<div class="hero-big">—<span class="hero-unit">kcal/dia</span></div>'
    +     '<div class="hero-sub">Configure peso, altura e meta para desbloquear suas calculadoras personalizadas.</div>'
    +     '<button class="hero-cta" onclick="event.stopPropagation();openProfile()">Configurar perfil</button>'
    +   '</div>'
    + '</div>'
    + '</div>';
}
function emptyCalcCard(title, sub, svgPath) {
  return '<div class="calc-card cc-v2" onclick="openProfile()">'
    + ccHead(title, 'dados ausentes', svgPath || '<circle cx="12" cy="12" r="10"/>')
    + '<div class="cc-empty">'
    +   '<div>' + sub + '</div>'
    +   '<button class="cc-empty-btn" onclick="event.stopPropagation();openProfile()">Configurar</button>'
    + '</div>'
    + '</div>';
}

// ════════════════════════════════════════════════════════════
//  PROFILE PANEL
// ════════════════════════════════════════════════════════════
function openProfile() {
  var p = S.profile || { sex:'M', age:25, weight:72, height:178, activity:1.55, goal:'maintain', targetWeight:67, pace:0.5 };

  document.getElementById('pAge').value     = p.age || 25;
  document.getElementById('pWeight').value  = p.weight || 72;
  document.getElementById('pHeight').value  = p.height || 178;
  document.getElementById('pActivity').value = (p.activity || 1.55).toString();
  var tw = p.targetWeight != null ? p.targetWeight : defaultTargetWeight(p);
  document.getElementById('pTargetWeight').value = tw;
  document.getElementById('pPace').value    = (p.pace || 0.5).toString();
  document.getElementById('pWaist').value   = p.waist || '';
  document.getElementById('pNeck').value    = p.neck || '';
  document.getElementById('pHip').value     = p.hip || '';

  var cm = p.customMacros || {};
  document.getElementById('pMacroKcal').value = cm.kcal && cm.kcal > 0 ? cm.kcal : '';

  ppToggleSet('pSex',  p.sex || 'M');
  ppToggleSet('pGoal', p.goal || 'maintain');
  ppToggleSet('pCustomMacros', cm.enabled ? 'on' : 'off');
  document.getElementById('pHipGroup').style.display = (p.sex === 'F') ? '' : 'none';

  // Seed slider %s from stored pct OR legacy grams OR recommendation
  var pcts = pmResolvedPercents(p);
  pmSetPct('p', pcts.pctP);
  pmSetPct('c', pcts.pctC);
  pmSetPct('f', pcts.pctF);

  pmSwitchTab('calc');
  pmSetManualView(cm.enabled);
  pmRefreshAll();
  updateTargetHint();

  document.getElementById('profileOverlay').classList.add('on');
  document.getElementById('profilePanel').classList.add('on');
  document.body.style.overflow = 'hidden';
}
function closeProfile() {
  document.getElementById('profileOverlay').classList.remove('on');
  document.getElementById('profilePanel').classList.remove('on');
  document.body.style.overflow = '';
}
function ppToggleSet(id, val) {
  var g = document.getElementById(id);
  if (!g) return;
  g.querySelectorAll('button').forEach(function(b) { b.classList.toggle('active', b.dataset.v === val); });
}
function ppToggleVal(id) {
  var g = document.getElementById(id);
  if (!g) return null;
  var b = g.querySelector('button.active');
  return b ? b.dataset.v : null;
}
function bindProfileToggles() {
  document.querySelectorAll('.pp-toggle, .pm-mode-toggle').forEach(function(g) {
    g.querySelectorAll('button').forEach(function(btn) {
      btn.onclick = function() {
        g.querySelectorAll('button').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        if (g.id === 'pSex') {
          document.getElementById('pHipGroup').style.display = (btn.dataset.v === 'F') ? '' : 'none';
          pmRefreshAll();
        }
        if (g.id === 'pCustomMacros') {
          pmSetManualView(btn.dataset.v === 'on');
          pmRefreshAll();
        }
        if (g.id === 'pGoal') {
          setTargetDefault();
          pmRefreshAll();
        }
      };
    });
  });

  // Tab switcher
  document.querySelectorAll('#pmTabs .pm-tab').forEach(function(btn) {
    btn.onclick = function() { pmSwitchTab(btn.dataset.tab); };
  });

  // Inputs that influence summary/macros
  ['pTargetWeight','pWeight','pHeight','pAge','pActivity','pPace','pWaist','pNeck','pHip'].forEach(function(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.oninput = function() {
      if (id === 'pTargetWeight' || id === 'pWeight' || id === 'pHeight') updateTargetHint();
      pmRefreshAll();
    };
  });

  // Macro sliders — number input and range bound together
  ['p','c','f'].forEach(function(mac) {
    var num = document.getElementById('pMacroPct' + mac.toUpperCase());
    var rng = document.getElementById('pMacroRng' + mac.toUpperCase());
    if (num) num.oninput = function() { pmOnSliderChange(mac, 'num'); };
    if (rng) rng.oninput = function() { pmOnSliderChange(mac, 'rng'); };
  });
  var kcalEl = document.getElementById('pMacroKcal');
  if (kcalEl) kcalEl.oninput = function() { pmRefreshAll(); };
  var useAuto = document.getElementById('pmUseAuto');
  if (useAuto) useAuto.onclick = function() {
    document.getElementById('pMacroKcal').value = '';
    pmRefreshAll();
  };
}

function pmSwitchTab(tab) {
  document.querySelectorAll('#pmTabs .pm-tab').forEach(function(b) {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  document.querySelectorAll('.pm-panel').forEach(function(pan) {
    pan.classList.toggle('active', pan.dataset.panel === tab);
  });
  pmRefreshAll();
}
function pmSetManualView(manual) {
  var auto = document.getElementById('pmAutoView');
  var man  = document.getElementById('pmManualView');
  if (auto) auto.style.display = manual ? 'none' : '';
  if (man)  man.style.display  = manual ? '' : 'none';
}

function pmDraftProfile() {
  var weight = +document.getElementById('pWeight').value || 0;
  var target = +document.getElementById('pTargetWeight').value || weight;
  var goalToggle = ppToggleVal('pGoal') || 'maintain';
  var derivedGoal;
  if (Math.abs(target - weight) < 0.1) derivedGoal = 'maintain';
  else if (target < weight) derivedGoal = 'lose';
  else derivedGoal = 'gain';
  if (goalToggle === 'maintain') { derivedGoal = 'maintain'; target = weight; }
  return {
    sex:     ppToggleVal('pSex') || 'M',
    age:     +document.getElementById('pAge').value    || 0,
    weight:  weight,
    height:  +document.getElementById('pHeight').value || 0,
    activity:+document.getElementById('pActivity').value || 1.55,
    goal:    derivedGoal,
    targetWeight: target,
    goalKg:  +Math.abs(target - weight).toFixed(1),
    pace:    +document.getElementById('pPace').value  || 0.5,
    waist:   +document.getElementById('pWaist').value || null,
    neck:    +document.getElementById('pNeck').value  || null,
    hip:     +document.getElementById('pHip').value   || null,
  };
}
function pmRecommended(p) {
  var t = computeTargetKcal(p);
  var kcal = t.kcal || 0;
  var w = +p.weight || 0;
  if (!w || !kcal) return { kcal: 0, protG: 0, carbG: 0, fatG: 0, pctP: 30, pctC: 45, pctF: 25, gPerKg: 0 };
  var gPerKg = p.goal === 'lose' ? 2.0 : (p.goal === 'gain' ? 1.8 : 1.6);
  var protG = Math.round(w * gPerKg);
  var fatKcal = kcal * 0.25;
  var fatG = Math.round(fatKcal / 9);
  var remKcal = Math.max(0, kcal - (protG*4) - fatKcal);
  var carbG = Math.round(remKcal / 4);
  var pctP = Math.round((protG*4/kcal)*100);
  var pctF = Math.round((fatG*9/kcal)*100);
  var pctC = Math.max(0, 100 - pctP - pctF);
  return { kcal: kcal, protG: protG, carbG: carbG, fatG: fatG, pctP: pctP, pctC: pctC, pctF: pctF, gPerKg: gPerKg };
}
function pmResolvedPercents(p) {
  var cm = (p && p.customMacros) || {};
  if (cm.pctP != null && cm.pctC != null && cm.pctF != null) {
    return { pctP: +cm.pctP, pctC: +cm.pctC, pctF: +cm.pctF };
  }
  if ((+cm.prot || +cm.carb || +cm.fat) && +cm.kcal > 0) {
    var k = +cm.kcal;
    var pP = Math.round(((+cm.prot||0)*4/k)*100);
    var pF = Math.round(((+cm.fat ||0)*9/k)*100);
    var pC = Math.max(0, 100 - pP - pF);
    return { pctP: pP, pctC: pC, pctF: pF };
  }
  var rec = p ? pmRecommended(p) : null;
  if (rec && rec.kcal) return { pctP: rec.pctP, pctC: rec.pctC, pctF: rec.pctF };
  return { pctP: 30, pctC: 45, pctF: 25 };
}
function pmSetPct(mac, val) {
  val = Math.max(0, Math.min(100, Math.round(+val || 0)));
  var idN = { p: 'pMacroPctP', c: 'pMacroPctC', f: 'pMacroPctF' }[mac];
  var idR = { p: 'pMacroRngP', c: 'pMacroRngC', f: 'pMacroRngF' }[mac];
  var n = document.getElementById(idN);
  var r = document.getElementById(idR);
  if (n) n.value = val;
  if (r) r.value = val;
}
function pmOnSliderChange(mac, src) {
  var idN = { p: 'pMacroPctP', c: 'pMacroPctC', f: 'pMacroPctF' }[mac];
  var idR = { p: 'pMacroRngP', c: 'pMacroRngC', f: 'pMacroRngF' }[mac];
  var raw = src === 'rng'
    ? +document.getElementById(idR).value
    : +document.getElementById(idN).value;
  var newVal = Math.max(0, Math.min(90, Math.round(raw || 0)));

  var others = ['p','c','f'].filter(function(k) { return k !== mac; });
  var nameMap = { p:'pMacroPctP', c:'pMacroPctC', f:'pMacroPctF' };
  var a = Math.round(+document.getElementById(nameMap[others[0]]).value || 0);
  var b = Math.round(+document.getElementById(nameMap[others[1]]).value || 0);

  pmSetPct(mac, newVal);

  var target = Math.max(0, 100 - newVal);
  var sumOthers = a + b;
  var na, nb;
  if (sumOthers === 0) {
    na = Math.round(target / 2);
    nb = target - na;
  } else {
    na = Math.round((a / sumOthers) * target);
    nb = target - na;
  }
  pmSetPct(others[0], na);
  pmSetPct(others[1], nb);
  pmRefreshAll();
}
function pmResolvedKcal(p) {
  var manual = +document.getElementById('pMacroKcal').value || 0;
  if (manual > 0) return manual;
  var t = computeTargetKcal(p);
  return t.kcal || 0;
}
function pmRefreshAll() {
  var p = pmDraftProfile();
  pmRefreshSummary(p);
  pmRefreshTip(p);
  pmRefreshAutoView(p);
  pmRefreshManualDetails(p);
}
function pmRefreshTip(p) {
  var title = document.getElementById('pmTipTitle');
  var txt   = document.getElementById('pmTipText');
  if (!title || !txt) return;
  var rec = pmRecommended(p);
  if (!p.weight || !rec.kcal) {
    title.textContent = 'Configure seu perfil';
    txt.innerHTML = 'Preencha peso, altura e meta na aba <strong>Calcular</strong> para ver recomendações personalizadas.';
    return;
  }
  var goalTxt = p.goal === 'lose' ? 'perder peso' : (p.goal === 'gain' ? 'ganhar massa' : 'manter peso');
  title.textContent = 'Para seu caso, recomendamos';
  txt.innerHTML =
    '<strong>' + p.weight + ' kg</strong> · <strong>' + goalTxt + '</strong> · <strong>' + fmtInt(rec.kcal) + ' kcal/dia</strong><br>'
    + '• Proteína <strong>' + rec.protG + ' g</strong> (' + rec.gPerKg.toFixed(1) + ' g/kg · ~' + rec.pctP + '%)'
    + ' &nbsp;•&nbsp; Gordura <strong>' + rec.fatG + ' g</strong> (~25%)'
    + ' &nbsp;•&nbsp; Carbo <strong>' + rec.carbG + ' g</strong> (~' + rec.pctC + '%)';
}
function pmRefreshAutoView(p) {
  var rec = pmRecommended(p);
  var kcalEl = document.getElementById('pmAutoKcal');
  if (!kcalEl) return;
  kcalEl.textContent = (rec.kcal ? fmtInt(rec.kcal) : '—') + ' kcal/dia';
  var bar = document.getElementById('pmAutoBar');
  if (bar && bar.children.length >= 3) {
    bar.children[0].style.width = rec.pctP + '%';
    bar.children[1].style.width = rec.pctC + '%';
    bar.children[2].style.width = rec.pctF + '%';
  }
  var cards = document.getElementById('pmAutoCards');
  if (cards) {
    if (!rec.kcal) {
      cards.innerHTML = '<div class="pm-mc" style="grid-column:1/-1;text-align:center;color:var(--ink-4);font-size:12.5px;padding:18px">Preencha o perfil para ver sua distribuição automática</div>';
    } else {
      cards.innerHTML =
          '<div class="pm-mc"><div class="pm-mc-lbl"><i style="background:#2563EB"></i>Proteína</div>'
        +   '<div class="pm-mc-val">' + rec.protG + '<span>g</span></div>'
        +   '<div class="pm-mc-pct">' + rec.pctP + '% · ' + rec.gPerKg.toFixed(1) + ' g/kg</div></div>'
        + '<div class="pm-mc"><div class="pm-mc-lbl"><i style="background:#F59E0B"></i>Carboidrato</div>'
        +   '<div class="pm-mc-val">' + rec.carbG + '<span>g</span></div>'
        +   '<div class="pm-mc-pct">' + rec.pctC + '% das kcal</div></div>'
        + '<div class="pm-mc"><div class="pm-mc-lbl"><i style="background:#E11D48"></i>Gordura</div>'
        +   '<div class="pm-mc-val">' + rec.fatG + '<span>g</span></div>'
        +   '<div class="pm-mc-pct">' + rec.pctF + '% das kcal</div></div>';
    }
  }
}
function pmRefreshManualDetails(p) {
  var kcal = pmResolvedKcal(p);
  var rec  = pmRecommended(p);
  var pP = +document.getElementById('pMacroPctP').value || 0;
  var pC = +document.getElementById('pMacroPctC').value || 0;
  var pF = +document.getElementById('pMacroPctF').value || 0;
  var gP = kcal ? Math.round(kcal * pP / 100 / 4) : 0;
  var gC = kcal ? Math.round(kcal * pC / 100 / 4) : 0;
  var gF = kcal ? Math.round(kcal * pF / 100 / 9) : 0;
  document.getElementById('pmGramP').textContent = kcal ? (gP + ' g') : '— g';
  document.getElementById('pmGramC').textContent = kcal ? (gC + ' g') : '— g';
  document.getElementById('pmGramF').textContent = kcal ? (gF + ' g') : '— g';
  document.getElementById('pmHintP').innerHTML = rec.kcal
    ? 'Recomendado: <strong>' + rec.pctP + '%</strong> · ' + rec.protG + ' g (' + rec.gPerKg.toFixed(1) + ' g/kg)'
    : 'Defina seu peso para ver a recomendação';
  document.getElementById('pmHintC').innerHTML = rec.kcal
    ? 'Recomendado: <strong>' + rec.pctC + '%</strong> · ' + rec.carbG + ' g'
    : 'Defina seu peso para ver a recomendação';
  document.getElementById('pmHintF').innerHTML = rec.kcal
    ? 'Recomendado: <strong>' + rec.pctF + '%</strong> · ' + rec.fatG + ' g'
    : 'Defina seu peso para ver a recomendação';
  var bar = document.getElementById('pmSumBar');
  if (bar && bar.children.length >= 3) {
    bar.children[0].style.width = pP + '%';
    bar.children[1].style.width = pC + '%';
    bar.children[2].style.width = pF + '%';
  }
  var sum = pP + pC + pF;
  var statusHtml = sum === 100
    ? '<span class="pm-sum-status pm-sum-ok">Balanceado · 100%</span>'
    : '<span class="pm-sum-status pm-sum-off">Soma: ' + sum + '%</span>';
  var kcalLine = kcal
    ? 'Baseado em <strong>' + fmtInt(kcal) + '</strong> kcal/dia'
    : 'Defina peso/altura para calcular kcal';
  document.getElementById('pmSumLine').innerHTML = statusHtml + '<span>' + kcalLine + '</span>';
}
function pmRefreshSummary(p) {
  var el = document.getElementById('pmSummary');
  if (!el) return;
  if (!p.weight || !p.height) {
    el.innerHTML = '<div class="pms-eyebrow">Resumo</div>'
      + '<div class="pms-empty">Preencha peso e altura para ver seu resumo em tempo real.</div>';
    return;
  }
  var tdee = computeTDEE(p);
  var bmr  = computeBMR(p);
  var imc  = computeIMC(p);
  var imcZ = imcZone(imc);
  var bf   = computeBF(p);
  var ffmi = computeFFMI(p);
  var t    = computeTargetKcal(p);
  var weeks = goalTimelineWeeks(p);
  var m    = macroTargets(p);
  var goalBig, eyebrow, goalSub, tagCls;
  if (p.goal === 'lose') {
    eyebrow = 'Plano de emagrecimento';
    goalBig = fmtInt(m ? m.kcal : t.kcal);
    goalSub = 'Déficit de ' + Math.abs(t.delta) + ' kcal/dia · ' + weeks + ' semanas até a meta';
    tagCls  = 'pms-tag-lose';
  } else if (p.goal === 'gain') {
    eyebrow = 'Plano de ganho de massa';
    goalBig = fmtInt(m ? m.kcal : t.kcal);
    goalSub = 'Superávit de +' + t.delta + ' kcal/dia · ' + weeks + ' semanas até a meta';
    tagCls  = 'pms-tag-gain';
  } else {
    eyebrow = 'Plano de manutenção';
    goalBig = fmtInt(tdee);
    goalSub = 'Manter ' + p.weight + ' kg com energia constante';
    tagCls  = 'pms-tag-brand';
  }
  var rows = '<div class="pms-row"><span class="pms-row-lbl">IMC</span><span class="pms-row-val">' + fmt(imc,1) + '<span>' + imcZ.label + '</span></span></div>';
  if (bf != null) rows += '<div class="pms-row"><span class="pms-row-lbl">Gordura corporal</span><span class="pms-row-val">' + fmt(bf,1) + '<span>%</span></span></div>';
  if (ffmi)       rows += '<div class="pms-row"><span class="pms-row-lbl">FFMI</span><span class="pms-row-val">' + fmt(ffmi.ffmi,1) + '<span>kg/m²</span></span></div>';
  el.innerHTML = '<div class="pms-eyebrow">' + eyebrow + '</div>'
    + '<div class="pms-big">' + goalBig + '<span>kcal/dia</span></div>'
    + '<div class="pms-sub">' + goalSub + '</div>'
    + '<div class="pms-tags">'
    +   '<span class="pms-tag ' + tagCls + '">' + (ACTIVITY_LABELS[p.activity] || '—') + '</span>'
    +   '<span class="pms-tag">TMB ' + fmtInt(bmr) + '</span>'
    +   '<span class="pms-tag">TDEE ' + fmtInt(tdee) + '</span>'
    + '</div>'
    + '<div class="pms-rows">' + rows + '</div>';
}

function saveProfile() {
  var weight = +document.getElementById('pWeight').value || 72;
  var target = +document.getElementById('pTargetWeight').value || weight;
  var goalToggle = ppToggleVal('pGoal') || 'maintain';
  var derivedGoal;
  if (Math.abs(target - weight) < 0.1) derivedGoal = 'maintain';
  else if (target < weight) derivedGoal = 'lose';
  else derivedGoal = 'gain';
  if (goalToggle === 'maintain') { derivedGoal = 'maintain'; target = weight; }

  var p = {
    sex:     ppToggleVal('pSex') || 'M',
    age:     +document.getElementById('pAge').value    || 25,
    weight:  weight,
    height:  +document.getElementById('pHeight').value || 178,
    activity:+document.getElementById('pActivity').value || 1.55,
    goal:    derivedGoal,
    targetWeight: target,
    goalKg:  +Math.abs(target - weight).toFixed(1),
    pace:    +document.getElementById('pPace').value  || 0.5,
    waist:   +document.getElementById('pWaist').value || null,
    neck:    +document.getElementById('pNeck').value  || null,
    hip:     +document.getElementById('pHip').value   || null,
    customMacros: {
      enabled: ppToggleVal('pCustomMacros') === 'on',
      kcal: +document.getElementById('pMacroKcal').value || 0,
      pctP: +document.getElementById('pMacroPctP').value || 30,
      pctC: +document.getElementById('pMacroPctC').value || 45,
      pctF: +document.getElementById('pMacroPctF').value || 25,
    },
  };
  S.profile = p;
  storeProfile();
  closeProfile();
  refreshAll();
  toast('Perfil salvo');
}

function defaultTargetWeight(p) {
  var w = +p.weight || 72;
  if (p.goal === 'lose') return Math.max(30, Math.round((w - 5) * 10) / 10);
  if (p.goal === 'gain') return Math.round((w + 5) * 10) / 10;
  return w;
}
function updateTargetHint() {
  var hint = document.getElementById('pTargetHint');
  var tEl  = document.getElementById('pTargetWeight');
  var wEl  = document.getElementById('pWeight');
  var hEl  = document.getElementById('pHeight');
  if (!hint || !tEl || !wEl) return;
  var goal = ppToggleVal('pGoal');
  var w = +wEl.value, t = +tEl.value, h = +hEl.value;
  var d = t - w;
  var labels = [];
  if (goal === 'maintain') {
    labels.push('Será fixado em ' + w + ' kg (peso atual)');
  } else if (Math.abs(d) < 0.1) {
    labels.push('Alvo = peso atual (sem mudança)');
  } else {
    labels.push((d > 0 ? '+' : '') + d.toFixed(1) + ' kg em relação ao atual');
  }
  if (h) {
    var hM = h / 100;
    var minH = Math.round(18.5 * hM * hM * 10) / 10;
    var maxH = Math.round(24.9 * hM * hM * 10) / 10;
    labels.push('faixa saudável: ' + minH + '–' + maxH + ' kg');
  }
  hint.textContent = labels.join(' · ');
}
function setTargetDefault() {
  var wEl = document.getElementById('pWeight');
  var tEl = document.getElementById('pTargetWeight');
  var w = +wEl.value || 72;
  var goal = ppToggleVal('pGoal');
  if (goal === 'maintain') tEl.value = w;
  else if (goal === 'lose') tEl.value = Math.max(30, Math.round((w - 5) * 10) / 10);
  else if (goal === 'gain') tEl.value = Math.round((w + 5) * 10) / 10;
  updateTargetHint();
}

// ════════════════════════════════════════════════════════════
//  DONUT SVG
// ════════════════════════════════════════════════════════════
function donut(protein, carbs, fat, size) {
  size = size || 104;
  var total = (protein||0)+(carbs||0)+(fat||0) || 1;
  var R = 40, cx = size/2, cy = size/2;
  var segs = [
    { val:protein, color:MAC_COLORS.protein },
    { val:carbs,   color:MAC_COLORS.carbs   },
    { val:fat,     color:MAC_COLORS.fat     },
  ];
  var paths = '<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="var(--line-2)" stroke-width="12"/>';
  var cursor = -Math.PI / 2;
  segs.forEach(function(s) {
    var frac = (s.val||0) / total;
    if (frac < .01) return;
    var angle = frac * 2 * Math.PI;
    var x1 = cx + R * Math.cos(cursor);
    var y1 = cy + R * Math.sin(cursor);
    var x2 = cx + R * Math.cos(cursor + angle);
    var y2 = cy + R * Math.sin(cursor + angle);
    var large = angle > Math.PI ? 1 : 0;
    paths += '<path d="M'+x1+' '+y1+' A'+R+' '+R+' 0 '+large+' 1 '+x2+' '+y2+
             '" fill="none" stroke="'+s.color+'" stroke-width="12" stroke-linecap="round"/>';
    cursor += angle;
  });
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'+paths+'</svg>';
}

// ════════════════════════════════════════════════════════════
//  FOOD CARDS
// ════════════════════════════════════════════════════════════
function cardHTML(p, idx) {
  idx = idx || 0;
  var kcal    = nut(p, 'energy-kcal');
  var protein = nut(p, 'proteins');
  var carbs   = nut(p, 'carbohydrates');
  var fat     = nut(p, 'fat');
  var icon    = foodIcon(p, 'lg');
  var name    = p.name || 'Alimento';
  var bg      = cardBg(p);

  return '<div class="fcard" style="animation-delay:'+(idx*18)+'ms" onclick="openDetail(\''+p.code+'\')">'
    + '<div class="fcard-img" style="background:'+bg+'">'
    + icon
    + '<span class="taco-badge">TACO</span>'
    + '</div>'
    + '<div class="fcard-body">'
    + '<div class="fcard-name">'+name+'</div>'
    + '<div class="fcard-tags">'
    + '<span class="mtag mt-cal">'+fmt(kcal,0)+' kcal</span>'
    + '<span class="mtag mt-p">P '+fmt(protein)+'g</span>'
    + '<span class="mtag mt-c">C '+fmt(carbs)+'g</span>'
    + '</div>'
    + '</div>'
    + '<div class="fcard-foot">'
    + '<span class="fcard-kcal">'+fmt(fat,1)+'g <span>gordura</span></span>'
    + '<button class="fcard-add-btn" onclick="event.stopPropagation();addToTable(\''+p.code+'\')" title="Adicionar à tabela">+</button>'
    + '</div>'
    + '</div>';
}
function listRowHTML(p, idx) {
  idx = idx || 0;
  var kcal    = nut(p, 'energy-kcal');
  var protein = nut(p, 'proteins');
  var carbs   = nut(p, 'carbohydrates');
  var fat     = nut(p, 'fat');
  var name    = p.name || 'Alimento';
  return '<div class="flist-item" style="animation-delay:'+(idx*12)+'ms" onclick="openDetail(\''+p.code+'\')">'
    + '<span class="flist-name">'+name+'</span>'
    + '<div class="flist-macros">'
    + '<span class="flist-tag fl-kcal">'+fmt(kcal,0)+' kcal</span>'
    + '<span class="flist-tag fl-p">P '+fmt(protein)+'g</span>'
    + '<span class="flist-tag fl-c">C '+fmt(carbs)+'g</span>'
    + '<span class="flist-tag fl-g">G '+fmt(fat)+'g</span>'
    + '</div>'
    + '<button class="flist-add" onclick="event.stopPropagation();addToTable(\''+p.code+'\')" title="Adicionar à tabela">+</button>'
    + '</div>';
}

// ════════════════════════════════════════════════════════════
//  EXPLORER
// ════════════════════════════════════════════════════════════
function setResults(html) {
  var el = document.getElementById('results');
  if (el) el.innerHTML = html;
}
function setView(mode) { S.viewMode = mode; showProducts(S.currentProducts, S.currentTitle); }
function toggleSort()  { S.sortAZ = !S.sortAZ; showProducts(S.currentProducts, S.currentTitle); }

function showProducts(products, title) {
  S.currentProducts = products; S.currentTitle = title;
  if (!products.length) {
    setResults('<div class="empty"><div class="ttl">Nenhum alimento encontrado</div><div class="sub">Tente: frango, arroz, feijão, ovo, banana…</div></div>');
    return;
  }
  products.forEach(function(p) { cache[p.code] = p; });
  var list = S.sortAZ
    ? products.slice().sort(function(a,b) { return (a.name||'').localeCompare(b.name||'', 'pt-BR', {sensitivity:'base'}); })
    : products;
  var isList = S.viewMode === 'list';
  var iconList = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>';
  var iconGrid = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>';

  var header = '<div class="res-header">'
    + '<span class="res-title">'+title+'</span>'
    + '<div class="res-controls">'
    + '<span class="res-count">'+products.length+' alimentos</span>'
    + '<button class="res-sort-btn'+(S.sortAZ?' active':'')+'" onclick="toggleSort()" title="Ordenar A–Z">A–Z</button>'
    + '<div class="view-toggle">'
    + '<button class="vt-btn'+(isList?' active':'')+'" onclick="setView(\'list\')" title="Lista">'+iconList+'</button>'
    + '<button class="vt-btn'+(!isList?' active':'')+'" onclick="setView(\'card\')" title="Cards">'+iconGrid+'</button>'
    + '</div>'
    + '</div>'
    + '</div>';

  var body = isList
    ? '<div class="food-list">' + list.map(listRowHTML).join('') + '</div>'
    : '<div class="food-grid">' + list.map(function(p,i){ return cardHTML(p,i); }).join('') + '</div>';

  setResults(header + body);
}
function doSearch(query) {
  query = (query || '').trim();
  if (!query) { showAll(); return; }
  S.activeCategory = null;
  document.querySelectorAll('.chip').forEach(function(el) { el.classList.toggle('active', el.dataset.id === 'all'); });
  showProducts(searchLocal(query), 'Resultados para "'+query+'"');
}
function loadCat(id) {
  var cat = CATS.find(function(c) { return c.id === id; });
  if (!cat) return;
  S.activeCategory = id;
  document.querySelectorAll('.chip').forEach(function(el) { el.classList.toggle('active', el.dataset.id === id); });
  showProducts(catLocal(cat.tag), cat.label);
}
function showAll() {
  S.activeCategory = null;
  document.querySelectorAll('.chip').forEach(function(el) { el.classList.toggle('active', el.dataset.id === 'all'); });
  showProducts(LOCAL_FOODS.slice(), 'Todos os alimentos');
}

function renderCatChips() {
  var wrap = document.getElementById('catChips');
  if (!wrap) return;
  var allChip = '<button class="chip active" data-id="all" onclick="showAll()">Todos</button>';
  var items = CATS.map(function(c) {
    var color = CAT_COLORS[c.id] || '#9CA3AF';
    return '<button class="chip" data-id="'+c.id+'" onclick="loadCat(\''+c.id+'\')">'
      + '<span class="chip-dot" style="background:'+color+'"></span>'
      + c.label
      + '</button>';
  }).join('');
  wrap.innerHTML = allChip + items;
}

// ════════════════════════════════════════════════════════════
//  DETAIL PANEL
// ════════════════════════════════════════════════════════════
function openDetail(code) {
  var p = cache[code];
  if (!p) return;
  S.currentProduct = p;
  S.portion = defaultPortion(p);
  renderDetailContent();
  document.getElementById('overlay').classList.add('on');
  document.getElementById('detail').classList.add('on');
  document.body.style.overflow = 'hidden';
}
function renderDetailContent() {
  var p  = S.currentProduct;
  var f  = portionFactor(p, S.portion);
  var kcal = nut(p, 'energy-kcal') * f;
  var protein = nut(p, 'proteins') * f;
  var carbs = nut(p, 'carbohydrates') * f;
  var fat   = nut(p, 'fat') * f;
  var fiber = nut(p, 'fiber') * f;
  var icon  = foodIcon(p, 'xl');
  var name  = p.name || 'Alimento';
  var ul    = unitLabel(p);
  var baseLabel = (p.unit === 'ml') ? 'por 100ml' : 'por 100g';

  var heroEl = document.getElementById('detailImg');
  heroEl.style.background = cardBg(p);
  var old = heroEl.querySelector('.hero-em-el');
  if (old) old.remove();
  var sp = document.createElement('span');
  sp.className = 'hero-em-el';
  sp.innerHTML = icon;
  heroEl.appendChild(sp);

  var totalMacros = protein + carbs + fat || 1;
  var pp = Math.round(protein / totalMacros * 100);
  var cp = Math.round(carbs   / totalMacros * 100);
  var fp = Math.round(fat     / totalMacros * 100);

  document.getElementById('detailScroll').innerHTML = ''
    + '<div class="detail-name">'+name+'</div>'
    + '<div class="detail-brand">Fonte: Tabela TACO / IBGE · ' + baseLabel + '</div>'
    + '<div class="portion-bar">'
    + '<label>Porção</label>'
    + '<div class="pctrl">'
    + '<button class="p-btn" onclick="chgPortion(-1)">−</button>'
    + '<input class="p-input" id="pInput" type="number" value="'+S.portion+'" min="1" max="2000" onchange="setPortion(+this.value)">'
    + '<span class="p-unit">'+ul+'</span>'
    + '<button class="p-btn" onclick="chgPortion(+1)">+</button>'
    + '</div></div>'
    + '<div class="detail-macro-big">'
    + '<div class="dmb-kcal">'
    + '<span class="dmb-num">'+fmt(kcal,0)+'</span>'
    + '<span class="dmb-lbl">kcal</span>'
    + '</div>'
    + '<div class="dmb-macros">'
    + '<div class="dmb-item"><span class="dmb-val" style="color:'+MAC_COLORS.protein+'">'+fmt(protein)+'g</span><span class="dmb-lbl">Proteína</span></div>'
    + '<div class="dmb-item"><span class="dmb-val" style="color:'+MAC_COLORS.carbs+'">'+fmt(carbs)+'g</span><span class="dmb-lbl">Carboidrato</span></div>'
    + '<div class="dmb-item"><span class="dmb-val" style="color:'+MAC_COLORS.fat+'">'+fmt(fat)+'g</span><span class="dmb-lbl">Gordura</span></div>'
    + '</div></div>'
    + '<div class="macro-ring-wrap">'
    + '<div class="ring-chart">' + donut(protein, carbs, fat)
    + '<div class="ring-center"><span class="ring-kcal">'+fmt(kcal,0)+'</span><span class="ring-lbl">kcal</span></div>'
    + '</div>'
    + '<div class="macro-list">'
    + '<div class="ml-row"><div class="ml-dot" style="background:'+MAC_COLORS.protein+'"></div><span class="ml-name">Proteínas</span><span class="ml-val">'+fmt(protein)+'g</span><span class="ml-pct">'+pp+'%</span></div>'
    + '<div class="ml-row"><div class="ml-dot" style="background:'+MAC_COLORS.carbs+'"></div><span class="ml-name">Carboidratos</span><span class="ml-val">'+fmt(carbs)+'g</span><span class="ml-pct">'+cp+'%</span></div>'
    + '<div class="ml-row"><div class="ml-dot" style="background:'+MAC_COLORS.fat+'"></div><span class="ml-name">Gorduras</span><span class="ml-val">'+fmt(fat)+'g</span><span class="ml-pct">'+fp+'%</span></div>'
    + '<div class="ml-row"><div class="ml-dot" style="background:'+MAC_COLORS.fiber+'"></div><span class="ml-name">Fibras</span><span class="ml-val">'+fmt(fiber)+'g</span><span class="ml-pct">—</span></div>'
    + '</div></div>';
}
function closeDetail() {
  document.getElementById('overlay').classList.remove('on');
  document.getElementById('detail').classList.remove('on');
  document.body.style.overflow = '';
}
function chgPortion(delta) {
  var step = (S.currentProduct && S.currentProduct.unit === 'un') ? 1 : 10;
  S.portion = Math.max(1, Math.min(2000, S.portion + (delta > 0 ? step : -step)));
  document.getElementById('pInput').value = S.portion;
  renderDetailContent();
}
function setPortion(v) { S.portion = Math.max(1, Math.min(2000, v || 1)); renderDetailContent(); }

// ════════════════════════════════════════════════════════════
//  NUTRITION TABLE
// ════════════════════════════════════════════════════════════
function addToTable(code) {
  var p = cache[code] || LOCAL_FOODS.find(function(f) { return f.code === code; });
  if (!p) return;
  cache[p.code] = p;
  var ex = S.table.find(function(i) { return i.product.code === p.code; });
  if (ex) { toast(shortName(p.name)+' já está na dieta'); return; }
  S.table.push({ product: p, portion: defaultPortion(p), meal: '', checked: true });
  toast(shortName(p.name)+' adicionado à dieta');
  refreshTable();
}
function toggleRowChecked(code) {
  var item = S.table.find(function(i) { return i.product.code === code; });
  if (!item) return;
  item.checked = item.checked === false;
  refreshTable();
}
function setRowMeal(code, meal) {
  var item = S.table.find(function(i) { return i.product.code === code; });
  if (!item) return;
  item.meal = meal || '';
  refreshTable();
}
function setTableDate(key) {
  if (!key) return;
  S.tableDate = key;
  storeTable();
  refreshTable();
  toast('Dieta aplicada em ' + parseKey(key).toLocaleDateString('pt-BR'));
}
function removeFromTable(code) {
  S.table = S.table.filter(function(i) { return i.product.code !== code; });
  refreshTable();
}
function changeTablePortion(code, portion) {
  var item = S.table.find(function(i) { return i.product.code === code; });
  if (!item) return;
  item.portion = Math.max(1, Math.min(2000, +portion || defaultPortion(item.product)));
  refreshTable();
}
function clearTable() {
  if (!S.table.length) return;
  S.table = [];
  refreshTable();
  toast('Dieta limpa');
}
function tableTotal() {
  return S.table.reduce(function(acc, item) {
    if (item.checked === false) return acc;
    var f = portionFactor(item.product, item.portion);
    acc.kcal  += nut(item.product, 'energy-kcal') * f;
    acc.prot  += nut(item.product, 'proteins') * f;
    acc.carb  += nut(item.product, 'carbohydrates') * f;
    acc.fat   += nut(item.product, 'fat') * f;
    acc.fiber += nut(item.product, 'fiber') * f;
    return acc;
  }, { kcal:0, prot:0, carb:0, fat:0, fiber:0 });
}
function tableCheckedCount() {
  return S.table.reduce(function(n, i) { return n + (i.checked === false ? 0 : 1); }, 0);
}
function focusSearch() {
  var el = document.getElementById('ntSearchInput');
  if (el) { el.focus(); el.scrollIntoView({ behavior:'smooth', block:'center' }); }
}

function ntSearchType(val) {
  val = val.trim();
  if (val.length < 2) { ntHideSuggestNow(); return; }
  var results = searchLocal(val).slice(0, 40);
  var el = document.getElementById('ntSuggest');
  if (!el) return;
  if (!results.length) {
    el.innerHTML = '<div class="nt-suggest-empty">Nenhum resultado para "'+val+'"</div>';
    el.classList.add('on'); return;
  }
  results.forEach(function(p) { cache[p.code] = p; });
  el.innerHTML = results.map(function(p) {
    var kcal = nut(p, 'energy-kcal'), prot = nut(p, 'proteins');
    return '<div class="nt-suggest-item" onmousedown="ntPickSuggest(\''+p.code+'\')">'
      + '<span class="nt-sug-name">'+p.name+'</span>'
      + '<span class="nt-sug-kcal">'+fmt(kcal,0)+' kcal</span>'
      + '<span class="nt-sug-prot">P '+fmt(prot)+'g</span>'
      + '</div>';
  }).join('');
  el.classList.add('on');
}
function ntHideSuggestNow() { var el = document.getElementById('ntSuggest'); if (el) el.classList.remove('on'); }
function ntHideSuggest() { setTimeout(ntHideSuggestNow, 150); }
function ntPickSuggest(code) {
  var inp = document.getElementById('ntSearchInput');
  if (inp) inp.value = '';
  ntHideSuggestNow();
  addToTable(code);
}

function copyTable() {
  if (!S.table.length) { toast('Dieta vazia'); return; }
  var tot = tableTotal();
  var dateStr = parseKey(S.tableDate || todayKey()).toLocaleDateString('pt-BR');
  var lines = ['NutriScan — Sua dieta · ' + dateStr, '─'.repeat(42)];
  var byMeal = {};
  S.table.forEach(function(item) { (byMeal[item.meal || ''] = byMeal[item.meal || ''] || []).push(item); });
  MEAL_OPTIONS.forEach(function(o) {
    var items = byMeal[o.v];
    if (!items || !items.length) return;
    lines.push('');
    lines.push((o.emoji ? o.emoji + ' ' : '') + (o.lbl || 'Sem refeição').toUpperCase());
    items.forEach(function(item) {
      var f = portionFactor(item.product, item.portion);
      var k = nut(item.product, 'energy-kcal') * f;
      var mark = item.checked === false ? '◯' : '✓';
      lines.push(mark + ' '+item.product.name+' ('+item.portion+unitLabel(item.product)+') — '+fmt(k,0)+' kcal');
    });
  });
  lines.push('─'.repeat(42));
  lines.push('Total marcado: '+fmt(tot.kcal,0)+' kcal  |  P: '+fmt(tot.prot)+'g  |  C: '+fmt(tot.carb)+'g  |  G: '+fmt(tot.fat)+'g  |  F: '+fmt(tot.fiber)+'g');
  navigator.clipboard.writeText(lines.join('\n'))
    .then(function() { toast('Dieta copiada'); })
    .catch(function() { toast('Dieta pronta!'); });
}

function pctCell(v, goal, inverseOver) {
  if (!goal) return '<span class="nt-pct"><span class="nt-pct-dot"></span>—</span>';
  var pct = Math.round((v / goal) * 100);
  var cls = 'under';
  if (pct > 110) cls = 'over-heavy';
  else if (pct > 100) cls = 'over';
  return '<span class="nt-pct ' + cls + '"><span class="nt-pct-dot"></span>' + pct + '%</span>';
}

function renderNutriTable() {
  storeTable();
  var wrap = document.getElementById('nutriTable');
  if (!wrap) return;

  if (!S.tableDate) S.tableDate = todayKey();
  var count   = S.table.length;
  var checked = tableCheckedCount();
  var dateLbl = parseKey(S.tableDate).toLocaleDateString('pt-BR', { weekday:'short', day:'2-digit', month:'short' });

  var dateField = '<label class="nt-date-field" title="Data desta dieta — totais marcados serão aplicados no calendário">'
    + '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>'
    + '<input id="ntDateInput" type="date" value="' + S.tableDate + '" onchange="setTableDate(this.value)">'
    + '<span class="nt-date-pretty">' + dateLbl + '</span>'
    + '</label>';

  var toolbar = '<div class="nt-toolbar">'
    + '<div class="nt-toolbar-title">'
    +   'Sua dieta'
    +   (count ? ' <span class="nt-count">'+ checked + '/' + count +'</span>' : '')
    + '</div>'
    + '<div class="nt-toolbar-actions">'
    +   dateField
    +   (count ? '<button class="nt-btn" onclick="copyTable()">Copiar</button>' : '')
    +   (count ? '<button class="nt-btn nt-btn-danger" onclick="clearTable()">Limpar</button>' : '')
    + '</div>'
    + '</div>';

  var searchBar = '<div class="nt-search-bar">'
    + '<div class="nt-search-wrap">'
    + '<svg class="nt-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>'
    + '<input class="nt-search-input" id="ntSearchInput" type="text" placeholder="Buscar e adicionar alimento à dieta…" autocomplete="off"'
    + ' oninput="ntSearchType(this.value)" onblur="ntHideSuggest()" onfocus="ntSearchType(this.value)">'
    + '</div>'
    + '<div class="nt-suggest" id="ntSuggest" onmousedown="event.preventDefault()"></div>'
    + '</div>';

  if (!count) {
    wrap.innerHTML = '<div class="nt-card">'
      + toolbar + searchBar
      + '<div class="nt-empty">'
      + '<div class="nt-empty-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 3h18v4H3z"/><path d="M3 10h18v4H3z"/><path d="M3 17h18v4H3z"/></svg></div>'
      + '<div class="nt-empty-title">Sua dieta está vazia</div>'
      + '<div class="nt-empty-sub">Use a busca acima ou clique em <strong>+</strong> em qualquer alimento para começar</div>'
      + '</div>'
      + '</div>';
    return;
  }

  var tot = tableTotal();
  var m = S.profile ? macroTargets(S.profile) : null;

  var rows = S.table.map(function(item, idx) {
    var f = portionFactor(item.product, item.portion);
    var kcal  = nut(item.product, 'energy-kcal') * f;
    var prot  = nut(item.product, 'proteins') * f;
    var carb  = nut(item.product, 'carbohydrates') * f;
    var fat   = nut(item.product, 'fat') * f;
    var fiber = nut(item.product, 'fiber') * f;
    var ul    = unitLabel(item.product);
    var name  = item.product.name || 'Alimento';
    var code  = item.product.code;
    var isChecked = item.checked !== false;

    var mealOpts = MEAL_OPTIONS.map(function(o) {
      var sel = (item.meal || '') === o.v ? ' selected' : '';
      var lbl = o.emoji ? (o.emoji + ' ' + o.lbl) : o.lbl;
      return '<option value="' + o.v + '"' + sel + '>' + lbl + '</option>';
    }).join('');

    return '<tr class="nt-row' + (isChecked ? '' : ' unchecked') + '" style="animation-delay:'+(idx*20)+'ms">'
      + '<td class="nt-cell-check"><label class="nt-check"><input type="checkbox"' + (isChecked ? ' checked' : '')
      +   ' onchange="toggleRowChecked(\''+code+'\')"><span class="nt-check-box"></span></label></td>'
      + '<td><span class="nt-food-name" title="'+name+'">'+name+'</span></td>'
      + '<td class="nt-cell-meal"><div class="nt-meal-wrap meal-' + (item.meal || 'none') + '">'
      +   '<select class="nt-meal-select" onchange="setRowMeal(\''+code+'\', this.value)">' + mealOpts + '</select>'
      + '</div></td>'
      + '<td><div class="nt-portion-ctrl">'
      +   '<input type="number" class="nt-portion-input" value="'+item.portion+'" min="1" max="2000"'
      +   ' onchange="changeTablePortion(\''+code+'\',+this.value)" onclick="event.stopPropagation()">'
      +   '<span class="nt-g">'+ul+'</span>'
      + '</div></td>'
      + '<td class="nt-num nt-kcal">'+fmt(kcal,0)+'</td>'
      + '<td class="nt-num nt-prot">'+fmt(prot)+'</td>'
      + '<td class="nt-num nt-carb">'+fmt(carb)+'</td>'
      + '<td class="nt-num nt-fat">'+fmt(fat)+'</td>'
      + '<td class="nt-num nt-fiber">'+fmt(fiber)+'</td>'
      + '<td><button class="nt-remove" onclick="removeFromTable(\''+code+'\')" title="Remover">✕</button></td>'
      + '</tr>';
  }).join('');

  var totalRow = '<tr class="nt-total-row">'
    + '<td colspan="4" class="nt-total-label">Total <span class="nt-total-hint">(' + checked + ' de ' + count + ' marcados)</span></td>'
    + '<td class="nt-num nt-total-kcal">'+fmt(tot.kcal,0)+'</td>'
    + '<td class="nt-num nt-total-macro">'+fmt(tot.prot)+'g</td>'
    + '<td class="nt-num nt-total-macro">'+fmt(tot.carb)+'g</td>'
    + '<td class="nt-num nt-total-macro">'+fmt(tot.fat)+'g</td>'
    + '<td class="nt-num nt-total-macro">'+fmt(tot.fiber)+'g</td>'
    + '<td></td>'
    + '</tr>';

  var goalRow = '';
  if (m) {
    goalRow = '<tr class="nt-goal-row">'
      + '<td colspan="4" class="nt-goal-label">vs. meta diária</td>'
      + '<td class="nt-num">' + pctCell(tot.kcal, m.kcal) + '</td>'
      + '<td class="nt-num">' + pctCell(tot.prot, m.prot) + '</td>'
      + '<td class="nt-num">' + pctCell(tot.carb, m.carb) + '</td>'
      + '<td class="nt-num">' + pctCell(tot.fat,  m.fat) + '</td>'
      + '<td class="nt-num">—</td>'
      + '<td></td>'
      + '</tr>';
  }

  wrap.innerHTML = '<div class="nt-card">'
    + toolbar + searchBar
    + '<div class="nt-table-scroll">'
    + '<table class="nt-table">'
    + '<thead><tr>'
    + '<th class="nt-h-check" title="Marcar para contar"></th>'
    + '<th>Alimento</th>'
    + '<th class="nt-h-meal">Refeição</th>'
    + '<th>Porção</th>'
    + '<th class="nt-num nt-h-kcal">Kcal</th>'
    + '<th class="nt-num nt-h-prot">Prot.</th>'
    + '<th class="nt-num nt-h-carb">Carb.</th>'
    + '<th class="nt-num nt-h-fat">Gord.</th>'
    + '<th class="nt-num nt-h-fiber">Fibra</th>'
    + '<th></th>'
    + '</tr></thead>'
    + '<tbody>'+rows+'</tbody>'
    + '<tfoot>'+totalRow+goalRow+'</tfoot>'
    + '</table>'
    + '</div>'
    + '</div>';
}

// ════════════════════════════════════════════════════════════
//  JOURNEY — interactive calendar
// ════════════════════════════════════════════════════════════
function dateKey(d) {
  var y  = d.getFullYear();
  var m  = (d.getMonth() + 1).toString().padStart(2, '0');
  var dd = d.getDate().toString().padStart(2, '0');
  return y + '-' + m + '-' + dd;
}
function todayKey() { return dateKey(new Date()); }
function parseKey(k) {
  var p = k.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]);
}
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
      && a.getMonth()    === b.getMonth()
      && a.getDate()     === b.getDate();
}

// Sync the diet table → history (kcal + macros) at S.tableDate.
// Non-destructive to weight/note/workout for that date.
function autoSnapshotForDate(key) {
  if (!key) return;
  var tot = tableTotal();
  var entry = S.history[key] || {};
  if (tot.kcal > 0) {
    entry.kcal = Math.round(tot.kcal);
    entry.prot = Math.round(tot.prot);
    entry.carb = Math.round(tot.carb);
    entry.fat  = Math.round(tot.fat);
    entry.auto = true;
    S.history[key] = entry;
    storeHistory();
  } else if (entry.auto && !entry.weight && !entry.note && !entry.workout) {
    delete S.history[key];
    storeHistory();
  }
}
function autoSnapshotToday() { autoSnapshotForDate(S.tableDate || todayKey()); }

function adherenceColor(pct) {
  if (pct == null) return '#CFD3DA';
  if (pct >= 90 && pct <= 110) return '#10B981';
  if (pct >= 75 && pct <= 130) return '#F59E0B';
  return '#EF4444';
}
function computeStreak() {
  var streak = 0;
  var d = new Date();
  for (var i = 0; i < 400; i++) {
    var k = dateKey(d);
    var has = S.history[k] && (S.history[k].kcal || S.history[k].weight || S.history[k].workout);
    if (has) { streak++; }
    else if (i > 0) break; // hoje vazio não quebra a sequência
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
function countLogged() {
  return Object.keys(S.history || {}).filter(function(k) {
    var e = S.history[k];
    return e && (e.kcal || e.weight || e.workout);
  }).length;
}
function weightSeries() {
  var arr = [];
  Object.keys(S.history).sort().forEach(function(k) {
    var e = S.history[k];
    if (e && e.weight) arr.push({ key: k, weight: +e.weight });
  });
  return arr;
}

function renderJourney() {
  var el = document.getElementById('journeySection');
  if (!el) return;

  if (!S.viewMonth) {
    var n = new Date();
    S.viewMonth = new Date(n.getFullYear(), n.getMonth(), 1);
  }

  var m = S.profile ? macroTargets(S.profile) : null;
  var targetKcal = m ? m.kcal : null;

  var streak = computeStreak();
  var logged = countLogged();
  var series = weightSeries();
  var wDelta = series.length >= 2 ? (series[series.length - 1].weight - series[0].weight) : 0;

  var vm = S.viewMonth;
  var monthLabel = vm.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
  var firstDow = new Date(vm.getFullYear(), vm.getMonth(), 1).getDay();
  var daysInMonth = new Date(vm.getFullYear(), vm.getMonth() + 1, 0).getDate();
  var today = new Date();

  var cells = '';
  for (var i = 0; i < firstDow; i++) cells += '<div class="jn-cell dim"></div>';
  for (var d = 1; d <= daysInMonth; d++) {
    var cellDate = new Date(vm.getFullYear(), vm.getMonth(), d);
    var key = dateKey(cellDate);
    var isFuture = cellDate > today && !sameDay(cellDate, today);
    var isToday  = sameDay(cellDate, today);
    var entry = S.history[key];

    var pct = null, ringCol = '';
    if (entry && entry.kcal) {
      if (targetKcal) {
        var raw = (entry.kcal / targetKcal) * 100;
        pct = Math.min(100, Math.max(6, Math.round(raw)));
        ringCol = adherenceColor(raw);
      } else {
        pct = 100; ringCol = '#94A3B8';
      }
    }
    var hasData = !!(entry && (entry.kcal || entry.weight || entry.workout));
    var cls = 'jn-cell';
    if (hasData)  cls += ' has-data';
    if (isToday)  cls += ' today';
    if (isFuture) cls += ' future';

    var styleParts = [];
    if (pct != null) {
      styleParts.push('--ring-pct:' + pct + '%');
      styleParts.push('--ring-col:' + ringCol);
    }
    var style = styleParts.length ? 'style="' + styleParts.join(';') + '"' : '';
    var wDot  = (entry && entry.weight)  ? '<div class="jn-cell-dot"></div>' : '';
    var wkIco = '';
    if (entry && entry.workout && entry.workout !== 'rest') {
      var ico = entry.workout === 'cardio' ? '🏃' : (entry.workout === 'strength' ? '🏋️' : '⚽');
      wkIco = '<div class="jn-cell-workout">' + ico + '</div>';
    } else if (entry && entry.workout === 'rest') {
      wkIco = '<div class="jn-cell-workout" style="opacity:.55">🛌</div>';
    }
    var onClick = isFuture ? '' : 'onclick="openDayEditor(\'' + key + '\')"';

    cells += '<div class="' + cls + '" ' + style + ' ' + onClick + ' title="' + key + '">'
      + (pct != null ? '<div class="jn-cell-ring"></div>' : '')
      + '<div class="jn-cell-num">' + d + '</div>'
      + wDot + wkIco
      + '</div>';
  }

  var sign = wDelta >= 0 ? '+' : '';
  var deltaCls = wDelta > 0.05 ? 'up' : (wDelta < -0.05 ? 'down' : '');

  var deltaChip = '';
  if (series.length >= 2) {
    deltaChip = '<div class="jn-chip delta ' + deltaCls + '"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 12h18"/><path d="m12 3 9 9-9 9"/></svg> Peso <span class="jn-chip-val">' + sign + fmt(wDelta, 1) + ' kg</span></div>';
  }

  // Weight trend chart — SVG polyline (clean, scales with container)
  var trendHtml = '';
  if (series.length >= 2) {
    var W = 640, H = 78, padX = 10, padY = 10;
    var maxW = Math.max.apply(null, series.map(function(x){return x.weight;}));
    var minW = Math.min.apply(null, series.map(function(x){return x.weight;}));
    var pad  = (maxW - minW) * 0.2 || 0.5;
    var ymax = maxW + pad, ymin = minW - pad;
    var yrange = (ymax - ymin) || 1;
    var pts = series.map(function(s, i) {
      var x = series.length === 1 ? W / 2 : (i / (series.length - 1)) * (W - padX * 2) + padX;
      var y = H - padY - ((s.weight - ymin) / yrange) * (H - padY * 2);
      return { x: +x.toFixed(2), y: +y.toFixed(2), w: s.weight, k: s.key };
    });
    var line = pts.map(function(p){ return p.x + ',' + p.y; }).join(' ');
    var area = 'M' + pts[0].x + ',' + (H - 1)
             + ' L' + pts.map(function(p){ return p.x + ',' + p.y; }).join(' L')
             + ' L' + pts[pts.length - 1].x + ',' + (H - 1) + ' Z';
    var firstDate = parseKey(series[0].key).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' });
    var lastDate  = parseKey(series[series.length-1].key).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' });

    trendHtml = '<div class="jn-trend">'
      + '<div class="jn-trend-head">'
      +   '<div><span class="jn-trend-lbl">Evolução de peso</span>'
      +     '<span class="jn-trend-val ' + deltaCls + '">' + sign + fmt(wDelta, 1) + ' kg</span></div>'
      +   '<div class="jn-trend-meta">' + series.length + ' medições · ' + firstDate + ' → ' + lastDate + '</div>'
      + '</div>'
      + '<svg class="jn-trend-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Evolução de peso">'
      +   '<defs><linearGradient id="jnTrendG" x1="0" y1="0" x2="0" y2="1">'
      +     '<stop offset="0%" stop-color="#10B981" stop-opacity=".32"/>'
      +     '<stop offset="100%" stop-color="#10B981" stop-opacity="0"/>'
      +   '</linearGradient></defs>'
      +   '<path d="' + area + '" fill="url(#jnTrendG)"/>'
      +   '<polyline points="' + line + '" fill="none" stroke="#047857" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>'
      + '</svg>'
      + '<div class="jn-trend-axis"><span>' + fmt(minW,1) + ' kg</span><span>' + fmt(maxW,1) + ' kg</span></div>'
      + '</div>';
  } else {
    trendHtml = '<div class="jn-trend jn-trend-empty">'
      + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>'
      + '<span>Registre seu peso em 2 ou mais dias para ver o gráfico de evolução.</span>'
      + '</div>';
  }

  var wcardHtml = S.profile ? buildWeightCard(S.profile) : '';

  el.innerHTML =
    '<div class="jn-card">'
    + '<div class="jn-hero">'
    +   '<div class="jn-hero-row">'
    +     '<div class="jn-hero-left">'
    +       '<div class="jn-hero-title">Jornada</div>'
    +       '<div class="jn-hero-sub">Clique em qualquer data para registrar peso, treino ou notas.</div>'
    +       '<div class="jn-chips">'
    +         '<div class="jn-chip streak"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 2s3 4 3 7a3 3 0 11-6 0c0-3 3-7 3-7z"/><path d="M8 14c-2 1-4 3-4 6a8 8 0 0016 0c0-3-2-5-4-6"/></svg> Sequência <span class="jn-chip-val">' + streak + (streak === 1 ? ' dia' : ' dias') + '</span></div>'
    +         '<div class="jn-chip"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 11l3 3 7-7"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h10"/></svg> Registros <span class="jn-chip-val">' + logged + '</span></div>'
    +         deltaChip
    +       '</div>'
    +     '</div>'
    +     '<button class="jn-cta" onclick="openDayEditor(\'' + todayKey() + '\')">'
    +       '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
    +       'Registrar hoje'
    +     '</button>'
    +   '</div>'
    + '</div>'
    + '<div class="jn-body">'
    +   '<div class="jn-cal-head">'
    +     '<div class="jn-month">' + monthLabel + '</div>'
    +     '<div class="jn-nav-btns">'
    +       '<button class="jn-nav-btn today-btn" onclick="journeyToday()">Hoje</button>'
    +       '<button class="jn-nav-btn" onclick="journeyMonth(-1)" title="Mês anterior"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg></button>'
    +       '<button class="jn-nav-btn" onclick="journeyMonth(1)" title="Próximo mês"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg></button>'
    +     '</div>'
    +   '</div>'
    +   '<div class="jn-dow"><span>dom</span><span>seg</span><span>ter</span><span>qua</span><span>qui</span><span>sex</span><span>sáb</span></div>'
    +   '<div class="jn-grid">' + cells + '</div>'
    +   '<div class="jn-legend">'
    +     '<div class="jn-legend-item"><span class="jn-legend-dot" style="background:#10B981"></span>No alvo</div>'
    +     '<div class="jn-legend-item"><span class="jn-legend-dot" style="background:#F59E0B"></span>Próximo</div>'
    +     '<div class="jn-legend-item"><span class="jn-legend-dot" style="background:#EF4444"></span>Longe</div>'
    +     '<div class="jn-legend-item"><span class="jn-legend-dot" style="background:#2563EB"></span>Peso registrado</div>'
    +   '</div>'
    + '</div>'
    + (wcardHtml ? '<div class="jn-weight-wrap">' + wcardHtml + trendHtml + '</div>' : '<div class="jn-weight-wrap">' + trendHtml + '</div>')
    + '</div>';
}

function journeyMonth(delta) {
  if (!S.viewMonth) S.viewMonth = new Date();
  S.viewMonth = new Date(S.viewMonth.getFullYear(), S.viewMonth.getMonth() + delta, 1);
  renderJourney();
}
function journeyToday() {
  var t = new Date();
  S.viewMonth = new Date(t.getFullYear(), t.getMonth(), 1);
  renderJourney();
}

// ── Day editor popover
function openDayEditor(key) {
  S.editingDay = key;
  var entry = S.history[key] || {};
  var ov   = document.getElementById('jnEditorOverlay');
  var ed   = document.getElementById('jnEditor');
  var dlbl = document.getElementById('jnEditorDate');
  var wInp = document.getElementById('jnEditW');
  var nInp = document.getElementById('jnEditNote');
  var kInf = document.getElementById('jnEditKcal');
  if (!ov || !ed) return;

  var d = parseKey(key);
  dlbl.textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  wInp.value = entry.weight || '';
  nInp.value = entry.note || '';

  var workout = entry.workout || '';
  Array.prototype.forEach.call(document.querySelectorAll('#jnEditWorkout button'), function(b) {
    b.classList.toggle('active', b.getAttribute('data-v') === workout);
  });

  if (kInf) {
    if (entry.kcal) {
      var m = S.profile ? macroTargets(S.profile) : null;
      var pctTxt = m ? ' · ' + Math.round((entry.kcal / m.kcal) * 100) + '% da meta' : '';
      kInf.innerHTML = '<strong>' + fmtInt(entry.kcal) + ' kcal</strong>' + pctTxt + (entry.auto ? ' <em>(auto)</em>' : '');
      kInf.classList.add('has');
    } else {
      kInf.innerHTML = 'Sem calorias registradas neste dia';
      kInf.classList.remove('has');
    }
  }

  ov.classList.add('show');
  ed.classList.add('show');
}
function closeDayEditor() {
  var ov = document.getElementById('jnEditorOverlay');
  var ed = document.getElementById('jnEditor');
  if (ov) ov.classList.remove('show');
  if (ed) ed.classList.remove('show');
  S.editingDay = null;
}
function saveDayEntry() {
  var key = S.editingDay;
  if (!key) return;
  var entry = S.history[key] || {};
  var w = +document.getElementById('jnEditW').value;
  var n = document.getElementById('jnEditNote').value.trim();
  var active = document.querySelector('#jnEditWorkout button.active');
  var workout = active ? (active.getAttribute('data-v') || '') : '';

  if (w > 0) entry.weight = w; else delete entry.weight;
  if (n)     entry.note   = n; else delete entry.note;
  if (workout) entry.workout = workout; else delete entry.workout;

  if (!entry.weight && !entry.note && !entry.workout && !entry.kcal) {
    delete S.history[key];
  } else {
    S.history[key] = entry;
  }
  storeHistory();
  closeDayEditor();
  renderJourney();
  toast('Dia salvo');
}
function deleteDayEntry() {
  var key = S.editingDay;
  if (!key) return;
  if (!confirm('Apagar registro deste dia?')) return;
  delete S.history[key];
  storeHistory();
  closeDayEditor();
  renderJourney();
  toast('Dia apagado');
}
function bindJourneyHandlers() {
  var ov = document.getElementById('jnEditorOverlay'); if (ov) ov.onclick = closeDayEditor;
  var cl = document.getElementById('jnEditorClose');   if (cl) cl.onclick = closeDayEditor;
  var sv = document.getElementById('jnSaveBtn');       if (sv) sv.onclick = saveDayEntry;
  var dl = document.getElementById('jnDelBtn');        if (dl) dl.onclick = deleteDayEntry;
  var chips = document.querySelectorAll('#jnEditWorkout button');
  Array.prototype.forEach.call(chips, function(b) {
    b.onclick = function() {
      var was = b.classList.contains('active');
      Array.prototype.forEach.call(chips, function(x) { x.classList.remove('active'); });
      if (!was) b.classList.add('active');
    };
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && S.editingDay) closeDayEditor();
  });
}

// ════════════════════════════════════════════════════════════
//  TOP-LEVEL REFRESH
// ════════════════════════════════════════════════════════════
function refreshTable() {
  renderNutriTable();
  renderTicker();
  renderInsights();
  autoSnapshotToday();
  renderJourney();
}
function refreshAll() {
  updateProfileBtn();
  refreshTable();
  renderCalcCards();
}
function updateProfileBtn() {
  var lbl = document.getElementById('profileBtnLabel');
  if (!lbl) return;
  if (!S.profile) { lbl.textContent = 'Meu perfil'; return; }
  lbl.textContent = (S.profile.weight || 0) + 'kg · ' + (S.profile.height || 0) + 'cm';
}

// ════════════════════════════════════════════════════════════
//  TOAST
// ════════════════════════════════════════════════════════════
function toast(msg) {
  var dock = document.getElementById('toastDock');
  if (!dock) return;
  var el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  dock.appendChild(el);
  setTimeout(function() {
    el.style.transition = 'opacity .3s'; el.style.opacity = '0';
    setTimeout(function() { el.remove(); }, 300);
  }, 2400);
}

// ════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', function() {
  fetch('foods.json')
    .then(function(r) { return r.json(); })
    .then(function(data) {
      LOCAL_FOODS = data;
      loadProfile();
      loadTable();
      loadHistory();

      bindProfileToggles();
      bindJourneyHandlers();

      // Detail panel handlers
      var dc = document.getElementById('detailClose');   if (dc) dc.onclick = closeDetail;
      var ov = document.getElementById('overlay');       if (ov) ov.onclick = closeDetail;
      var addBtn = document.getElementById('detailAddBtn'); if (addBtn) addBtn.onclick = function() {
        if (S.currentProduct) { addToTable(S.currentProduct.code); closeDetail(); }
      };
      // Profile panel handlers
      var pb  = document.getElementById('profileBtn');       if (pb) pb.onclick = openProfile;
      var pc  = document.getElementById('profileClose');     if (pc) pc.onclick = closeProfile;
      var po  = document.getElementById('profileOverlay');   if (po) po.onclick = closeProfile;
      var ps  = document.getElementById('profileSave');      if (ps) ps.onclick = saveProfile;

      refreshAll();
    })
    .catch(function(err) { console.error('Erro ao carregar foods.json:', err); });
});
