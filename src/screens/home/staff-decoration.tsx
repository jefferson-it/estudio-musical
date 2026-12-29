import { Ellipse, G, Line, Polygon, Rect, Svg } from 'react-native-svg';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';
import { borderWidth, radius, shadowFor } from '@/theme/tokens';

const STAFF_LINES = [21, 30, 39, 48, 57];

/**
 * Pauta musical decorativa da Home. É puramente ornamental: fica oculta para
 * leitores de tela e não representa nenhum hino ou funcionalidade ativa.
 */
export function StaffDecoration() {
  const { palette } = useAppTheme();
  const lineColor = palette.textMuted;

  return (
    <View
      testID="home-staff-decoration"
      style={[
        styles.frame,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          boxShadow: shadowFor(palette),
        },
      ]}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={72} viewBox="0 0 320 72" preserveAspectRatio="xMidYMid meet">
        {STAFF_LINES.map((y) => (
          <Line
            key={y}
            x1={0}
            y1={y}
            x2={320}
            y2={y}
            stroke={lineColor}
            strokeOpacity={0.32}
            strokeWidth={1.2}
          />
        ))}

        {/* Semínima à esquerda */}
        <Ellipse
          cx={84}
          cy={50}
          rx={9.5}
          ry={7}
          fill={palette.actionPrimary}
          stroke={palette.text}
          strokeWidth={2}
          transform="rotate(-18 84 50)"
        />
        <Rect x={91.5} y={22} width={3.6} height={29} rx={1.8} fill={palette.text} />

        {/* Duas colcheias ligadas à direita */}
        <Ellipse
          cx={180}
          cy={51}
          rx={9.5}
          ry={7}
          fill={palette.text}
          transform="rotate(-18 180 51)"
        />
        <Rect x={187.5} y={20} width={3.6} height={31} rx={1.8} fill={palette.text} />
        <Rect x={236.5} y={12} width={3.6} height={31} rx={1.8} fill={palette.text} />
        <Polygon points="187.5,20 240,11 240,20.5 187.5,29.5" fill={palette.text} />
        <Ellipse
          cx={229}
          cy={43}
          rx={9.5}
          ry={7}
          fill={palette.actionPrimary}
          stroke={palette.text}
          strokeWidth={2}
          transform="rotate(-18 229 43)"
        />

        {/* Pausa decorativa à direita */}
        <G>
          <Rect x={282} y={32} width={4} height={18} rx={2} fill={palette.actionPrimary} />
          <Ellipse cx={284} cy={30} rx={4.5} ry={3.2} fill={palette.actionPrimary} />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 72,
    borderRadius: radius.md,
    borderWidth: borderWidth.thin,
    overflow: 'hidden',
  },
});
