/**
 * Beetnachbarn, je Quelle getrennt erfasst. Widersprechen sich zwei Quellen (oder eine sich
 * selbst), gilt das Paar als strittig und zählt weder als gut noch als schlecht.
 */
export interface CompanionSource {
  name: string;
  url: string;
  good: Record<string, string>;
  bad: Record<string, string>;
}

const GROUPS: Record<string, string> = {
  KOHL: 'blumenkohl brokkoli gruenkohl palmkohl romanesco rosenkohl weisskohl wirsing',
  BOHNEN: 'buschbohne stangenbohne',
  ZWIEBEL: 'zwiebel schalotte',
  ZWIEBELGEWAECHSE: 'zwiebel schalotte knoblauch lauch',
  RADIES: 'radieschen rettich',
  ZICHORIEN: 'radicchio zuckerhut',
  // Die Quellen nennen nur „Sellerie“ und „Melonen“.
  sellerie: 'sellerie stangensellerie',
  melone: 'melone wassermelone',
};

/** Jedes Paar muss nur in einer Richtung stehen; die Auswertung ist symmetrisch. */
export const COMPANION_SOURCES: CompanionSource[] = [
  {
    name: 'BUND, Mischkultur: Gute und schlechte Nachbarn (2026)',
    url: 'https://www.bund.net/fileadmin/user_upload_bund/publikationen/naturnahes-gaertnern/Mischkultur-Gemuese-BUND.pdf',
    good: {
      buschbohne:
        'tomate sellerie speiseruebe rhabarber RADIES rotebete salat mangold gurke kohlrabi KOHL kartoffel',
      dill: 'ZWIEBEL spargel speiseruebe rotebete salat moehre gurke erbse',
      endivie: 'stangenbohne lauch KOHL fenchel',
      erbse: 'speiseruebe RADIES salat KOHL kohlrabi fenchel dill moehre',
      erdbeere: 'RADIES rotebete petersilie lauch knoblauch buschbohne salat ZWIEBEL spinat',
      fenchel: 'ZICHORIEN salbei salat gurke erbse endivie',
      gurke: 'ZWIEBEL stangenbohne sellerie rotebete salat KOHL knoblauch buschbohne dill fenchel',
      kamille: 'ZWIEBEL',
      kapuzinerkresse: 'stangenbohne RADIES',
      kartoffel: 'spinat minze meerrettich kohlrabi dill buschbohne',
      knoblauch: 'tomate rotebete gurke moehre erdbeere',
      KOHL: 'tomate stangenbohne spinat rhabarber sellerie buschbohne salat gurke RADIES mangold lauch erdbeere erbse endivie',
      kohlrabi:
        'tomate stangenbohne spinat spargel sellerie lauch kartoffel buschbohne erbse schwarzwurzel rotebete RADIES salat',
      salat:
        'ZWIEBEL ZICHORIEN tomate BOHNEN kohlrabi KOHL spargel schwarzwurzel speiseruebe rhabarber dill RADIES gurke fenchel erdbeere erbse minze mais lauch rotebete',
      kuerbis: 'BOHNEN mais kohlrabi erbse ZWIEBEL',
      lauch: 'tomate sellerie schwarzwurzel salat kohlrabi KOHL moehre endivie erdbeere',
      mais: 'salat kuerbis gurke melone kartoffel',
      mangold: 'speiseruebe RADIES KOHL moehre buschbohne',
      moehre: 'ZWIEBEL ZICHORIEN tomate schwarzwurzel erbse dill lauch knoblauch RADIES mangold',
      paprika: 'moehre ZWIEBEL lauch gurke erdbeere',
      petersilie: 'tomate RADIES erdbeere',
      minze: 'tomate salat moehre',
      RADIES:
        'tomate stangenbohne spinat salat petersilie mangold KOHL moehre kohlrabi kapuzinerkresse erdbeere erbse buschbohne',
      rhabarber: 'spinat salat KOHL buschbohne',
      rotebete: 'ZWIEBEL salat kohlrabi knoblauch gurke kartoffel erdbeere dill buschbohne',
      speiseruebe: 'tomate stangenbohne spinat salat mangold erbse dill buschbohne',
      schwarzwurzel: 'ZWIEBEL salat lauch kohlrabi moehre',
      sellerie: 'tomate stangenbohne spinat lauch salat kohlrabi KOHL gurke buschbohne',
      spinat: 'tomate stangenbohne sellerie speiseruebe rhabarber RADIES kohlrabi KOHL kartoffel erdbeere',
      stangenbohne:
        'zucchini ZICHORIEN spinat sellerie erbse speiseruebe RADIES salat kohlrabi KOHL kapuzinerkresse gurke endivie',
      tomate:
        'ZICHORIEN spinat sellerie speiseruebe RADIES salat minze petersilie mais kohlrabi KOHL knoblauch moehre buschbohne lauch',
      zucchini: 'ZWIEBEL stangenbohne',
      ZWIEBEL: 'zucchini schwarzwurzel rotebete dill gurke salat moehre kamille erdbeere',
    },
    bad: {
      buschbohne: 'ZWIEBELGEWAECHSE fenchel erbse',
      dill: 'fenchel estragon kuemmel koriander',
      endivie: 'tomate BOHNEN paprika kohlrabi',
      erbse: 'tomate stangenbohne lauch knoblauch kartoffel',
      erdbeere: 'KOHL kartoffel tomate himbeere',
      fenchel: 'BOHNEN tomate',
      gurke: 'RADIES',
      kamille: 'minze',
      kartoffel: 'tomate sellerie erbse rotebete KOHL',
      knoblauch: 'BOHNEN erbse KOHL',
      KOHL: 'KOHL ZWIEBEL knoblauch kartoffel',
      salat: 'petersilie',
      kuerbis: 'gurke tomate',
      lauch: 'BOHNEN erbse rotebete',
      mais: 'sellerie rotebete tomate',
      paprika: 'fenchel',
      rotebete: 'mais lauch kartoffel',
      sellerie: 'mais kartoffel',
      spinat: 'rotebete mangold',
      stangenbohne: 'ZWIEBELGEWAECHSE fenchel erbse',
      tomate: 'kartoffel fenchel erbse',
      ZWIEBEL: 'BOHNEN KOHL',
    },
  },
  {
    name: '„Natur im Garten“ Niederösterreich, Mischkultur (2023)',
    url: 'https://www.naturimgarten.at/files/content/files/mischkultur.pdf',
    good: {
      buschbohne: 'bohnenkraut endivie salat radieschen',
      stangenbohne: 'bohnenkraut',
      endivie: 'KOHL lauch BOHNEN moehre',
      erbse: 'salat fenchel moehre RADIES',
      gurke: 'fenchel kohlrabi mais petersilie rotebete dill salat sellerie',
      moehre: 'endivie erbse knoblauch ZWIEBEL lauch salat radieschen',
      kohlrabi: 'gurke radieschen rotebete salat sellerie spinat',
      KOHL: 'lauch rotebete sellerie spinat tomate',
      kuerbis: 'mais',
      tomate: 'sellerie knoblauch petersilie lauch mangold KOHL',
      lauch: 'endivie KOHL kohlrabi moehre sellerie tomate',
      radieschen: 'feldsalat mangold salat spinat',
      rotebete: 'BOHNEN kohlrabi KOHL ZWIEBEL',
      salat: 'fenchel gurke moehre radieschen ZWIEBEL dill',
      zucchini: 'rotebete tomate mais',
      ZWIEBEL: 'moehre dill rotebete',
      erdbeere: 'knoblauch',
      kartoffel: 'kuemmel',
    },
    bad: {
      buschbohne: 'erbse fenchel ZWIEBELGEWAECHSE',
      endivie: 'radicchio chicoree',
      erbse: 'BOHNEN ZWIEBEL kartoffel',
      gurke: 'RADIES tomate',
      moehre: 'petersilie sellerie',
      kohlrabi: 'KOHL',
      KOHL: 'KOHL ZWIEBEL',
      kuerbis: 'gurke',
      tomate: 'paprika aubergine gurke',
      lauch: 'BOHNEN erbse ZWIEBEL rotebete',
      radieschen: 'KOHL',
      rotebete: 'mangold spinat mais lauch',
      salat: 'petersilie sellerie',
      zucchini: 'gurke',
      ZWIEBEL: 'BOHNEN KOHL',
    },
  },
  {
    name: '„Natur im Garten“ Tirol, Broschüre Gemüsegarten',
    url: 'https://innsbruck.gv.at/_asset/f5014202-d6f1-4f0b-b7ef-bb823fb3181a',
    good: {
      weisskohl: 'rotebete',
      mais: 'kapuzinerkresse BOHNEN kuerbis',
      brokkoli: 'borretsch ringelblume kornblume',
      rosenkohl: 'ringelblume kornblume',
      tomate: 'basilikum tagetes',
      gurke: 'dill borretsch',
      chinakohl: 'kuemmel koriander',
      ZWIEBEL: 'moehre majoran',
      moehre: 'majoran lauch',
      mangold: 'radieschen kresse',
      radieschen: 'kresse salat spinat',
      knoblauch: 'paprika gurke moehre salat tomate erdbeere',
      kartoffel: 'kamille',
      sonnenblume: 'stangenbohne',
      pastinake: 'wurzelpetersilie dill',
      endivie: 'fenchel',
      kohlrabi: 'paprika',
      buschbohne: 'bohnenkraut',
      salat: 'kerbel',
      petersilie: 'rettich',
    },
    bad: {},
  },
  {
    name: 'Bayerische Gartenakademie (LWG), Merkblatt 2104 Mischkulturen (2020)',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2104-2020.pdf',
    good: { erbse: 'radieschen', mais: 'spinat' },
    // Rät ausdrücklich ab: Nährstoff- und Wasseransprüche passen nicht zusammen.
    bad: { moehre: 'ZWIEBEL' },
  },
  {
    name: 'ÖBV, Pflanzen für das Kräuterbeet (2026)',
    url: 'https://www.oebv.at/internal/b145fbad-168e-4fd1-9a8d-1946d90259e4',
    good: {},
    bad: {
      koriander: 'petersilie schnittlauch',
      petersilie: 'lavendel',
      rosmarin: 'schnittlauch',
      thymian: 'majoran',
    },
  },
];

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const expand = (list: string) => list.split(' ').flatMap((id) => (GROUPS[id] ?? id).split(' '));

function expandPairs(side: 'good' | 'bad'): Set<string> {
  const pairs = new Set<string>();
  for (const source of COMPANION_SOURCES) {
    for (const [from, list] of Object.entries(source[side])) {
      for (const a of expand(from)) for (const b of expand(list)) if (a !== b) pairs.add(key(a, b));
    }
  }
  return pairs;
}

export const GOOD_PAIRS = expandPairs('good');
export const BAD_PAIRS = expandPairs('bad');

export type Relation = 'good' | 'bad' | 'disputed' | 'neutral';

export function relation(a: string, b: string): Relation {
  const k = key(a, b);
  const good = GOOD_PAIRS.has(k);
  const bad = BAD_PAIRS.has(k);
  if (good && bad) return 'disputed';
  return good ? 'good' : bad ? 'bad' : 'neutral';
}
