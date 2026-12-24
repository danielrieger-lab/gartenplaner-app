/** Pflanzenkatalog. Quellen: PLANT_SOURCES hier und COMPANION_SOURCES in companions.ts. */

/** 1 = gering, 2 = mittel, 3 = hoch. */
export type Level = 1 | 2 | 3;
export type Site = 'S' | 'SH' | 'H';

/** Eine Angabe; estimated heißt: üblicher Erfahrungswert, nicht in den Quellen belegt. */
export interface Need<T> {
  value: T;
  estimated: boolean;
}

/** Abstände in cm; plant 0 heißt: in der Reihe dicht säen. */
export interface Spacing {
  row: number;
  plant: number;
}

export interface Plant {
  id: string;
  name: string;
  family: string;
  color: string;
  site: Need<Site>;
  water: Need<Level>;
  /** Nährstoffbedarf: 1 Schwachzehrer, 2 Mittelzehrer, 3 Starkzehrer. */
  feed: Need<Level>;
  spacing: Need<Spacing>;
  /** Mehrjährige Pflanzen bleiben beim Jahreswechsel im Beet. */
  perennial?: boolean;
}

export const PLANT_SOURCES = [
  {
    name: 'Bayerische Gartenakademie (LWG), Sä- und Pflanztermine: Reihen- und Pflanzabstände',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/sae_und_pflanztermine.pdf',
  },
  {
    name: 'Bayerische Gartenakademie (LWG), Merkblatt 2111 Fruchtfolge (2016): Abstände',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2111-2016.pdf',
  },
  {
    name: '„Natur im Garten“ Tirol, Broschüre Gemüsegarten: Wasser- und Nährstoffbedarf',
    url: 'https://innsbruck.gv.at/_asset/f5014202-d6f1-4f0b-b7ef-bb823fb3181a',
  },
  {
    name: 'ÖBV, Pflanzen für das Kräuterbeet (2026): Standort, Wasserbedarf',
    url: 'https://www.oebv.at/internal/b145fbad-168e-4fd1-9a8d-1946d90259e4',
  },
  {
    name: '„Natur im Garten“ Burgenland, Fruchtfolge im Gemüsegarten (2022): Nährstoffbedarf',
    url: 'https://www.burgenland.at/fileadmin/user_upload/NiG_BGLD_Fruchtfolge_im_Gemuesegarten.pdf',
  },
  {
    name: 'Bayerische Gartenakademie (LWG), Bewässerung im Garten: Wasserbedarf',
    url: 'https://lwg.bayern.de/mam/cms06/gartenakademie/dateien/bewaesserung_bericht_4.pdf',
  },
  {
    name: 'Bayerische Gartenakademie (LWG), Merkblatt 2166 Kräuter (2016): Standort, Düngung',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/2166-2016.pdf',
  },
  {
    name: 'LWG, Gemüse und Kräuter: Standort, Abstände',
    url: 'https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/merkblatt_gemuese_in.pdf',
  },
  {
    name: 'LWG, Infoschrift 3163 Kulturheidelbeeren: Standort',
    url: 'https://www.lwg.bayern.de/mam/cms06/gartenakademie/dateien/3163-kulturheidelbeeren.pdf',
  },
  {
    name: 'Sächsische Gartenakademie, Wenig bekannte Gemüsearten: einzelne Arten',
    url: 'https://publikationen.sachsen.de/bdb/artikel/15264/documents/42652',
  },
];

function need<T>(text: string, convert: (value: string) => T): Need<T> {
  const estimated = text.startsWith('~');
  return { value: convert(estimated ? text.slice(1) : text), estimated };
}

/**
 * needs: "Standort Wasser Nährstoffe Reihenabstand x Pflanzabstand", z. B. "SH 2 ~3 25x20".
 * Eine Tilde kennzeichnet Erfahrungswerte.
 */
function p(
  id: string,
  name: string,
  family: string,
  color: string,
  needs: string,
  perennial = false,
): Plant {
  const [site, water, feed, spacing] = needs.split(' ');
  return {
    id,
    name,
    family,
    color,
    site: need(site, (v) => v as Site),
    water: need(water, (v) => Number(v) as Level),
    feed: need(feed, (v) => Number(v) as Level),
    spacing: need(spacing, (v) => {
      const [row, plant] = v.split('x').map(Number);
      return { row, plant };
    }),
    perennial,
  };
}

// prettier-ignore
export const PLANTS: Plant[] = [
  p('amarant', 'Amarant', 'Fuchsschwanzgewächse', '#E7BBD3', '~S ~1 ~2 ~40x25'),
  p('ananaskirsche', 'Ananaskirsche', 'Nachtschattengewächse', '#DFAEA4', '~S ~2 ~2 ~60x50'),
  p('anis', 'Anis', 'Doldenblütler', '#CEE7BB', '~S ~2 1 ~25x15'),
  p('aronia', 'Aronia (Apfelbeere)', 'Rosengewächse', '#DFA9A4', '~S ~2 ~1 ~200x150', true),
  p('artischocke', 'Artischocke', 'Korbblütler', '#B5C7B0', 'S ~3 ~3 100x100', true),
  p('asiasalat', 'Asia-Salat', 'Kreuzblütler', '#BEE3B0', '~SH ~2 ~2 15x3'),
  p('aubergine', 'Aubergine', 'Nachtschattengewächse', '#B9A0D6', 'S ~3 3 60x50'),
  p('baerlauch', 'Bärlauch', 'Lauchgewächse', '#98CC9A', 'H 3 ~1 25x25', true),
  p('baldrian', 'Baldrian', 'Geißblattgewächse', '#BBCAE7', '~SH ~3 ~2 ~40x35', true),
  p('barbarakraut', 'Barbarakraut', 'Kreuzblütler', '#DBE7BB', '~SH ~2 ~1 ~20x15'),
  p('basilikum', 'Basilikum', 'Lippenblütler', '#A9D18E', 'S 2 2 ~30x25'),
  p('beifuss', 'Beifuß', 'Korbblütler', '#E3E0B0', '~S ~1 1 ~60x50', true),
  p('beinwell', 'Beinwell', 'Raublattgewächse', '#BCBBE7', '~SH ~3 ~3 ~70x60', true),
  p('bergbohnenkraut', 'Bergbohnenkraut', 'Lippenblütler', '#A4DFAA', 'S 1 1 ~30x25', true),
  p('blumenkohl', 'Blumenkohl', 'Kreuzblütler', '#E9E4C8', 'S 3 3 50x50'),
  p('bockshornklee', 'Bockshornklee', 'Hülsenfrüchtler', '#CAE7BB', '~S ~1 1 ~25x10'),
  p('bohnenkraut', 'Bohnenkraut', 'Lippenblütler', '#B7CFA0', 'S 1 1 ~25x25'),
  p('borretsch', 'Borretsch', 'Raublattgewächse', '#A9BCE8', 'S ~2 1 ~40x30'),
  p('brokkoli', 'Brokkoli', 'Kreuzblütler', '#8FC48A', 'S 2 3 50x50'),
  p('brombeere', 'Brombeere', 'Rosengewächse', '#B79AC6', '~S ~2 ~2 ~200x150', true),
  p('brunnenkresse', 'Brunnenkresse', 'Kreuzblütler', '#C1E3B0', '~H ~3 ~1 ~15x15', true),
  p('buchweizen', 'Buchweizen (Gründünger)', 'Knöterichgewächse', '#E8D5C4', '~S ~1 ~1 ~15x0'),
  p('buschbohne', 'Buschbohne', 'Hülsenfrüchtler', '#B5D99C', 'S 1 1 40x6'),
  p('cardy', 'Cardy', 'Korbblütler', '#DFCEA4', '~S ~2 ~3 ~100x100', true),
  p('catalogna', 'Catalogna', 'Korbblütler', '#E7DBBB', '~S ~2 ~2 ~40x25'),
  p('chicoree', 'Chicorée', 'Korbblütler', '#DEE3B0', '~S ~2 ~2 ~35x10'),
  p('chinakohl', 'Chinakohl', 'Kreuzblütler', '#D6EBB8', '~SH ~2 2 40x35'),
  p('cranberry', 'Cranberry', 'Heidekrautgewächse', '#A4ACDF', '~S ~3 ~1 ~40x30', true),
  p('currykraut', 'Currykraut', 'Korbblütler', '#E1E3B0', '~S ~1 1 ~40x30', true),
  p('dahlie', 'Dahlie', 'Korbblütler', '#E3D1B0', '~S ~3 ~3 ~60x50'),
  p('dickebohne', 'Dicke Bohne', 'Hülsenfrüchtler', '#C3D6A0', 'S 1 ~1 ~50x10'),
  p('dill', 'Dill', 'Doldenblütler', '#C9DD9A', 'SH 2 1 ~25x15'),
  p('duftnessel', 'Duftnessel (Agastache)', 'Lippenblütler', '#B7E3B0', 'S 1 1 ~40x35', true),
  p('duftwicke', 'Duftwicke', 'Hülsenfrüchtler', '#C4DFA4', '~S ~3 ~2 ~30x15'),
  p('eberraute', 'Eberraute', 'Korbblütler', '#E7D8BB', 'S 1 1 ~50x50', true),
  p('eibisch', 'Echter Eibisch', 'Malvengewächse', '#E3B0D2', '~S ~2 1 ~60x50', true),
  p('eiskraut', 'Eiskraut', 'Eiskrautgewächse', '#DFCCA4', '~S ~2 ~2 35x15'),
  p('endivie', 'Endivie', 'Korbblütler', '#CFE8A2', '~SH ~2 2 30x30'),
  p('erbse', 'Erbse', 'Hülsenfrüchtler', '#A5DB8A', 'S 1 1 50x4'),
  p('erdbeere', 'Erdbeere', 'Rosengewächse', '#F2A7A7', '~S ~2 2 ~60x25', true),
  p('erdmandel', 'Erdmandel', 'Sauergräser', '#E3C1B0', '~S 1 ~2 50x50'),
  p('estragon', 'Estragon', 'Korbblütler', '#B0CDA0', 'S 1 1 ~40x40', true),
  p('etagenzwiebel', 'Etagenzwiebel', 'Lauchgewächse', '#DFC2A4', '~S ~2 ~2 ~30x20', true),
  p('feige', 'Feige', 'Maulbeergewächse', '#E7BBE4', '~S ~2 ~2 ~300x250', true),
  p('feldsalat', 'Feldsalat', 'Geißblattgewächse', '#9BCB8C', '~SH 2 1 10x5'),
  p('felsenbirne', 'Felsenbirne', 'Rosengewächse', '#DFADA4', '~SH ~2 ~1 ~250x250', true),
  p('fenchel', 'Fenchel', 'Doldenblütler', '#D5E6B5', 'S 2 2 40x25'),
  p('fetthenne', 'Hohe Fetthenne', 'Dickblattgewächse', '#DFD7A4', 'S 1 ~1 ~45x40', true),
  p('feuerbohne', 'Feuerbohne', 'Hülsenfrüchtler', '#D1E7BB', '~SH ~3 ~2 ~100x50'),
  p('flaschenkuerbis', 'Flaschenkürbis', 'Kürbisgewächse', '#E3BFB0', '~S ~3 ~3 ~150x100'),
  p('frauenmantel', 'Frauenmantel', 'Rosengewächse', '#E7BBCC', '~SH ~2 1 ~40x35', true),
  p('gartenmelde', 'Gartenmelde', 'Fuchsschwanzgewächse', '#E7BBCE', '~SH ~2 1 ~30x20'),
  p('gelbsenf', 'Gelbsenf (Gründünger)', 'Kreuzblütler', '#C9E3B0', '~S ~2 ~1 ~15x0'),
  p('goji', 'Goji-Beere', 'Nachtschattengewächse', '#E3BFB0', '~S ~1 ~1 ~200x150', true),
  p('goldmohn', 'Kalifornischer Mohn', 'Mohngewächse', '#E3C2B0', '~S ~1 1 ~25x15'),
  p('gruenkohl', 'Grünkohl', 'Kreuzblütler', '#7FB58A', '~SH ~2 3 50x50'),
  p('gurke', 'Gurke', 'Kürbisgewächse', '#9FD3A0', 'S 3 3 60x30'),
  p('guterheinrich', 'Guter Heinrich', 'Fuchsschwanzgewächse', '#DFA4D4', '~SH ~2 ~2 ~40x30', true),
  p('haferwurzel', 'Haferwurzel', 'Korbblütler', '#E4E7BB', '~S 2 ~2 30x10'),
  p('heidelbeere', 'Heidelbeere', 'Heidekrautgewächse', '#A3B4E4', 'S ~3 ~1 ~200x150', true),
  p('himbeere', 'Himbeere', 'Rosengewächse', '#EBA0BC', '~SH ~2 ~2 ~150x40', true),
  p('holunder', 'Holunder', 'Moschuskrautgewächse', '#B8B0E3', '~SH ~2 ~2 ~300x300', true),
  p('inkagurke', 'Inkagurke', 'Kürbisgewächse', '#E7CDBB', '~S ~3 ~3 ~100x50'),
  p('inkarnatklee', 'Inkarnatklee (Gründünger)', 'Hülsenfrüchtler', '#BDDFA4', '~S ~2 ~1 ~15x0'),
  p('johannisbeere', 'Johannisbeere', 'Stachelbeergewächse', '#EE9A9A', '~SH ~2 ~2 ~150x120', true),
  p('johanniskraut', 'Johanniskraut', 'Johanniskrautgewächse', '#BCA4DF', '~S ~1 1 ~35x30', true),
  p('josta', 'Josta', 'Stachelbeergewächse', '#E7BBBD', '~SH ~2 ~2 ~200x180', true),
  p('jungferimgruenen', 'Jungfer im Grünen', 'Hahnenfußgewächse', '#BDBBE7', '~S ~1 1 ~20x15'),
  p('kamille', 'Kamille', 'Korbblütler', '#F3EBB0', '~S ~1 1 ~25x20'),
  p('kapuzinerkresse', 'Kapuzinerkresse', 'Kapuzinerkressengewächse', '#F7BE8A', '~SH ~2 1 ~40x30'),
  p('kartoffel', 'Kartoffel', 'Nachtschattengewächse', '#DCC59A', 'S 1 3 60x30'),
  p('kerbel', 'Kerbel', 'Doldenblütler', '#BFDDA4', 'SH ~2 1 ~15x10'),
  p('kichererbse', 'Kichererbse', 'Hülsenfrüchtler', '#C5E3B0', '~S ~1 ~1 ~35x15'),
  p('kiwibeere', 'Kiwibeere', 'Strahlengriffelgewächse', '#E7BBCB', '~S ~3 ~2 ~300x300', true),
  p('klatschmohn', 'Klatschmohn', 'Mohngewächse', '#DFA8A4', '~S ~1 1 ~25x15'),
  p('knoblauch', 'Knoblauch', 'Lauchgewächse', '#E8E0D4', 'S 1 2 ~20x10'),
  p('knollenziest', 'Knollenziest', 'Lippenblütler', '#B0E3C0', '~SH ~2 ~2 ~40x25', true),
  p('kohlrabi', 'Kohlrabi', 'Kreuzblütler', '#BFE0B0', '~SH 2 2 25x20'),
  p('koriander', 'Koriander', 'Doldenblütler', '#B3D794', 'S 2 1 ~20x15'),
  p('kornblume', 'Kornblume', 'Korbblütler', '#9DB2EC', '~S ~1 1 ~25x20'),
  p('kresse', 'Gartenkresse', 'Kreuzblütler', '#C2E29C', 'SH ~2 1 25x0'),
  p('kuemmel', 'Kümmel', 'Doldenblütler', '#CFDDB0', '~S ~2 1 ~30x15'),
  p('kuerbis', 'Kürbis', 'Kürbisgewächse', '#F4B26E', 'S 3 3 100x100'),
  p('lauch', 'Lauch', 'Lauchgewächse', '#BEDDB4', '~SH 2 2 30x15'),
  p('lavendel', 'Lavendel', 'Lippenblütler', '#C3B2E2', 'S 1 1 ~40x30', true),
  p('liebstoeckel', 'Liebstöckel', 'Doldenblütler', '#9FC48C', 'SH ~2 ~2 ~80x80', true),
  p('limabohne', 'Limabohne', 'Hülsenfrüchtler', '#B1DFA4', '~S ~2 ~1 50x25'),
  p('linse', 'Linse', 'Hülsenfrüchtler', '#C1E7BB', '~S ~1 ~1 ~20x5'),
  p('loeffelkraut', 'Löffelkraut', 'Kreuzblütler', '#BEDFA4', '~SH 2 ~1 ~20x10'),
  p('loewenmaeulchen', 'Löwenmäulchen', 'Wegerichgewächse', '#E7D3BB', '~S ~2 1 ~25x20'),
  p('loewenzahn', 'Löwenzahn', 'Korbblütler', '#DFCFA4', '~S ~2 ~1 ~25x20', true),
  p('lupine', 'Lupine (Gründünger)', 'Hülsenfrüchtler', '#B0E3B2', '~S ~1 ~1 ~25x10'),
  p('luzerne', 'Luzerne (Gründünger)', 'Hülsenfrüchtler', '#D2E7BB', '~S ~1 ~1 ~15x0', true),
  p('maedchenauge', 'Mädchenauge', 'Korbblütler', '#DFDAA4', '~S ~2 1 ~30x25'),
  p('maibeere', 'Maibeere (Honigbeere)', 'Geißblattgewächse', '#A4CBDF', '~S ~2 ~1 ~200x150', true),
  p('mais', 'Mais', 'Süßgräser', '#F5DC80', 'S 3 3 45x45'),
  p('majoran', 'Majoran', 'Lippenblütler', '#B4C9A2', 'S 1 1 ~20x20'),
  p('malabarspinat', 'Malabarspinat', 'Basellgewächse', '#E3DEB0', 'S ~3 ~2 40x20'),
  p('malve', 'Wilde Malve', 'Malvengewächse', '#E7BBD3', '~S ~2 1 ~40x30'),
  p('mangold', 'Mangold', 'Fuchsschwanzgewächse', '#D9A7B0', '~SH 2 2 30x30'),
  p('meerkohl', 'Meerkohl', 'Kreuzblütler', '#C9DFA4', '~S ~2 ~2 ~60x60', true),
  p('meerrettich', 'Meerrettich', 'Kreuzblütler', '#E4E6CE', '~SH ~2 ~3 ~60x40', true),
  p('melone', 'Melone', 'Kürbisgewächse', '#F3C98B', 'S ~3 ~3 ~100x60'),
  p('minigurke', 'Mexikanische Minigurke', 'Kürbisgewächse', '#DFCDA4', '~S ~2 ~2 ~80x30'),
  p('minze', 'Minze', 'Lippenblütler', '#A3DCC0', 'SH 3 1 ~40x30', true),
  p('moehre', 'Möhre', 'Doldenblütler', '#F6B27A', 'S 2 2 25x2'),
  p('mungbohne', 'Mungbohne', 'Hülsenfrüchtler', '#C9E7BB', '~S ~2 ~1 ~40x10'),
  p('mutterkraut', 'Mutterkraut', 'Korbblütler', '#DFD9A4', '~S ~2 1 ~30x30', true),
  p('nachtkerze', 'Nachtkerze', 'Nachtkerzengewächse', '#B0E3C3', '~S ~1 1 25x15'),
  p('neuseelandspinat', 'Neuseeländer Spinat', 'Eiskrautgewächse', '#93C7A6', '~SH ~2 3 80x50'),
  p('oca', 'Oca (Knolliger Sauerklee)', 'Sauerkleegewächse', '#DFAAA4', '~S ~2 ~2 ~50x40'),
  p('oelrettich', 'Ölrettich (Gründünger)', 'Kreuzblütler', '#C4E7BB', '~S ~2 ~1 ~15x0'),
  p('okra', 'Okra', 'Malvengewächse', '#E3B0DA', '~S ~2 ~2 ~60x40'),
  p('oregano', 'Oregano', 'Lippenblütler', '#AEC698', 'S 1 1 ~30x25', true),
  p('pakchoi', 'Pak Choi', 'Kreuzblütler', '#B9DDA6', '~SH ~2 ~2 30x20'),
  p('palmkohl', 'Palmkohl', 'Kreuzblütler', '#ACDFA4', '~SH ~2 3 ~50x50'),
  p('paprika', 'Paprika / Chili', 'Nachtschattengewächse', '#F19A86', 'S 3 3 60x40'),
  p('pastinake', 'Pastinake', 'Doldenblütler', '#EFE2BC', 'S 1 2 40x10'),
  p('patisson', 'Patisson', 'Kürbisgewächse', '#E3CBB0', '~S 2 ~3 100x50'),
  p('perlzwiebel', 'Perlzwiebel', 'Lauchgewächse', '#E3D8B0', '~S ~1 ~2 ~20x5'),
  p('petersilie', 'Petersilie', 'Doldenblütler', '#A6D08C', 'SH 2 2 ~20x10'),
  p('phacelia', 'Phacelia (Gründünger)', 'Raublattgewächse', '#BDB4EA', '~SH ~1 1 ~20x0'),
  p('phlox', 'Phlox', 'Sperrkrautgewächse', '#E7BBBD', '~S 3 ~2 ~50x40', true),
  p('physalis', 'Andenbeere (Physalis)', 'Nachtschattengewächse', '#F7CF72', 'S 2 ~2 60x50'),
  p('preiselbeere', 'Preiselbeere', 'Heidekrautgewächse', '#BBCDE7', '~SH ~2 ~1 ~30x25', true),
  p('quinoa', 'Quinoa', 'Fuchsschwanzgewächse', '#DFA4B4', '~S ~1 ~2 ~40x15'),
  p('radicchio', 'Radicchio', 'Korbblütler', '#D491A2', '~SH 2 2 30x30'),
  p('radieschen', 'Radieschen', 'Kreuzblütler', '#F0A9BD', '~SH 2 2 15x4'),
  p('rettich', 'Rettich', 'Kreuzblütler', '#E6DDE6', '~SH 2 1 20x15'),
  p('rhabarber', 'Rhabarber', 'Knöterichgewächse', '#E3A6A0', '~SH ~3 ~3 ~100x100', true),
  p('ringelblume', 'Ringelblume', 'Korbblütler', '#F9C876', '~SH ~2 1 ~30x25'),
  p('roemischekamille', 'Römische Kamille', 'Korbblütler', '#E3D0B0', '~S ~2 1 ~25x25', true),
  p('romanesco', 'Romanesco', 'Kreuzblütler', '#CDE7BB', '~S ~3 3 ~50x50'),
  p('rosenkohl', 'Rosenkohl', 'Kreuzblütler', '#9CCB8F', 'S 2 3 60x60'),
  p('rosmarin', 'Rosmarin', 'Lippenblütler', '#A8BFAE', 'S 1 1 ~50x50', true),
  p('rotebete', 'Rote Bete', 'Fuchsschwanzgewächse', '#CE93AA', '~SH 2 2 25x8'),
  p('rucola', 'Rucola', 'Kreuzblütler', '#A2CB86', 'SH 2 2 15x10'),
  p('saatwicke', 'Saatwicke (Gründünger)', 'Hülsenfrüchtler', '#B7E3B0', '~S ~2 ~1 ~15x0'),
  p('salat', 'Salat', 'Korbblütler', '#BDE59B', '~SH 2 1 25x25'),
  p('salbei', 'Salbei', 'Lippenblütler', '#BCCBB4', 'S 1 1 ~40x40', true),
  p('sanddorn', 'Sanddorn', 'Ölweidengewächse', '#A4A8DF', '~S ~1 ~1 ~250x200', true),
  p('sauerampfer', 'Sauerampfer', 'Knöterichgewächse', '#A9D089', 'S ~2 ~2 ~30x25', true),
  p('schafgarbe', 'Schafgarbe', 'Korbblütler', '#E3DAB0', 'S 1 1 ~35x30', true),
  p('schalotte', 'Schalotte', 'Lauchgewächse', '#DDB6A8', 'S 1 2 30x15'),
  p('schmuckkoerbchen', 'Schmuckkörbchen (Cosmea)', 'Korbblütler', '#E7DCBB', '~S ~2 1 ~40x30'),
  p('schnittknoblauch', 'Schnittknoblauch', 'Lauchgewächse', '#E7D0BB', '~S ~2 ~2 ~25x20', true),
  p('schnittlauch', 'Schnittlauch', 'Lauchgewächse', '#A6CFA2', 'S 2 2 ~25x20', true),
  p('schwarzkuemmel', 'Schwarzkümmel', 'Hahnenfußgewächse', '#CBB0E3', '~S ~1 1 ~25x15'),
  p('schwarzwurzel', 'Schwarzwurzel', 'Korbblütler', '#C9B8A4', 'S ~2 2 25x6'),
  p('sellerie', 'Sellerie', 'Doldenblütler', '#D3E2A8', '~SH 2 3 40x40'),
  p('shiso', 'Shiso (Perilla)', 'Lippenblütler', '#A4DFAE', '~SH ~2 1 ~30x30'),
  p('sojabohne', 'Sojabohne', 'Hülsenfrüchtler', '#A6DFA4', '~S ~2 ~1 ~40x8'),
  p('sommerportulak', 'Sommerportulak', 'Portulakgewächse', '#B0E3E0', 'S ~1 ~1 ~20x5'),
  p('sonnenblume', 'Sonnenblume', 'Korbblütler', '#F8D568', '~S ~3 2 ~50x40'),
  p('sonnenhut', 'Scheinsonnenhut (Echinacea)', 'Korbblütler', '#E3CBB0', 'S 2 ~2 ~40x35', true),
  p('spargel', 'Spargel', 'Spargelgewächse', '#DDE8C0', 'S ~2 ~3 ~120x35', true),
  p('spargelbohne', 'Spargelbohne', 'Hülsenfrüchtler', '#B0E3B3', '~S ~2 ~1 ~80x20'),
  p('spargelerbse', 'Spargelerbse', 'Hülsenfrüchtler', '#C3DFA4', '~S ~2 ~1 ~35x20'),
  p('speisechrysantheme', 'Speise-Chrysantheme', 'Korbblütler', '#E7E6BB', '~S ~2 1 ~25x15'),
  p('speiseruebe', 'Mairübe / Speiserübe', 'Kreuzblütler', '#E2C6DA', '~SH ~2 ~2 ~25x10'),
  p('spinat', 'Spinat', 'Fuchsschwanzgewächse', '#8CC59A', '~SH 2 1 20x10'),
  p('stachelbeere', 'Stachelbeere', 'Stachelbeergewächse', '#CFE09A', '~SH ~2 ~2 ~150x120', true),
  p('stangenbohne', 'Stangenbohne', 'Hülsenfrüchtler', '#9FCF93', 'S ~2 2 100x50'),
  p('stangensellerie', 'Stangensellerie', 'Doldenblütler', '#DFDAA4', '~SH 2 3 30x30'),
  p('steckruebe', 'Steckrübe', 'Kreuzblütler', '#EBCB98', '~SH ~2 ~2 ~40x30'),
  p('stevia', 'Stevia', 'Korbblütler', '#DFCBA4', '~S ~2 1 ~40x30'),
  p('stielmus', 'Stielmus (Rübstiel)', 'Kreuzblütler', '#CAE3B0', '~SH ~2 ~2 ~20x3'),
  p('stockrose', 'Stockrose', 'Malvengewächse', '#E3B0DB', '~S ~2 ~2 ~50x40', true),
  p('suesskartoffel', 'Süßkartoffel', 'Windengewächse', '#E9A98A', 'S ~2 ~2 ~80x40'),
  p('tagetes', 'Tagetes', 'Korbblütler', '#FBB562', '~S ~2 1 ~25x20'),
  p('taglilie', 'Taglilie', 'Affodillgewächse', '#DEE3B0', 'S 2 ~2 ~50x45', true),
  p('taybeere', 'Taybeere', 'Rosengewächse', '#E3B3B0', '~S ~2 ~2 ~200x150', true),
  p('teltowerruebchen', 'Teltower Rübchen', 'Kreuzblütler', '#C5E7BB', '~SH ~2 ~1 20x10'),
  p('thymian', 'Thymian', 'Lippenblütler', '#B9C9A0', 'S 1 1 ~25x20', true),
  p('tomate', 'Tomate', 'Nachtschattengewächse', '#F49A8C', 'S 3 3 80x50'),
  p('tomatillo', 'Tomatillo', 'Nachtschattengewächse', '#E7D3BB', '~S ~3 ~3 ~80x60'),
  p('topinambur', 'Topinambur', 'Korbblütler', '#EFD28C', '~SH ~2 ~2 ~70x40', true),
  p('walderdbeere', 'Walderdbeere', 'Rosengewächse', '#E7BBC9', '~SH ~2 ~1 ~30x25', true),
  p('waldmeister', 'Waldmeister', 'Rötegewächse', '#A4BCDF', '~H ~2 1 ~25x20', true),
  p('wassermelone', 'Wassermelone', 'Kürbisgewächse', '#E3D8B0', '~S ~3 ~3 ~150x80'),
  p('weinraute', 'Weinraute', 'Rautengewächse', '#BBE7DA', 'S 1 1 ~40x35', true),
  p('weintraube', 'Weintraube', 'Weinrebengewächse', '#D5B0E3', '~S ~1 ~2 ~200x150', true),
  p('weisskohl', 'Weißkohl / Rotkohl', 'Kreuzblütler', '#CBE3C3', 'S 2 3 50x50'),
  p('wermut', 'Wermut', 'Korbblütler', '#E3CDB0', 'S 1 1 ~60x60', true),
  p('wiesenknopf', 'Pimpinelle (Kleiner Wiesenknopf)', 'Rosengewächse', '#E3B0BD', 'S ~1 1 ~30x25', true),
  p('winterheckzwiebel', 'Winterheckzwiebel', 'Lauchgewächse', '#B4D8A8', '~SH ~2 ~2 ~25x15', true),
  p('winterportulak', 'Winterportulak (Postelein)', 'Quellkrautgewächse', '#BBC2E7', '~SH ~2 ~1 ~10x5'),
  p('winterroggen', 'Winterroggen (Gründünger)', 'Süßgräser', '#DEDFA4', '~S ~1 ~1 ~15x0'),
  p('wirsing', 'Wirsing', 'Kreuzblütler', '#A8D29A', 'S ~2 3 40x40'),
  p('wurzelpetersilie', 'Wurzelpetersilie', 'Doldenblütler', '#E9E1C6', 'S 1 2 ~30x5'),
  p('yacon', 'Yacon', 'Korbblütler', '#E7D6BB', '~S ~3 ~3 ~80x70'),
  p('ysop', 'Ysop', 'Lippenblütler', '#A4DFB5', 'S 1 1 ~35x30', true),
  p('zinnie', 'Zinnie', 'Korbblütler', '#DDDFA4', '~S ~2 1 ~30x25'),
  p('zitronengras', 'Zitronengras', 'Süßgräser', '#D4DFA4', '~S ~3 ~2 ~60x50'),
  p('zitronenmelisse', 'Zitronenmelisse', 'Lippenblütler', '#C4E3A0', 'SH ~2 1 ~40x30', true),
  p('zitronenverbene', 'Zitronenverbene', 'Eisenkrautgewächse', '#DBBBE7', '~S ~2 1 ~60x50', true),
  p('zucchini', 'Zucchini', 'Kürbisgewächse', '#B4D77F', 'S 3 3 80x80'),
  p('zuckerhut', 'Zuckerhut', 'Korbblütler', '#D8ECB0', '~SH 2 2 40x30'),
  p('zuckerwurzel', 'Zuckerwurzel', 'Doldenblütler', '#D9DFA4', '~SH ~2 ~2 30x12'),
  p('zwiebel', 'Zwiebel', 'Lauchgewächse', '#E5C9A0', 'S 1 2 25x5'),
];

const byId = new Map(PLANTS.map((plant) => [plant.id, plant]));

export function plantById(id: string): Plant {
  return byId.get(id) ?? p(id, id, 'Unbekannt', '#CFE3C0', '~S ~2 ~2 ~30x30');
}

const SITE_TEXT: Record<Site, string> = {
  S: 'sonnig',
  SH: 'sonnig bis halbschattig',
  H: 'halbschattig',
};
const WATER_TEXT = { 1: 'wenig Wasser', 2: 'mäßig Wasser', 3: 'viel Wasser' };
const FEED_TEXT = { 1: 'Schwachzehrer', 2: 'Mittelzehrer', 3: 'Starkzehrer' };

/** Kurzbeschreibung der Ansprüche; "ca." steht vor Erfahrungswerten. */
export function needsText({ site, water, feed }: Plant): string {
  const show = (text: string, estimated: boolean) => (estimated ? `ca. ${text}` : text);
  return [
    show(FEED_TEXT[feed.value], feed.estimated),
    show(SITE_TEXT[site.value], site.estimated),
    show(WATER_TEXT[water.value], water.estimated),
  ].join(' · ');
}

export function spacingText({ spacing: { value, estimated } }: Plant): string {
  const about = estimated ? 'ca. ' : '';
  const plants = value.plant ? `Pflanzen ${about}${value.plant} cm` : 'dicht säen';
  return `Reihen ${about}${value.row} cm, ${plants}`;
}
