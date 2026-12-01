import { extendTheme } from '@chakra-ui/react';

export const priorityColors = {
  high: '#e53e3e',
  medium: '#ed8936',
  low: '#3182ce',
  nonEmergency: '#38a169',
} as const;

export const defaultTheme = {
  colors: {
    brand: {
      50: '#eaf2ef',
      100: '#d4e5df',
      200: '#b0cec4',
      300: '#86b4a7',
      400: '#5d988a',
      500: '#397d70',
      600: '#2b695e',
      700: '#22564d',
      800: '#1c463f',
      900: '#173a34',
    },
  },
  fonts: {
    heading: "'IBM Plex Serif', Georgia, serif",
    body: "'IBM Plex Sans', 'Segoe UI', sans-serif",
  },
  styles: {
    global: {
      'html, body, #root': {
        minHeight: '100%',
        fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif",
        color: '#243330',
        backgroundColor: '#f6f4ef',
      },
    },
  },
};

export const theme = extendTheme(defaultTheme);
