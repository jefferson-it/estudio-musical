import { Circle, Line, Path, Svg, Text as SvgText } from 'react-native-svg';
import { View } from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';

const CENTER_X = 160;
const CENTER_Y = 160;

function point(cents: number, radius: number) {
  const angle = ((270 + cents * 1.35) * Math.PI) / 180;
  return { x: CENTER_X + radius * Math.cos(angle), y: CENTER_Y + radius * Math.sin(angle) };
}

export function TunerGauge({ cents, hasReading }: { cents: number; hasReading: boolean }) {
  const { palette } = useAppTheme();
  const semantic = palette;
  const clamped = Math.max(-50, Math.min(50, cents));
  const needle = point(clamped, 114);
  const centerLeft = point(-10, 117);
  const centerRight = point(10, 117);
  const needleColor = !hasReading ? palette.textMuted : Math.abs(cents) <= 5 ? semantic.success : semantic.error;

  return <View testID="tuner-gauge" accessible accessibilityLabel={hasReading ? `Medidor: ${Math.round(cents)} cents` : 'Medidor aguardando nota'} style={{ width: '100%', maxWidth: 460, aspectRatio: 320 / 180, alignSelf: 'center' }}>
    <Svg width="100%" height="100%" viewBox="0 0 320 180" aria-hidden={true}>
      <Path d={`M ${CENTER_X} ${CENTER_Y} L ${centerLeft.x} ${centerLeft.y} A 117 117 0 0 1 ${centerRight.x} ${centerRight.y} Z`} fill={semantic.success} opacity={0.16} />
      {Array.from({ length: 41 }, (_, index) => {
        const value = -50 + index * 2.5;
        const major = index % 4 === 0;
        const inner = point(value, major ? 108 : 115);
        const outer = point(value, 128);
        const color = Math.abs(value) <= 10 ? semantic.success : Math.abs(value) >= 35 ? semantic.error : palette.border;
        return <Line key={index} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke={color} strokeWidth={major ? 3 : 1.5} strokeLinecap="round" />;
      })}
      {[-50, -25, 0, 25, 50].map((value) => {
        const label = point(value, 94);
        return <SvgText key={value} x={label.x} y={label.y + 5} fill={palette.textMuted} fontSize={13} fontWeight="700" textAnchor="middle">{value > 0 ? `+${value}` : value}</SvgText>;
      })}
      <Line testID="tuner-needle" x1={CENTER_X} y1={CENTER_Y} x2={needle.x} y2={needle.y} stroke={needleColor} strokeWidth={5} strokeLinecap="round" />
      <Circle cx={CENTER_X} cy={CENTER_Y} r={7} fill={needleColor} stroke={palette.surface} strokeWidth={2} />
    </Svg>
  </View>;
}
