import { ProductItem } from '../types';
import imgIphoneOled from '../assets/images/gallery_iphone_oled_1797699529007.jpg';
import imgSamsungAmoled from '../assets/images/gallery_samsung_amoled_1797699531596.jpg';
import imgAndroidIncell from '../assets/images/gallery_android_incell_1797699529193.jpg';
import imgInfinixTecno from '../assets/images/gallery_infinix_tecno_1797699531465.jpg';
import imgCovers from '../assets/images/gallery_luxury_covers_1797699530379.jpg';
import imgSpeakers from '../assets/images/gallery_speakers_mics_1797699567510.jpg';
import imgChargers from '../assets/images/gallery_fast_chargers_1797699567956.jpg';
import imgEarbuds from '../assets/images/gallery_tws_earbuds_1797699569031.jpg';
import imgParts from '../assets/images/gallery_repair_tools_1797699569214.jpg';

export const IMAGE_ASSETS = {
  hero: imgIphoneOled,
  iphoneOled: imgIphoneOled,
  samsungAmoled: imgSamsungAmoled,
  androidIncell: imgAndroidIncell,
  infinixTecno: imgInfinixTecno,
  covers: imgCovers,
  speakers: imgSpeakers,
  chargers: imgChargers,
  earbuds: imgEarbuds,
  parts: imgParts,
  // Legacy alias kept so any Firestore overrides still resolve cleanly
  panels: imgIphoneOled,
} as const;

const LEGACY_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/gallery_iphone_oled_1797699529007.jpg': imgIphoneOled,
  '/src/assets/images/gallery_samsung_amoled_1797699531596.jpg': imgSamsungAmoled,
  '/src/assets/images/gallery_android_incell_1797699529193.jpg': imgAndroidIncell,
  '/src/assets/images/gallery_infinix_tecno_1797699531465.jpg': imgInfinixTecno,
  '/src/assets/images/gallery_luxury_covers_1797699530379.jpg': imgCovers,
  '/src/assets/images/gallery_speakers_mics_1797699567510.jpg': imgSpeakers,
  '/src/assets/images/gallery_fast_chargers_1797699567956.jpg': imgChargers,
  '/src/assets/images/gallery_tws_earbuds_1797699569031.jpg': imgEarbuds,
  '/src/assets/images/gallery_repair_tools_1797699569214.jpg': imgParts,
};

export function resolveProductImage(url?: string): string {
  const cleaned = typeof url === 'string' ? url.trim() : '';
  if (!cleaned) return '';
  return LEGACY_IMAGE_MAP[cleaned] || cleaned;
}

function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function getPanelImageForBrand(brand: string, panelType: string): string {
  const b = brand.toLowerCase();
  const pt = panelType.toLowerCase();
  if (b === 'iphone') return IMAGE_ASSETS.iphoneOled;
  if (b === 'samsung') return IMAGE_ASSETS.samsungAmoled;
  if (b === 'vivo' || b === 'oppo' || b === 'xiaomi' || b === 'google' || b === 'huawei') {
    return pt.includes('oled') ? IMAGE_ASSETS.samsungAmoled : IMAGE_ASSETS.androidIncell;
  }
  return IMAGE_ASSETS.infinixTecno;
}

/**
 * Generates realistic starting PKR retail prices for every mobile panel
 * based on brand, model series, and display quality grade.
 * The shop owner can change any price anytime from the Admin Panel.
 */
function estimatePanelPrice(brand: string, model: string, panelType: string): number {
  const b = brand.toLowerCase();
  const m = model.toLowerCase();
  const pt = panelType.toLowerCase();

  let price = 3500;

  if (b === 'iphone') {
    if (m.includes('17 pro max')) price = 32500;
    else if (m.includes('17 pro')) price = 29500;
    else if (m.includes('16 pro max')) price = 26500;
    else if (m.includes('16 pro')) price = 23500;
    else if (m.includes('16 plus')) price = 19500;
    else if (m.includes('16')) price = 17800;
    else if (m.includes('15 pro max')) price = 22500;
    else if (m.includes('15 pro')) price = 19800;
    else if (m.includes('15 plus')) price = 16500;
    else if (m.includes('15')) price = 14800;
    else if (m.includes('14 pro max')) price = 19500;
    else if (m.includes('14 pro')) price = 17500;
    else if (m.includes('14 plus')) price = 13500;
    else if (m.includes('14')) price = 11900;
    else if (m.includes('13 pro max')) price = 16800;
    else if (m.includes('13 pro')) price = 14500;
    else if (m.includes('13 mini')) price = 10500;
    else if (m.includes('13')) price = 9800;
    else if (m.includes('12 pro max')) price = 12800;
    else if (m.includes('12 mini')) price = 8800;
    else if (m.includes('12')) price = 8500;
    else if (m.includes('11 pro max')) price = 9800;
    else if (m.includes('11 pro')) price = 8600;
    else if (m.includes('11')) price = 6200;
    else if (m.includes('xs max')) price = 8900;
    else if (m.includes('xs')) price = 7200;
    else if (m.includes('xr')) price = 5600;
    else if (m.includes('x')) price = 6800;
    else if (m.includes('6s plus')) price = 3200;
    else if (m.includes('6g plus')) price = 2800;
    else if (m.includes('6g')) price = 2400;

    if (pt === 'zy incell') price = Math.round(price * 0.72);
    else if (pt === 'gx') price = Math.round(price * 1.12);
    else if (pt === 'dd') {
      price = Math.round(price * (m.includes('soft') ? 1.24 : 1.08));
    }
  } else if (pt.includes('oled')) {
    if (b === 'samsung') {
      if (m.includes('a55')) price = 18500;
      else if (m.includes('a53') || m.includes('a51')) price = 14200;
      else if (m.includes('a34') || m.includes('a31')) price = 12800;
      else if (m.includes('a25') || m.includes('a24') || m.includes('a22')) price = 11500;
      else if (m.includes('a70')) price = 13900;
      else price = 9600;
    } else if (b === 'vivo') {
      if (m.includes('x80') || m.includes('v60') || m.includes('v40')) price = 19500;
      else if (m.includes('v30') || m.includes('v29') || m.includes('v50')) price = 16200;
      else price = 12400;
    } else if (b === 'oppo') {
      if (m.includes('reno 14') || m.includes('reno 11')) price = 16800;
      else if (m.includes('reno')) price = 12900;
      else price = 10800;
    } else if (b === 'xiaomi') {
      if (m.includes('14 pro') || m.includes('13 pro')) price = 16400;
      else if (m.includes('11 pro')) price = 12200;
      else price = 10400;
    } else if (b === 'infinix') {
      if (m.includes('zero 40')) price = 14800;
      else if (m.includes('hot 60') || m.includes('note 40')) price = 12600;
      else price = 9800;
    } else if (b === 'tecno') {
      if (m.includes('camon 40') || m.includes('spark 40 pro')) price = 13600;
      else if (m.includes('camon 30')) price = 11800;
      else price = 10500;
    } else {
      price = 11500;
    }
  } else if (pt.includes('incell')) {
    if (b === 'google') {
      if (m.includes('9a')) price = 14500;
      else if (m.includes('7 pro')) price = 13200;
      else if (m.includes('7') || m.includes('6')) price = 10200;
      else price = 6800;
    } else if (b === 'samsung') {
      price = m.includes('a54') || m.includes('a52') ? 6900 : 5400;
    } else if (b === 'vivo') {
      price = m.includes('y100') || m.includes('y200') ? 5900 : 5200;
    } else if (b === 'oppo' || b === 'xiaomi') {
      price = 5200;
    } else {
      price = 4600;
    }
  } else {
    // Standard LCD panels
    if (b === 'infinix' || b === 'tecno') price = m.includes('zero') || m.includes('camon') ? 4800 : 3400;
    else if (b === 'realme' || b === 'oppo' || b === 'vivo' || b === 'xiaomi') price = 3800;
    else if (b === 'huawei') price = 3500;
    else if (b === 'samsung') price = 3600;
    else if (b === 'sparx' || b === 'vgo tel' || b === 'd-code') price = 3200;
    else price = 2900;
  }

  // Round cleanly to nearest 50 PKR
  return Math.max(1500, Math.round(price / 50) * 50);
}

function makePanelGroup(
  brand: string,
  panelType: string,
  supplierList: string,
  models: string[],
  description?: string
): ProductItem[] {
  const imageUrl = getPanelImageForBrand(brand, panelType);
  return models.map((model) => {
    const id = slugifyId(`panel-${supplierList}-${brand}-${panelType}-${model}`);
    const title = model.toLowerCase().startsWith(brand.toLowerCase())
      ? `${model} (${panelType})`
      : `${brand} ${model} (${panelType})`;
    const price = estimatePanelPrice(brand, model, panelType);
    const wholesalePrice = Math.round((price * 0.84) / 50) * 50;
    return {
      id,
      title,
      category: 'panels',
      brand,
      panelType,
      supplierList,
      price,
      wholesalePrice,
      inStock: true,
      hidden: false,
      imageUrl,
      description:
        description ||
        `${brand} ${model} replacement ${panelType} display unit from ${supplierList} list. Tested color calibration and responsive touch digitizer.`,
      sku: id.slice(0, 18).toUpperCase(),
      isBundled: true,
    };
  });
}

// 1. iPhone LCD / OLED / INCELL Units (MMZ Traders — Sheets 1 & 2)
const IPHONE_ZY_LCD = [
  'iPhone X', 'iPhone XS', 'iPhone XS MAX', 'iPhone XR', 'iPhone 11',
  'iPhone 11 Pro', 'iPhone 11 Pro Max', 'iPhone 12 - 12 Pro', 'iPhone 12 Mini',
  'iPhone 12 Pro Max', 'iPhone 13', 'iPhone 13 Mini', 'iPhone 13 Pro',
  'iPhone 13 Pro Max', 'iPhone 14', 'iPhone 14 Plus', 'iPhone 14 Pro',
  'iPhone 14 Pro Max', 'iPhone 15', 'iPhone 15 Plus', 'iPhone 15 Pro',
  'iPhone 15 Pro Max', 'iPhone 16', 'iPhone 16 Plus', 'iPhone 16 Pro',
  'iPhone 16 Pro Max', 'iPhone 17 Pro Max',
];

const IPHONE_GX_LCD = [
  '6G White', '6G Plus B/W', '6S Plus Black-White', 'iPhone X',
  'iPhone XS', 'iPhone 11 Pro', 'iPhone 12 Pro Max', 'iPhone 14 Pro Max',
  'iPhone 15 Pro Max',
];

const IPHONE_DD_LCD = [
  'iPhone X', 'iPhone XS', 'iPhone XS Max', 'iPhone 11 Pro', 'iPhone 11 Pro Max',
  'iPhone 12 - 12 Pro', 'iPhone 12 Pro Max', 'iPhone 13 Pro Soft', 'iPhone 14 Pro Soft',
  'iPhone 14 Pro Max Soft', 'iPhone 14 Pro Max Hard', 'iPhone 15 Soft',
  'iPhone 15 Pro Soft', 'iPhone 15 Pro Max Soft', 'iPhone 16 Pro Max Soft', 'iPhone 17 Pro',
];

// 2. OLED Units (MMZ Traders — Sheet 4)
const SAMSUNG_OLED = [
  'A15 4G (W/Frame)', 'A20 (W/Frame)', 'A22 (W/Frame)', 'A24 (W/Frame)',
  'A25 (W/Frame)', 'A30 (W/Frame)', 'A30S (W/Frame)', 'A31 (W/Frame)',
  'A34 (W/Frame)', 'A51 Small (W/Frame)', 'A53 (W/Frame)', 'A55 (W/Frame)',
  'A70 (W/Frame)',
];

const VIVO_OLED = [
  'V15 Pro', 'V23', 'V27', 'V29', 'V30 (ORG)', 'V40 (ORG)',
  'V50 Lite 4G', 'V60 Lite', 'V60', 'X80',
];

const OPPO_OLED = [
  'F17 Pro', 'F19 0.5', 'Reno 2', 'Reno 2F', 'Reno 3 Pro', 'Reno 11F', 'Reno 14F',
];

const XIAOMI_OLED = [
  'Note 10', 'Note 10 Lite', 'Note 11 Pro', 'Note 13 Pro 4G', 'Note 14 Pro 4G',
];

const INFINIX_OLED = [
  'X663 - Note 11 (Small)', 'X663 - Note 11 (Big)', 'X6853 - Note 40',
  'X6860 - Zero 40', 'X6861 - Zero 40 5G', 'X6885 - Hot 60 Pro',
];

const TECNO_OLED = [
  'Camon 20 - 20 Pro', 'Camon 30', 'Camon 40', 'Spark 40 Pro',
];

// 3. ZOXO LCD & INCELL Units (MMZ Traders — Sheet 5 Top)
const ZOXO_INCELL_GOOGLE = [
  'Pixel 3A', 'Pixel 3A XL', 'Pixel 4', 'Pixel 5',
  'Pixel 6 (W/Frame)', 'Pixel 7 (W/Frame)', 'Pixel 7 Pro', 'Pixel 9A',
];

const ZOXO_LCD_INFINIX = [
  'X612 - Smart HD', 'X660 - S5 Pro', 'X680 - Hot 9 Play', 'X688 - Hot 10 Play',
  'X692 - Note 8', 'X695 - Note 10 Pro', 'X6515 - Smart 7', 'X6525 - Smart 8',
  'X6810 - Zero X Neo', 'X6821 - Zero 20', 'X6882 - Hot 50',
];

const ZOXO_LCD_SPARX = [
  'Neo 11', 'Neo 5 Pro', 'Neo 6', 'Neo 8 Plus', 'Neo 9',
  'Neo 15 Ultra', 'Note 12', 'Ultra 11', 'Ultra 8',
];

const ZOXO_LCD_VGOTEL = [
  'New 11', 'New 15', 'New 17', 'New 20', 'New 24', 'New 26', 'Smart 12', 'Smart 8',
];

const ZOXO_LCD_REALME = [
  'C35', 'C51 - C53', 'C61 - C63', 'C75', 'Note 60', 'Note 60X',
];

const ZOXO_LCD_OPPO = [
  'A3S - A5', 'A3X 2024', 'A5S - A12', 'A6C 4G', 'A15 - A16',
  'A53 - A54', 'A57 4G', 'F11 Pro',
];

// 4. MMZ Standard LCD List (MMZ Traders — Sheet 5 Bottom)
const MMZ_LCD_HUAWEI = [
  'Nova Black-White', 'Nova Plus B/W', 'Nova 3i', 'P20 Lite',
  'Y5 2018', 'Y6 2018', 'Y6 Prime 2020', 'Y7 Prime 2018',
];

const MMZ_LCD_DCODE = [
  'Bold 3', 'Bold 4', 'Cygnal 3 - 3Pro', 'Cygnal 4',
  'Cygnal Prime', 'Cygnal 4 Pro', 'Cygnal Ultra', 'Cypher',
];

// Bundled accessories, covers, speakers, mics, chargers & small repair parts
const BUNDLED_ACCESSORIES: ProductItem[] = [
  {
    id: 'acc-ringer-loudspeaker-universal',
    title: 'Mobile Ringer Loudspeaker Module',
    category: 'speakers-mics',
    brand: 'Universal',
    panelType: 'Original Quality',
    price: 450,
    wholesalePrice: 300,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.speakers,
    description: 'High-clarity internal ringer loudspeaker box available for Samsung, Vivo, OPPO, Infinix, and Xiaomi models.',
    sku: 'SPK-RNG-01',
    isBundled: true,
  },
  {
    id: 'acc-earpiece-speaker-unit',
    title: 'Front Earpiece Call Speaker',
    category: 'speakers-mics',
    brand: 'Universal',
    panelType: 'OEM',
    price: 350,
    wholesalePrice: 220,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.speakers,
    description: 'Clear call earpiece receiver speaker for iPhone, Samsung A-series, Vivo, and Tecno smartphones.',
    sku: 'SPK-EAR-02',
    isBundled: true,
  },
  {
    id: 'acc-mic-flex-board',
    title: 'Internal Microphone Flex Strip',
    category: 'speakers-mics',
    brand: 'Universal',
    panelType: 'Grade A',
    price: 300,
    wholesalePrice: 180,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.speakers,
    description: 'Replacement crystal-clear internal mic and flex strip for low-voice repair jobs.',
    sku: 'MIC-FLX-03',
    isBundled: true,
  },
  {
    id: 'acc-silicone-matte-cover',
    title: 'Matte Silicone Protective Cover',
    category: 'covers',
    brand: 'Universal',
    panelType: 'Soft Velvet',
    price: 550,
    wholesalePrice: 350,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.covers,
    description: 'Anti-fingerprint liquid silicone back case with camera lip protection for iPhone, Samsung, Infinix & Tecno.',
    sku: 'COV-SIL-01',
    isBundled: true,
  },
  {
    id: 'acc-magsafe-clear-case',
    title: 'Frosted Clear Magnetic Ring Case',
    category: 'covers',
    brand: 'iPhone',
    panelType: 'Shockproof',
    price: 750,
    wholesalePrice: 500,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.covers,
    description: 'Translucent matte shockproof cover with built-in brushed-gold magnetic alignment ring.',
    sku: 'COV-MAG-02',
    isBundled: true,
  },
  {
    id: 'acc-rugged-slate-cover',
    title: 'Slim Matte Slate Hard Case',
    category: 'covers',
    brand: 'Samsung',
    panelType: 'Anti-Scratch',
    price: 600,
    wholesalePrice: 380,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.covers,
    description: 'Precision cutout everyday protective back cover for Samsung A-series and Redmi models.',
    sku: 'COV-SLT-03',
    isBundled: true,
  },
  {
    id: 'acc-usb-c-fast-charger-25w',
    title: 'USB-C 25W Fast Charging Adapter',
    category: 'chargers',
    brand: 'Universal',
    panelType: 'PD Fast',
    price: 1200,
    wholesalePrice: 850,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.chargers,
    description: 'Compact GaN PD fast wall charger with overheating protection for Android and iPhone devices.',
    sku: 'CHG-PD25-01',
    isBundled: true,
  },
  {
    id: 'acc-braided-type-c-cable',
    title: 'Braided Type-C Data & Charge Cable',
    category: 'chargers',
    brand: 'Universal',
    panelType: 'Heavy Duty',
    price: 450,
    wholesalePrice: 280,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.chargers,
    description: '1.2m tangle-free braided nylon fast charging cable with reinforced anodized gold tips.',
    sku: 'CBL-BRC-02',
    isBundled: true,
  },
  {
    id: 'acc-wireless-earbuds-pro',
    title: 'Wireless Bluetooth Earbuds',
    category: 'accessories',
    brand: 'Universal',
    panelType: 'Stereo',
    price: 1950,
    wholesalePrice: 1450,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.earbuds,
    description: 'Compact midnight-navy pocket charging case earbuds with clear voice call mic and crisp bass.',
    sku: 'AUD-TWS-01',
    isBundled: true,
  },
  {
    id: 'acc-tempered-glass-9d',
    title: '9D Full-Glue Tempered Glass Protector',
    category: 'accessories',
    brand: 'Universal',
    panelType: '9H Hardness',
    price: 250,
    wholesalePrice: 120,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.infinixTecno,
    description: 'Edge-to-edge oleophobic tempered screen glass available for all popular smartphone models.',
    sku: 'GLS-9D-01',
    isBundled: true,
  },
  {
    id: 'acc-charging-port-sub-board',
    title: 'Charging Port Sub-Board (CC Strip)',
    category: 'parts',
    brand: 'Universal',
    panelType: 'With Mic IC',
    price: 650,
    wholesalePrice: 420,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.parts,
    description: 'Complete Type-C / Micro-USB charging connector sub-board with integrated mic and antenna pad.',
    sku: 'PRT-CCB-01',
    isBundled: true,
  },
  {
    id: 'acc-replacement-battery-cell',
    title: 'Mobile Replacement Battery Cell',
    category: 'parts',
    brand: 'Universal',
    panelType: 'Full Capacity',
    price: 1650,
    wholesalePrice: 1250,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.parts,
    description: 'Long-backup replacement lithium battery for iPhone, Samsung, Vivo, OPPO, and Infinix phones.',
    sku: 'PRT-BAT-02',
    isBundled: true,
  },
  {
    id: 'acc-precision-screwdriver-kit',
    title: 'Precision Repair Screwdriver Set',
    category: 'parts',
    brand: 'Universal',
    panelType: 'Alloy Steel',
    price: 700,
    wholesalePrice: 480,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.parts,
    description: 'Magnetic tip anodized gold precision drivers for mobile opening, panel change, and board screws.',
    sku: 'TLS-SCR-03',
    isBundled: true,
  },
  {
    id: 'acc-sim-tray-power-flex',
    title: 'On/Off Power & Volume Flex Cable',
    category: 'parts',
    brand: 'Universal',
    panelType: 'OEM',
    price: 300,
    wholesalePrice: 180,
    inStock: true,
    hidden: false,
    imageUrl: IMAGE_ASSETS.speakers,
    description: 'Responsive side power and volume button flex strips for Android & iPhone repairs.',
    sku: 'PRT-PVF-04',
    isBundled: true,
  },
];

export const BUNDLED_PANEL_CATALOG: ProductItem[] = [
  ...makePanelGroup('iPhone', 'ZY', 'MMZ Traders', IPHONE_ZY_LCD, 'iPhone LCD Unit (ZY) quality from MMZ Traders sheet. Vivid colors, tested touch IC, ready to install.'),
  ...makePanelGroup('iPhone', 'GX', 'MMZ Traders', IPHONE_GX_LCD, 'iPhone (GX) flagship OLED display unit from MMZ Traders sheet. Deep blacks and crisp factory brightness.'),
  ...makePanelGroup('iPhone', 'DD', 'MMZ Traders', IPHONE_DD_LCD, 'iPhone (DD) Soft/Hard OLED display unit from MMZ Traders sheet. Precision fit with durable flex ribbon.'),
  ...makePanelGroup('iPhone', 'ZY INCELL', 'MMZ Traders', IPHONE_ZY_LCD, 'iPhone (ZY) INCELL display unit from MMZ Traders INCELL list. Budget-friendly reliable screen replacement.'),
  ...makePanelGroup('Samsung', 'INCELL', 'MMZ Traders', ['A54 (With Frame)', 'J3 Black-Gold']),
  ...makePanelGroup('Vivo', 'INCELL', 'MMZ Traders', ['V17 Pro']),

  // OLED Units
  ...makePanelGroup('Samsung', 'OLED', 'MMZ OLED', SAMSUNG_OLED),
  ...makePanelGroup('Vivo', 'OLED', 'MMZ OLED', VIVO_OLED),
  ...makePanelGroup('OPPO', 'OLED', 'MMZ OLED', OPPO_OLED),
  ...makePanelGroup('Xiaomi', 'OLED', 'MMZ OLED', XIAOMI_OLED),
  ...makePanelGroup('Infinix', 'OLED', 'MMZ OLED', INFINIX_OLED),
  ...makePanelGroup('Tecno', 'OLED', 'MMZ OLED', TECNO_OLED),

  // ZOXO INCELL
  ...makePanelGroup('Google', 'INCELL', 'ZOXO', ZOXO_INCELL_GOOGLE),
  ...makePanelGroup('Samsung', 'INCELL', 'ZOXO', ['A32 (W/Frame)', 'A34 (W/Frame)', 'A52 (W/Frame)']),
  ...makePanelGroup('Vivo', 'INCELL', 'ZOXO', ['Y100 - Y200 4G', 'Y100 5G']),
  ...makePanelGroup('OPPO', 'INCELL', 'ZOXO', ['F15 - F17']),
  ...makePanelGroup('Xiaomi', 'INCELL', 'ZOXO', ['Note 10 Pro 4G']),

  // ZOXO LCD
  ...makePanelGroup('Infinix', 'LCD', 'ZOXO', ZOXO_LCD_INFINIX),
  ...makePanelGroup('Sparx', 'LCD', 'ZOXO', ZOXO_LCD_SPARX),
  ...makePanelGroup('VGO TEL', 'LCD', 'ZOXO', ZOXO_LCD_VGOTEL),
  ...makePanelGroup('Realme', 'LCD', 'ZOXO', ZOXO_LCD_REALME),
  ...makePanelGroup('ZTE', 'LCD', 'ZOXO', ['A51', 'A56', 'V80 Max']),
  ...makePanelGroup('D-CODE', 'LCD', 'ZOXO', ['Bold - Bold 1', 'Bold 4 - Smart 13', 'Cygnal 4', 'Cygnal 4 Pro', 'Cypher']),
  ...makePanelGroup('Vivo', 'LCD', 'ZOXO', ['Y35', 'Y85 - V9', 'Y93 - Y95']),
  ...makePanelGroup('Villaon', 'LCD', 'ZOXO', ['V30RS', 'V50S']),
  ...makePanelGroup('OPPO', 'LCD', 'ZOXO', ZOXO_LCD_OPPO),
  ...makePanelGroup('iTEL', 'LCD', 'ZOXO', ['A100C', 'A25 Pro', 'A50C', 'Vision 1']),
  ...makePanelGroup('Xiaomi', 'LCD', 'ZOXO', ['Note 8', 'Redmi 15C', 'Redmi A3 - A3X']),
  ...makePanelGroup('Tecno', 'LCD', 'ZOXO', ['Pop 4', 'Pop 5', 'Spark Go 3']),
  ...makePanelGroup('Sego', 'LCD', 'ZOXO', ['Smart 9', 'Smart 9 HD']),
  ...makePanelGroup('Samsung', 'LCD', 'ZOXO', ['A20S']),

  // MMZ Standard LCD List
  ...makePanelGroup('Huawei', 'LCD', 'MMZ LCD', MMZ_LCD_HUAWEI),
  ...makePanelGroup('Sparx', 'LCD', 'MMZ LCD', ['Neo 5', 'Neo 6 Plus', 'Mate 10', 'Note 20 (InCell)']),
  ...makePanelGroup('D-CODE', 'LCD', 'MMZ LCD', MMZ_LCD_DCODE),
  ...makePanelGroup('Samsung', 'LCD', 'MMZ LCD', ['A01']),
  ...makePanelGroup('Realme', 'LCD', 'MMZ LCD', ['Realme 5 Pro']),
  ...makePanelGroup('Infinix', 'LCD', 'MMZ LCD', ['X687 - Zero 8', 'X688 - Hot 10']),
  ...makePanelGroup('VGO TEL', 'LCD', 'MMZ LCD', ['New 26 Lite', 'Smart 8 Go', 'Note 23', 'Note 24']),
  ...makePanelGroup('Xiaomi', 'LCD', 'MMZ LCD', ['Redmi 15']),
  ...makePanelGroup('Vivo', 'LCD', 'MMZ LCD', ['Y31 2025', 'Y51 2020']),
  ...makePanelGroup('OPPO', 'LCD', 'MMZ LCD', ['C75 4G']),
  ...makePanelGroup('ZTE', 'LCD', 'MMZ LCD', ['Blade A35E', 'Blade A53']),
  ...makePanelGroup('Tecno', 'LCD', 'MMZ LCD', ['Camon 19 Neo']),
];

export const BUNDLED_CATALOG: ProductItem[] = [
  ...BUNDLED_ACCESSORIES,
  ...BUNDLED_PANEL_CATALOG,
];

/**
 * The 9 signature gallery exhibits hung around the curved 3D ring corridor.
 * Matches the 9 distinct luxury studio product photos & real catalog item IDs.
 */
export const FEATURED_GALLERY_IDS: string[] = [
  'panel-mmz-traders-iphone-zy-iphone-16-pro-max',
  'panel-mmz-oled-samsung-oled-a55-w-frame',
  'panel-mmz-traders-vivo-incell-v17-pro',
  'panel-zoxo-infinix-lcd-x6882-hot-50',
  'acc-magsafe-clear-case',
  'acc-ringer-loudspeaker-universal',
  'acc-usb-c-fast-charger-25w',
  'acc-wireless-earbuds-pro',
  'acc-precision-screwdriver-kit',
];

export const ALL_BRANDS: string[] = Array.from(
  new Set(BUNDLED_CATALOG.map((item) => item.brand))
).sort((a, b) => a.localeCompare(b));

export const ALL_PANEL_TYPES: string[] = [
  'OLED',
  'INCELL',
  'LCD',
  'ZY',
  'GX',
  'DD',
  'ZY INCELL',
];
