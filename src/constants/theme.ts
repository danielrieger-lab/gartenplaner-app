/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1B2A1E',
    background: '#FAFBF7',
    backgroundElement: '#EDF2E8',
    backgroundSelected: '#D6E5CE',
    textSecondary: '#586459',
    primary: '#2F6B3C',
    onPrimary: '#FFFFFF',
    good: '#22703A',
    bad: '#B3261E',
    badBackground: '#FBE4E1',
    border: '#CFD8CA',
    outside: '#DDE5D6',
    plot: '#C9DFB8',
  },
  dark: {
    text: '#EAF1E7',
    background: '#141A15',
    backgroundElement: '#222B23',
    backgroundSelected: '#34463A',
    textSecondary: '#A9B6A9',
    primary: '#8FCB97',
    onPrimary: '#0F2614',
    good: '#8FD69B',
    bad: '#FFB4AB',
    badBackground: '#4A2320',
    border: '#3B473C',
    outside: '#1C241D',
    plot: '#6F8F63',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;
