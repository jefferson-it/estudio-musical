import { Text, type TextProps } from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';
import { scaledTextStyle, type TextVariant } from '@/theme/typography';

type AppTextProps = TextProps & {
  variant?: TextVariant;
  color?: string;
  center?: boolean;
};

export function AppText({
  variant = 'body',
  color,
  center = false,
  style,
  ...rest
}: AppTextProps) {
  const { palette, fontScale } = useAppTheme();

  return (
    <Text
      {...rest}
      style={[
        scaledTextStyle(variant, fontScale),
        { color: color ?? palette.text },
        center ? styles.center : null,
        style,
      ]}
    />
  );
}

const styles = {
  center: { textAlign: 'center' as const },
};
