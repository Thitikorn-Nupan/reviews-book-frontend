/** Chart colors for one display theme. Text and lines come from src/theme.css. */
export interface ChartTheme {
  font: string;
  text: string;
  dim: string;
  border: string;
  surface: string;
  empty: string;
  /** Single-series charts. */
  main: string;
  /** Few to many, one hue. */
  scale: string[];
  /** Fixed order, checked for color blindness on both chart backgrounds. */
  categories: string[];
  other: string;
}

const LIGHT = {
  main: '#457736',
  scale: ['#94bd7c', '#6a9a52', '#457736', '#2a5424'],
  categories: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'],
  other: '#8b9188',
};
const DARK = {
  main: '#86bd72',
  scale: ['#4c7440', '#669a55', '#86bd72', '#aedd9b'],
  categories: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23'],
  other: '#8d949f',
};

export function chartTheme(dark: boolean, element: HTMLElement): ChartTheme {
  const styles = getComputedStyle(element);
  const token = (name: string) => styles.getPropertyValue(name).trim();
  return {
    font: styles.fontFamily,
    text: token('--rb-fg'),
    dim: token('--rb-dim'),
    border: token('--rb-border'),
    surface: token('--rb-surface'),
    empty: token('--rb-inset'),
    ...(dark ? DARK : LIGHT),
  };
}
