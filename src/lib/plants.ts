/** Pflanzenkatalog und Mischkultur-Tabelle. Die Empfehlungen sind gängige Erfahrungswerte. */

export interface Plant {
  id: string;
  name: string;
  emoji: string;
  family: string;
  color: string;
  /** Mehrjährige Pflanzen bleiben beim Jahreswechsel im Beet. */
  perennial?: boolean;
}

const p = (
  id: string,
  name: string,
  emoji: string,
  family: string,
  color: string,
  perennial = false,
): Plant => ({ id, name, emoji, family, color, perennial });

export const PLANTS: Plant[] = [
  p('aubergine', 'Aubergine', '🍆', 'Nachtschattengewächse', '#B9A0D6'),
  p('basilikum', 'Basilikum', '🌿', 'Lippenblütler', '#A9D18E'),
  p('blumenkohl', 'Blumenkohl', '🥦', 'Kreuzblütler', '#E9E4C8'),
  p('bohnenkraut', 'Bohnenkraut', '🌿', 'Lippenblütler', '#B7CFA0'),
  p('borretsch', 'Borretsch', '🌸', 'Raublattgewächse', '#A9BCE8'),
  p('brokkoli', 'Brokkoli', '🥦', 'Kreuzblütler', '#8FC48A'),
  p('buschbohne', 'Buschbohne', '🫘', 'Hülsenfrüchtler', '#B5D99C'),
  p('dickebohne', 'Dicke Bohne', '🫘', 'Hülsenfrüchtler', '#C3D6A0'),
  p('dill', 'Dill', '🌿', 'Doldenblütler', '#C9DD9A'),
  p('erbse', 'Erbse', '🫛', 'Hülsenfrüchtler', '#A5DB8A'),
  p('erdbeere', 'Erdbeere', '🍓', 'Rosengewächse', '#F2A7A7', true),
  p('fenchel', 'Fenchel', '🌿', 'Doldenblütler', '#D5E6B5'),
  p('gruenkohl', 'Grünkohl', '🥬', 'Kreuzblütler', '#7FB58A'),
  p('gurke', 'Gurke', '🥒', 'Kürbisgewächse', '#9FD3A0'),
  p('himbeere', 'Himbeere', '🍇', 'Rosengewächse', '#EBA0BC', true),
  p('johannisbeere', 'Johannisbeere', '🍒', 'Stachelbeergewächse', '#EE9A9A', true),
  p('kamille', 'Kamille', '🌼', 'Korbblütler', '#F3EBB0'),
  p('kapuzinerkresse', 'Kapuzinerkresse', '🌺', 'Kapuzinerkressengewächse', '#F7BE8A'),
  p('kartoffel', 'Kartoffel', '🥔', 'Nachtschattengewächse', '#DCC59A'),
  p('knoblauch', 'Knoblauch', '🧄', 'Lauchgewächse', '#E8E0D4'),
  p('kohlrabi', 'Kohlrabi', '🥬', 'Kreuzblütler', '#BFE0B0'),
  p('kuerbis', 'Kürbis', '🎃', 'Kürbisgewächse', '#F4B26E'),
  p('lauch', 'Lauch', '🧅', 'Lauchgewächse', '#BEDDB4'),
  p('mais', 'Mais', '🌽', 'Süßgräser', '#F5DC80'),
  p('mangold', 'Mangold', '🥬', 'Fuchsschwanzgewächse', '#D9A7B0'),
  p('minze', 'Minze', '🌿', 'Lippenblütler', '#A3DCC0', true),
  p('moehre', 'Möhre', '🥕', 'Doldenblütler', '#F6B27A'),
  p('paprika', 'Paprika / Chili', '🌶️', 'Nachtschattengewächse', '#F19A86'),
  p('petersilie', 'Petersilie', '🌿', 'Doldenblütler', '#A6D08C'),
  p('radieschen', 'Radieschen', '🌱', 'Kreuzblütler', '#F0A9BD'),
  p('rettich', 'Rettich', '🌱', 'Kreuzblütler', '#E6DDE6'),
  p('rhabarber', 'Rhabarber', '🌱', 'Knöterichgewächse', '#E3A6A0', true),
  p('ringelblume', 'Ringelblume', '🌼', 'Korbblütler', '#F9C876'),
  p('rosenkohl', 'Rosenkohl', '🥬', 'Kreuzblütler', '#9CCB8F'),
  p('rosmarin', 'Rosmarin', '🌿', 'Lippenblütler', '#A8BFAE', true),
  p('rotebete', 'Rote Bete', '🟣', 'Fuchsschwanzgewächse', '#CE93AA'),
  p('salat', 'Salat', '🥬', 'Korbblütler', '#BDE59B'),
  p('salbei', 'Salbei', '🌿', 'Lippenblütler', '#BCCBB4', true),
  p('schnittlauch', 'Schnittlauch', '🌿', 'Lauchgewächse', '#A6CFA2', true),
  p('sellerie', 'Sellerie', '🥬', 'Doldenblütler', '#D3E2A8'),
  p('sonnenblume', 'Sonnenblume', '🌻', 'Korbblütler', '#F8D568'),
  p('spinat', 'Spinat', '🥬', 'Fuchsschwanzgewächse', '#8CC59A'),
  p('stachelbeere', 'Stachelbeere', '🍈', 'Stachelbeergewächse', '#CFE09A', true),
  p('stangenbohne', 'Stangenbohne', '🫘', 'Hülsenfrüchtler', '#9FCF93'),
  p('tagetes', 'Tagetes', '🌼', 'Korbblütler', '#FBB562'),
  p('thymian', 'Thymian', '🌿', 'Lippenblütler', '#B9C9A0', true),
  p('tomate', 'Tomate', '🍅', 'Nachtschattengewächse', '#F49A8C'),
  p('weisskohl', 'Weißkohl / Rotkohl', '🥬', 'Kreuzblütler', '#CBE3C3'),
  p('zucchini', 'Zucchini', '🥒', 'Kürbisgewächse', '#B4D77F'),
  p('zwiebel', 'Zwiebel', '🧅', 'Lauchgewächse', '#E5C9A0'),
];

const byId = new Map(PLANTS.map((plant) => [plant.id, plant]));

export function plantById(id: string): Plant {
  return (
    byId.get(id) ?? { id, name: id, emoji: '🌱', family: 'Unbekannt', color: '#CFE3C0' }
  );
}

const GROUPS: Record<string, string> = {
  KOHL: 'blumenkohl brokkoli gruenkohl rosenkohl weisskohl',
  BOHNEN: 'buschbohne stangenbohne',
  ZWIEBELN: 'knoblauch lauch zwiebel',
};

/** Jedes Paar muss nur in einer Richtung stehen; die Auswertung ist symmetrisch. */
export const GOOD: Record<string, string> = {
  tomate:
    'basilikum petersilie knoblauch zwiebel sellerie spinat salat moehre buschbohne lauch radieschen ringelblume tagetes kapuzinerkresse minze',
  gurke:
    'BOHNEN dill erbse fenchel weisskohl salat zwiebel knoblauch sellerie rotebete mais basilikum borretsch paprika sonnenblume',
  kartoffel: 'buschbohne dickebohne kohlrabi spinat mais kapuzinerkresse tagetes minze knoblauch',
  moehre:
    'ZWIEBELN erbse salat radieschen rettich dill schnittlauch mangold spinat rosmarin salbei paprika',
  zwiebel: 'erdbeere salat rotebete dill zucchini bohnenkraut kamille paprika petersilie',
  knoblauch: 'erdbeere rotebete himbeere',
  lauch: 'sellerie erdbeere salat kohlrabi kamille',
  BOHNEN: 'bohnenkraut KOHL kohlrabi salat sellerie radieschen rettich mais zucchini',
  buschbohne: 'rotebete erdbeere mangold aubergine rhabarber',
  stangenbohne: 'kuerbis spinat',
  dickebohne: 'dill salat spinat bohnenkraut',
  erbse: 'KOHL kohlrabi salat radieschen rettich fenchel dill mais zucchini spinat',
  KOHL: 'salat sellerie spinat rotebete dill mangold kamille ringelblume borretsch minze salbei thymian rhabarber',
  kohlrabi: 'salat radieschen rotebete sellerie spinat dill',
  salat: 'erdbeere radieschen rettich fenchel dill rotebete aubergine minze rhabarber borretsch',
  spinat: 'erdbeere radieschen rettich sellerie aubergine rhabarber',
  rotebete: 'dill zucchini',
  mangold: 'radieschen rettich',
  radieschen: 'petersilie kapuzinerkresse aubergine erdbeere',
  fenchel: 'salbei basilikum',
  paprika: 'basilikum tagetes',
  aubergine: 'basilikum',
  zucchini: 'basilikum mais kapuzinerkresse borretsch',
  kuerbis: 'mais kapuzinerkresse',
  erdbeere: 'schnittlauch borretsch ringelblume',
  himbeere: 'ringelblume',
};

export const BAD: Record<string, string> = {
  tomate: 'kartoffel gurke erbse fenchel',
  gurke: 'kartoffel radieschen rettich',
  kartoffel: 'kuerbis sellerie sonnenblume rotebete erbse paprika aubergine',
  moehre: 'rotebete minze',
  BOHNEN: 'ZWIEBELN erbse fenchel schnittlauch',
  dickebohne: 'ZWIEBELN',
  erbse: 'ZWIEBELN paprika schnittlauch',
  KOHL: 'knoblauch zwiebel erdbeere schnittlauch',
  kohlrabi: 'erdbeere',
  lauch: 'rotebete',
  salat: 'petersilie sellerie',
  spinat: 'rotebete mangold',
  rotebete: 'mais mangold',
  sellerie: 'mais',
  fenchel: 'paprika dill',
  paprika: 'aubergine',
  kuerbis: 'zucchini',
  kamille: 'minze',
};

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const expand = (list: string) => list.split(' ').flatMap((id) => (GROUPS[id] ?? id).split(' '));

export function expandPairs(table: Record<string, string>): Set<string> {
  const pairs = new Set<string>();
  for (const [from, list] of Object.entries(table)) {
    for (const a of expand(from)) for (const b of expand(list)) pairs.add(key(a, b));
  }
  return pairs;
}

const goodPairs = expandPairs(GOOD);
const badPairs = expandPairs(BAD);

export type Relation = 'good' | 'bad' | 'neutral';

export function relation(a: string, b: string): Relation {
  const k = key(a, b);
  return badPairs.has(k) ? 'bad' : goodPairs.has(k) ? 'good' : 'neutral';
}
