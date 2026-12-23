export const LANGS = ['en', 'ru', 'id'];
export const BLOCKS = ['first_aid', 'wash', 'never', 'pro_when'];
export const FABRICS = ['general', 'cotton_linen', 'synthetic', 'silk_wool', 'denim', 'white', 'colored'];

/** Fabrics where steps for "any washable fabric" need the care label checked first. */
export const DELICATE = ['silk_wool'];

export const LABELS = {
  en: {
    fabrics: {
      general: 'Any washable fabric',
      cotton_linen: 'Cotton and linen',
      synthetic: 'Synthetics',
      silk_wool: 'Silk and wool',
      denim: 'Denim',
      white: 'White fabric',
      colored: 'Coloured fabric',
    },
    blocks: {
      first_aid: 'Right now',
      wash: 'Washing',
      never: 'What not to do',
      pro_when: 'When to take it to a professional',
    },
    safety: 'Safety',
    noFabricSteps: 'No verified steps for this fabric. Check the care label or take the item to a dry cleaner.',
    generalFollows: 'The steps below are for any washable fabric.',
    labelFirst: 'Follow them only if the care label allows washing.',
    noData: 'No verified data.',
    conflict: 'Sources disagree',
    checked: 'checked',
  },
  ru: {
    fabrics: {
      general: 'Любая стираемая ткань',
      cotton_linen: 'Хлопок и лён',
      synthetic: 'Синтетика',
      silk_wool: 'Шёлк и шерсть',
      denim: 'Деним',
      white: 'Белая ткань',
      colored: 'Цветная ткань',
    },
    blocks: {
      first_aid: 'Сразу',
      wash: 'Стирка',
      never: 'Чего не делать',
      pro_when: 'Когда нести мастеру',
    },
    safety: 'Безопасность',
    noFabricSteps: 'Проверенных шагов для этой ткани нет. Посмотрите ярлык или отнесите вещь в химчистку.',
    generalFollows: 'Ниже шаги для любой стираемой ткани.',
    labelFirst: 'Делайте их, только если ярлык разрешает стирку.',
    noData: 'Проверенных данных нет.',
    conflict: 'Источники расходятся',
    checked: 'проверено',
  },
  id: {
    fabrics: {
      general: 'Semua kain yang boleh dicuci',
      cotton_linen: 'Katun dan linen',
      synthetic: 'Sintetis',
      silk_wool: 'Sutra dan wol',
      denim: 'Denim',
      white: 'Kain putih',
      colored: 'Kain berwarna',
    },
    blocks: {
      first_aid: 'Lakukan sekarang',
      wash: 'Mencuci',
      never: 'Yang tidak boleh dilakukan',
      pro_when: 'Kapan dibawa ke ahlinya',
    },
    safety: 'Keselamatan',
    noFabricSteps: 'Belum ada langkah terverifikasi untuk kain ini. Periksa label perawatan atau bawa ke dry cleaning.',
    generalFollows: 'Langkah di bawah berlaku untuk semua kain yang boleh dicuci.',
    labelFirst: 'Ikuti hanya jika label perawatan mengizinkan pencucian.',
    noData: 'Belum ada data terverifikasi.',
    conflict: 'Sumber berbeda pendapat',
    checked: 'diperiksa',
  },
};
