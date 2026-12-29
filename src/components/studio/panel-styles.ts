import { StyleSheet } from 'react-native';
import { borderWidth, radius, space } from '@/theme/tokens';

export const panelStyles = StyleSheet.create({
  panel: {
    padding: space.md,
    gap: space.md,
    borderRadius: radius.card,
    borderWidth: borderWidth.thick,
    width: '100%',
  },
});
