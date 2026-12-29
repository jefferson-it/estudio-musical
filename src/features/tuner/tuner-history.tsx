import { Circle, Line, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';
import { View } from 'react-native';

import { useAppTheme } from '@/features/settings/settings-context';
import { paletteFor } from '@/theme/tokens';

export type HistoryPoint = number | null;

export function TunerHistory({ points }: { points: readonly HistoryPoint[] }) {
  const { palette } = useAppTheme();
  const semantic = paletteFor(palette.scheme, true);
  const recent = points.slice(-90);
  const coordinate = (cents: number, index: number) => ({
    x: 28 + ((index + 90 - recent.length) / 89) * 280,
    y: 70 - Math.max(-50, Math.min(50, cents)) * 1.05,
  });
  const paths = recent.reduce((commands, cents, index) => {
    const previous = recent[index - 1];
    if (cents === null || previous == null) return commands;
    const from = coordinate(previous, index - 1);
    const to = coordinate(cents, index);
    const segment = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)} `;
    if (Math.abs(cents) <= 5) commands.tuned += segment;
    else commands.off += segment;
    return commands;
  }, { tuned: '', off: '' });
  let latestIndex = -1;
  for (let index = recent.length - 1; index >= 0; index--) {
    if (recent[index] !== null) { latestIndex = index; break; }
  }
  const latest = latestIndex >= 0 ? recent[latestIndex] ?? null : null;
  const latestPosition = latest === null ? null : coordinate(latest, latestIndex);

  return <View testID="tuner-history" accessible accessibilityLabel="Histórico recente do desvio em cents; centro é afinado">
    <Svg width="100%" height={150} viewBox="0 0 320 150" aria-hidden={true}>
      <Rect x={28} y={59.5} width={280} height={21} fill={semantic.success} opacity={0.18} />
      {[-50, -25, 0, 25, 50].map((value) => {
        const y = 70 - value * 1.05;
        return <Line key={value} x1={28} x2={308} y1={y} y2={y} stroke={value === 0 ? semantic.success : palette.borderMuted} strokeWidth={value === 0 ? 2 : 1} />;
      })}
      <Path d={paths.off} fill="none" stroke={semantic.error} strokeWidth={3} strokeLinecap="round" />
      <Path d={paths.tuned} fill="none" stroke={semantic.success} strokeWidth={3} strokeLinecap="round" />
      {latestPosition ? <Circle cx={latestPosition.x} cy={latestPosition.y} r={4} fill={Math.abs(latest ?? 0) <= 5 ? semantic.success : semantic.error} /> : null}
      <SvgText x={3} y={22} fill={palette.textMuted} fontSize={12}>+50</SvgText>
      <SvgText x={12} y={74} fill={palette.textMuted} fontSize={12}>0</SvgText>
      <SvgText x={5} y={126} fill={palette.textMuted} fontSize={12}>−50</SvgText>
      <SvgText x={28} y={146} fill={palette.textMuted} fontSize={11}>antes</SvgText>
      <SvgText x={276} y={146} fill={palette.textMuted} fontSize={11}>agora</SvgText>
    </Svg>
  </View>;
}
