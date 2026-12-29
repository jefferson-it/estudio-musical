import { useState } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';

type AppPressableProps = Omit<PressableProps, 'style'> & {
  style?: (state: { pressed: boolean; hovered: boolean }) => StyleProp<ViewStyle>;
};

/**
 * Pressable com foco visível para navegação por teclado/switch (contorno na
 * cor de foco do tema) e repasse do estado `pressed` para o estilo.
 */
export function AppPressable({
  style,
  onFocus,
  onBlur,
  ...rest
}: AppPressableProps) {
  const { palette } = useAppTheme();
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      {...rest}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={({ pressed, hovered }) => [
        style?.({ pressed, hovered }),
        focused
          ? {
              outlineColor: palette.focusRing,
              outlineStyle: 'solid',
              outlineWidth: 3,
              outlineOffset: 2,
            }
          : null,
      ]}
    />
  );
}
