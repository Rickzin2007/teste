import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import AsyncStorage from '@react-native-async-storage/async-storage';

export const darkTheme = {
  colors: {
    backgroundTop: '#031B16',
    backgroundMid: '#06241D',
    backgroundBottom: '#081F19',

    card: 'rgba(7, 47, 40, 0.94)',
    cardBorder: 'rgba(120,255,140,0.12)',

    text: '#FFFFFF',
    textSoft: '#C7D6CE',

    accent: '#7AF46C',
    accentStrong: '#7AF46C',

    input: 'rgba(0,0,0,0.25)',
    placeholder: '#78958A',

    buttonText: '#103221',

    brandWhite: '#FFFFFF',
    brandGreen: '#7AF46C',
  },
};

export const lightTheme = {
  colors: {
    backgroundTop: '#F4FFF7',
    backgroundMid: '#EAF8EF',
    backgroundBottom: '#DDEFE4',

    card: '#FFFFFF',
    cardBorder: 'rgba(16,50,33,0.12)',

    text: '#103221',
    textSoft: '#385B49',

    accent: '#1FAE4B',
    accentStrong: '#168A3B',

    input: '#F0F6F2',
    placeholder: '#6E8277',

    buttonText: '#FFFFFF',

    brandWhite: '#103221',
    brandGreen: '#1FAE4B',
  },
};

const ThemeContext = createContext<any>(null);

export function AppThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [modoClaro, setModoClaro] = useState(false);

  useEffect(() => {
    carregarTema();
  }, []);

  async function carregarTema() {
    try {
      const temaSalvo = await AsyncStorage.getItem(
        'modo_claro'
      );

      setModoClaro(temaSalvo === 'true');
    } catch (error) {
      console.log('ERRO AO CARREGAR TEMA:', error);
    }
  }

  async function alternarTema() {
    try {
      const novoModo = !modoClaro;

      setModoClaro(novoModo);

      await AsyncStorage.setItem(
        'modo_claro',
        String(novoModo)
      );
    } catch (error) {
      console.log('ERRO AO SALVAR TEMA:', error);
    }
  }

  const theme = modoClaro
    ? lightTheme
    : darkTheme;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        modoClaro,
        alternarTema,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}