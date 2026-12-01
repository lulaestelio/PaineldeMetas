import { ThemeColor } from '../types/board';

export interface ThemePalette {
  columnBg: string;
  cardBg: string;
  cardBorder: string;
  divider: string;
  addBtnBg: string;
  addBtnHover: string;
}

export const THEME_PALETTES: Record<ThemeColor, ThemePalette> = {
  navy: {
    columnBg: 'bg-[#54667B]',
    cardBg: 'bg-[#071E41]',
    cardBorder: 'border-[#153463]',
    divider: 'border-white/15',
    addBtnBg: 'bg-[#C4C9CE]/45',
    addBtnHover: 'hover:bg-[#C4C9CE]/65',
  },
  forest: {
    columnBg: 'bg-[#5A6662]',
    cardBg: 'bg-[#09211B]',
    cardBorder: 'border-[#183B32]',
    divider: 'border-white/15',
    addBtnBg: 'bg-[#C4C9CE]/45',
    addBtnHover: 'hover:bg-[#C4C9CE]/65',
  },
  indigo: {
    columnBg: 'bg-[#5B607B]',
    cardBg: 'bg-[#12183A]',
    cardBorder: 'border-[#283166]',
    divider: 'border-white/15',
    addBtnBg: 'bg-[#C4C9CE]/45',
    addBtnHover: 'hover:bg-[#C4C9CE]/65',
  },
  plum: {
    columnBg: 'bg-[#6B5B6E]',
    cardBg: 'bg-[#25122A]',
    cardBorder: 'border-[#44234D]',
    divider: 'border-white/15',
    addBtnBg: 'bg-[#C4C9CE]/45',
    addBtnHover: 'hover:bg-[#C4C9CE]/65',
  },
};

export const THEME_ORDER: ThemeColor[] = ['navy', 'forest', 'indigo', 'plum'];
