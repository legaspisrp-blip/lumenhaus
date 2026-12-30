export const FINISHES = ['Brass', 'Graphite', 'Chalk'] as const;
export type Finish = (typeof FINISHES)[number];
export type Sku = 'halo' | 'corona' | 'arc' | 'drop' | 'dune' | 'pebble';
export type ProductInfo = { sku: Sku; name: string; price: number; line: string; about: string; specs: [string, string][]; service: 'design' | 'installation'; next: string };

/** Prices here are for display. The database sets the price charged. */
export const PRODUCTS: ProductInfo[] = [
  { sku: 'corona', name: 'Corona Chandelier', price: 148000, line: 'Two rings and twelve small globes over a long table.',
    about: 'Twelve opal globes sit on two brass rings, so the light arrives from every side and faces across the table stay soft. Each ring dims on its own. Hang it low for dinner or pull it up when the table is cleared.',
    specs: [['Size', '90 cm across, up to 2.4 m drop'], ['Light', '3,600 lumens, 1800 to 3000 K'], ['Weight', '14 kg, needs a fixed ceiling hook'], ['Repair', 'Every globe unscrews and is sold on its own']], service: 'installation', next: 'A chandelier needs a proper ceiling fixing. Our electricians can hang it for you.' },
  { sku: 'arc', name: 'Arc Floor Lamp', price: 62000, line: 'Reaches over the sofa without a hole in the ceiling.',
    about: 'A single curve carries the shade out over a sofa or a table, with the weight kept low in the base. The dome throws light down and hides the bulb from anyone sitting under it.',
    specs: [['Size', '195 cm tall, reaches 110 cm'], ['Light', '1,400 lumens, 1800 to 3000 K'], ['Control', 'Foot dimmer, or your smart home app'], ['Repair', 'Shade, dimmer and light source all come apart']], service: 'design', next: 'Not sure where it should stand? A designer can plan the room around it.' },
  { sku: 'halo', name: 'Halo Lamp', price: 39000, line: 'A ring of light you can look straight at.',
    about: 'A ring of light you can look straight at. The glow comes from behind a frosted channel, so there is no glare and no visible bulb, and it warms from daylight to candle as you turn it down.',
    specs: [['Size', '62 cm tall, 30 cm ring'], ['Light', '900 lumens, 1800 to 4000 K'], ['Control', 'Turn the base, or use your smart home app'], ['Repair', 'The light ring lifts out and can be replaced']], service: 'design', next: 'A designer can visit and plan the rest of the lighting around it.' },
  { sku: 'drop', name: 'Drop Pendant', price: 32000, line: 'Blown opal glass for a kitchen counter or a small table.',
    about: 'One piece of blown opal glass under a metal cap. It lights the table below and leaves enough glow above to keep the ceiling from going black. Good alone, better in a row of three.',
    specs: [['Size', '26 cm wide, up to 2 m drop'], ['Light', '1,100 lumens, 1800 to 3000 K'], ['Control', 'Works with most wall dimmers'], ['Repair', 'The glass and the light source are sold separately']], service: 'installation', next: 'Our electricians can add the ceiling point and hang it at the right height.' },
  { sku: 'dune', name: 'Dune Wall Light', price: 24000, line: 'Washes a wall with light from behind a plain disc.',
    about: 'The light source hides behind the disc, so all you see is the wall glowing around it. Use a pair in a hallway, or one beside a bed where a table lamp would be in the way.',
    specs: [['Size', '28 cm across, 6 cm deep'], ['Light', '650 lumens, 1800 to 3000 K'], ['Control', 'Works with most wall dimmers'], ['Repair', 'The disc lifts off to reach the light source']], service: 'installation', next: 'Our electricians can run the cable inside the wall and make it good.' },
  { sku: 'pebble', name: 'Pebble Portable Lamp', price: 14500, line: 'Take it to the bath, the balcony or the far end of the garden.',
    about: 'A small rechargeable lamp with no cable to trip over. One press turns it on, and holding the top dims it. It charges on its own tray, so it has somewhere to live.',
    specs: [['Size', '24 cm tall, 0.9 kg'], ['Light', '280 lumens, 1800 to 2700 K'], ['Battery', 'About 14 hours at half brightness'], ['Repair', 'Two screws open the base, and the battery swaps out']], service: 'design', next: 'A designer can plan the lights that stay put.' },
];
export const product = (sku: string | undefined) => PRODUCTS.find((p) => p.sku === sku);
export const pathOf = (sku: Sku) => (sku === 'halo' ? '/halo' : `/shop/${sku}`);
