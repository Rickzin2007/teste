import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';

import { useAppTheme } from '../../contexts/ThemeContext';

type Props = {
  title: string;
  onPress?: () => void;
};

export default function PrimaryButton({
  title,
  onPress,
}: Props) {
  const { theme, modoClaro } = useAppTheme();

  const styles = criarStyles(theme, modoClaro);

  return (
    <TouchableOpacity
      style={styles.touch}
      activeOpacity={0.92}
      onPress={onPress}
    >
      <LinearGradient
        colors={[
          theme.colors.primaryLight,
          theme.colors.primary,
          theme.colors.primaryDark,
        ]}
        start={{ x: 0, y: 0.3 }}
        end={{ x: 1, y: 1 }}
        style={styles.button}
      >
        <Text style={styles.text}>
          {title}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

function criarStyles(theme: any, modoClaro: boolean) {
  return StyleSheet.create({
    touch: {
      marginTop: 28,
    },

    button: {
      minHeight: 66,
      borderRadius: 35,

      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',

      gap: 16,

      shadowColor: modoClaro
        ? '#1FAE4B'
        : '#56E067',

      shadowOpacity: modoClaro
        ? 0.18
        : 0.38,

      shadowRadius: 20,

      shadowOffset: {
        width: 0,
        height: 8,
      },

      elevation: 14,
    },

    iconCircle: {
      width: 54,
      height: 54,
      borderRadius: 27,

      borderWidth: 2.2,

      borderColor: modoClaro
        ? 'rgba(16,50,33,0.12)'
        : 'rgba(255,255,255,0.78)',

      alignItems: 'center',
      justifyContent: 'center',

      backgroundColor: modoClaro
        ? 'rgba(255,255,255,0.45)'
        : 'rgba(255,255,255,0.08)',
    },

    text: {
      color: theme.colors.buttonText,
      fontSize: 22,
      fontWeight: '900',
      letterSpacing: 0.3,
    },
  });
}