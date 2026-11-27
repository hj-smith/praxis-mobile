import { useColorScheme } from 'react-native';

// 和网页版对齐：象牙白底、深墨字、紫色强调（manifest 的 theme_color）
const light = { bg: '#f6f7f1', card: '#ffffff', ink: '#1f1d1a', muted: '#6f6a62', line: '#e2dfd6', accent: '#942392', danger: '#b3261e' };
const dark = { bg: '#161513', card: '#201e1b', ink: '#ece8e1', muted: '#9a948a', line: '#34312c', accent: '#c46ac2', danger: '#f2b8b5' };
export type Palette = typeof light;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
