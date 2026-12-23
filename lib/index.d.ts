export type Lang = 'en' | 'ru' | 'id';
export type Fabric = 'general' | 'cotton_linen' | 'synthetic' | 'silk_wool' | 'denim' | 'white' | 'colored';
export type Block = 'first_aid' | 'wash' | 'never' | 'pro_when';
export type Localized<T = string> = Record<Lang, T>;

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  checked: string;
  quote: string;
}

export interface Item {
  text: Localized;
  sources: string[];
  confidence: 'documented' | 'conflict';
}

export interface SafetyRule extends Item {
  id: string;
}

export interface Stain {
  id: string;
  name: Localized;
  aliases: Localized<string[]>;
  group: 'protein' | 'oil' | 'tannin' | 'dye' | 'combination' | 'mineral' | 'mold' | 'other';
  question: Localized;
  answer: Localized;
  why?: Item[];
  safety?: string[];
  fabrics: Partial<Record<Fabric, Partial<Record<Block, Item[]>>>>;
  reviewed_by_master: string | null;
}

export interface AdviceItem {
  text: string;
  /** `general` when the source speaks about any washable fabric, otherwise the fabric you asked for. */
  scope: Fabric;
  confidence: 'documented' | 'conflict';
  sources: Source[];
}

export interface Advice extends Record<Block, AdviceItem[]> {
  id: string;
  name: string;
  lang: Lang;
  fabric: Fabric;
  question: string;
  answer: string;
  /** False when no source gives steps for this fabric; `notice` then says so in the chosen language. */
  hasFabricSteps: boolean;
  /** True for silk and wool: follow `general` steps only if the care label allows washing. */
  checkLabelFirst: boolean;
  notice: string | null;
  safety: AdviceItem[];
}

export const stains: Stain[];
export const LANGS: Lang[];
export const FABRICS: Fabric[];
export const BLOCKS: Block[];
export const LABELS: Record<Lang, unknown>;
/** Best match first; an empty array when the base has nothing on it. */
export function findStain(query: string, options?: { limit?: number }): Stain[];
/** `null` when there is no stain with this id. */
export function getAdvice(id: string, options?: { fabric?: Fabric; lang?: Lang }): Advice | null;
export function createGuide(data: { stains: Stain[]; sources: Source[]; safety: SafetyRule[] }): {
  stains: Stain[];
  findStain: typeof findStain;
  getAdvice: typeof getAdvice;
};
