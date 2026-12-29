import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import nativeReader from '../../../modules/studio-pdf/src/StudioPdfModule';
import type { RenderedPdfPage } from '../../../modules/studio-pdf/src/StudioPdf.types';

export function NativePdfPage({ uri, page, width }: { uri: string; page: number; width: number }) {
  const { palette } = useAppTheme();
  const [raster, setRaster] = useState<RenderedPdfPage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!nativeReader) return;
    let active = true;
    let completed: RenderedPdfPage | undefined;
    const removePage = (file: RenderedPdfPage) => {
      try { new File(file.uri).delete(); } catch { /* O cache do sistema é a última alternativa. */ }
    };
    void nativeReader.renderPage(uri, page, Math.round(width)).then((result) => {
      if (!active) {
        removePage(result);
        return;
      }
      completed = result;
      setRaster(result);
    }, () => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      if (completed) removePage(completed);
    };
  }, [page, uri, width]);

  return (
    <View style={[styles.page, { width }]}>
      {failed ? <AppText variant="caption" color={palette.dangerFg}>Não foi possível renderizar a página {page}.</AppText> :
        raster ? <Image source={{ uri: raster.uri }} resizeMode="contain" accessibilityLabel={`Página ${page}`}
          style={{ width, aspectRatio: raster.width / raster.height }} /> :
          <ActivityIndicator color={palette.actionPrimary} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { minHeight: 240, alignItems: 'center', justifyContent: 'center' },
});
