// Dane fabryczne. inj: vp = pompa rozdzielaczowa, pd = pompowtryskiwacze, cr = common rail.
// boost: najwyższe seryjne ciśnienie bezwzględne [mbar], flow: przepływ sprężarki [kg/h], clutch: ile Nm trzyma seryjne sprzęgło.
const E = (id, name, car, inj, cyl, bore, stroke, cr, hp, hpRpm, nm, nmRpm, nmEnd, boost, flow, spool, clutch, rail) =>
  ({ id, name, car, inj, cyl, bore: bore / 1e3, stroke: stroke / 1e3, cr, hp, hpRpm, nm, nmRpm, nmEnd, boost, flow, spool, clutch, rail });
export const ENGINES = [
  E('ahf', '1.9 TDI 110', 'Golf IV, A3, Octavia (AHF, ASV)', 'vp', 4, 79.5, 95.5, 19.5, 110, 4150, 235, 1900, 2100, 1950, 560, 1650, 330),
  E('asz', '1.9 TDI 130', 'Golf IV, Fabia RS, Ibiza (ASZ)', 'pd', 4, 79.5, 95.5, 19, 131, 4000, 310, 1900, 2200, 2300, 640, 1700, 410),
  E('arl', '1.9 TDI 150', 'Golf IV GTI, Leon, Bora (ARL)', 'pd', 4, 79.5, 95.5, 18.5, 150, 4000, 320, 1900, 2500, 2450, 720, 1800, 430),
  E('m47', 'M47 136', 'BMW 320d E46, 520d E39 (M47D20)', 'vp', 4, 84, 88, 19, 136, 4000, 280, 1750, 2300, 2150, 660, 1700, 380),
  E('m47n', 'M47N 150', 'BMW 320d E46 po liftingu (M47TUD20)', 'cr', 4, 84, 90, 17, 150, 4000, 330, 2000, 2500, 2350, 730, 1800, 440, 1600),
  E('m57', 'M57 184', 'BMW 330d E46 (M57D30)', 'cr', 6, 84, 88, 18, 184, 4000, 390, 1750, 3000, 2150, 960, 1650, 540, 1350),
  E('m57n', 'M57N 218', 'BMW 530d E60 (M57TUD30)', 'cr', 6, 84, 90, 17, 218, 4000, 500, 2000, 2750, 2400, 1090, 1750, 650, 1600),
  E('m57top', 'M57N TOP 272', 'BMW 535d E60, biturbo (M57TUD30 TOP)', 'cr', 6, 84, 90, 16.5, 272, 4400, 560, 2000, 2250, 2850, 1420, 1450, 730, 1600),
  E('jtd', '1.9 JTD 115', 'Fiat Stilo, Alfa 147 (8V)', 'cr', 4, 82, 90.4, 18, 115, 4000, 280, 2000, 2300, 2200, 600, 1800, 370, 1400),
  E('jtd24', '2.4 JTDm 200', 'Alfa Romeo 159 (20V)', 'cr', 5, 82, 90.4, 17, 200, 4000, 400, 2000, 3200, 2500, 990, 1850, 540, 1600),
];
export const INJ = { vp: 'pompa rozdzielaczowa', pd: 'pompowtryskiwacze', cr: 'common rail' };
