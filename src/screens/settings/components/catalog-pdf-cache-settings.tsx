import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { cachedCatalogPdfBytes, clearCachedCatalogPdfs } from '@/features/catalog/pdf-cache';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, radius, space } from '@/theme/tokens';

function sizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function CatalogPdfCacheSettings() {
  const { palette } = useAppTheme();
  const [bytes, setBytes] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    try {
      setBytes(await cachedCatalogPdfBytes());
      setMessage('');
    } catch {
      setMessage('Não foi possível consultar o espaço usado pelos PDFs.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void cachedCatalogPdfBytes().then((total) => {
      if (!active) return;
      setBytes(total);
      setMessage('');
    }).catch(() => {
      if (active) setMessage('Não foi possível consultar o espaço usado pelos PDFs.');
    });
    return () => { active = false; };
  }, []);

  function confirmClear() {
    if (bytes == null || bytes === 0 || busy) return;
    Alert.alert('Apagar PDFs baixados?', `Isso libera ${sizeLabel(bytes)}. Os PDFs poderão ser baixados novamente.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar PDFs', style: 'destructive', onPress: () => {
        setBusy(true);
        void clearCachedCatalogPdfs().then(() => refresh()).catch(() => {
          setMessage('Não foi possível apagar todos os PDFs baixados.');
        }).finally(() => setBusy(false));
      } },
    ]);
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.copy}>
        <AppText variant="label">PDFs baixados</AppText>
        <AppText variant="caption" color={palette.textMuted}>
          {bytes == null ? 'Consultando armazenamento…' : `${sizeLabel(bytes)} ocupados`}
        </AppText>
        {message ? <AppText variant="small" color={palette.dangerFg}>{message}</AppText> : null}
        {Platform.OS === 'web' ? <AppText variant="small" color={palette.textMuted}>A limpeza de PDFs fica disponível no aplicativo instalado.</AppText> : null}
      </View>
      <AppPressable
        accessibilityRole="button"
        accessibilityLabel="Apagar PDFs baixados"
        disabled={bytes == null || bytes === 0 || busy || Platform.OS === 'web'}
        onPress={confirmClear}
        style={() => [styles.button, { borderColor: palette.border, opacity: bytes == null || bytes === 0 || busy ? 0.5 : 1 }]}
      >
        <AppText variant="caption">{busy ? 'Apagando…' : 'Apagar PDFs'}</AppText>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  copy: { flex: 1, gap: space.xxs },
  button: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingHorizontal: space.md, borderWidth: 1, borderRadius: radius.button },
});
