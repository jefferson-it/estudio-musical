import { Text, type TextProps } from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';
import { scaledTextStyle, typography, type TextVariant } from '@/theme/typography';

type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: string;
  center?: boolean;
};

const MANROPE_BY_WEIGHT: Record<string, string> = {
  '400': 'Manrope_400Regular',
  '500': 'Manrope_500Medium',
  '600': 'Manrope_600SemiBold',
  '700': 'Manrope_600SemiBold',
  '800': 'Manrope_600SemiBold',
};

export function AppText({
  variant = 'body',
  color,
  center = false,
  style,
  ...rest
}: AppTextProps) {
  const { palette, fontScale } = useAppTheme();
  const weight = String(typography[variant].fontWeight);
  const fontFamily = MANROPE_BY_WEIGHT[weight] ?? MANROPE_BY_WEIGHT['400'];

  return (
    <Text
      {...rest}
      style={[
        scaledTextStyle(variant, fontScale),
        { color: color ?? palette.text, fontFamily },
        center ? styles.center : null,
        style,
      ]}
    />
  );
}

const styles = {
  center: { textAlign: 'center' as const },
};