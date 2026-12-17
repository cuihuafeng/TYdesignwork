const fs = require('fs');
const path = require('path');

const IMG_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const DEFAULTS = {
  logo1: [
    '未艾木作|静听木语，方知未艾',
    '“静听木语，方知未艾。”\n为「未艾木作」全屋定制打造品牌视觉时，我们不想只停留在冰冷的板材与工艺，而是想还原木头本身的生命力——它在山林间静默生长，最终在家里，陪人度过漫长岁月。'
  ],
  logo2: [
    '栖厘艺术木作|万物有序，栖心有厘',
    '栖厘，不仅是一个品牌名，更是一种生活态度。我们为品牌确立了核心关键词：内敛、稳重、现代东方、艺术美学。旨在为追求高品质生活的客户，打造兼具实用与审美的理想居所。'
  ],
  site1: [
    '上海物一设计|工地形象升级',
    '橄榄绿，沉淀出高端私宅的克制、秩序与专业底气；\n活力橙，注入工艺细节的聚焦感与新家的温暖活力。\n从“倾听生活，而非定式”的户外围挡，到横平竖直的走廊与入户门保护；从透明清晰的6S管理展板，到每一块精准落位的施工方正线与现场提示牌……我们把原本杂乱的施工现场，变成了让业主推门就安心的“信任展场”。'
  ]
};

function natCompare(a, b) {
  const pa = a.split(/(\d+)/);
  const pb = b.split(/(\d+)/);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const sa = pa[i] || '';
    const sb = pb[i] || '';
    if (sa === sb) continue;
    const na = /^\d+$/.test(sa);
    const nb = /^\d+$/.test(sb);
    if (na && nb) {
      const diff = Number(sa) - Number(sb);
      if (diff !== 0) return diff;
    } else {
      const la = sa.toLowerCase();
      const lb = sb.toLowerCase();
      if (la < lb) return -1;
      if (la > lb) return 1;
    }
  }
  return 0;
}

function readInfo(folderPath, folderName, cat) {
  const infoFile = path.join(folderPath, 'info.txt');
  if (fs.existsSync(infoFile) && fs.statSync(infoFile).isFile()) {
    const raw = fs.readFileSync(infoFile, 'utf8').replace(/^\uFEFF/, '');
    const lines = raw.split(/\r?\n/).map(l => l.trimEnd());
    while (lines.length && !lines[0].trim()) lines.shift();
    if (lines.length) {
      return [lines[0].trim(), lines.slice(1).join('\n').trim()];
    }
  }
  if (DEFAULTS[folderName]) return DEFAULTS[folderName];
  const prefix = cat === 'logo' ? 'Logo 设计案例' : '工地形象升级案例';
  return [`${prefix} · ${folderName}`, ''];
}

const orderMap = new Map();
const orderFile = path.join('images', 'order.txt');
if (fs.existsSync(orderFile) && fs.statSync(orderFile).isFile()) {
  const raw = fs.readFileSync(orderFile, 'utf8').replace(/^\uFEFF/, '');
  raw.split(/\r?\n/).forEach((line, idx) => {
    const key = line.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (key && !key.startsWith('#')) orderMap.set(key, idx);
  });
}

const projects = [];
for (const cat of ['logo', 'site']) {
  const catDir = path.join('images', cat);
  if (!fs.existsSync(catDir) || !fs.statSync(catDir).isDirectory()) continue;

  const subfolders = fs.readdirSync(catDir)
    .filter(d => !d.startsWith('.') && fs.statSync(path.join(catDir, d)).isDirectory())
    .sort(natCompare);

  for (const folder of subfolders) {
    const folderPath = path.join(catDir, folder);
    const files = fs.readdirSync(folderPath)
      .filter(f => !f.startsWith('.') && fs.statSync(path.join(folderPath, f)).isFile() && IMG_EXTS.has(path.extname(f).toLowerCase()))
      .sort(natCompare);

    if (!files.length) continue;

    let coverFile = files.find(f => {
      const stem = path.parse(f).name.toLowerCase();
      return stem.startsWith('cover') || stem.startsWith('封面');
    });
    let rest;
    if (coverFile) {
      rest = files.filter(f => f !== coverFile);
    } else {
      coverFile = files[0];
      rest = files.slice(1);
    }
    if (!rest.length) rest = [coverFile];

    const [title, desc] = readInfo(folderPath, folder, cat);
    const relKey = `${cat}/${folder}`;
    const base = `images/${relKey}`;
    projects.push({
      id: `${cat}-${folder}`,
      category: cat,
      title,
      desc,
      cover: `${base}/${coverFile}`,
      images: rest.map(f => `${base}/${f}`),
      _order: orderMap.has(relKey) ? orderMap.get(relKey) : Infinity,
      _key: relKey
    });
  }
}

projects.sort((a, b) => {
  if (a._order !== b._order) return a._order - b._order;
  return natCompare(a._key, b._key);
});

const output = projects.map(({ _order, _key, ...p }) => p);
fs.writeFileSync('projects-data.js', 'window.PROJECTS = ' + JSON.stringify(output, null, 2) + ';\n', 'utf8');
console.log(`Generated projects-data.js with ${output.length} projects.`);
