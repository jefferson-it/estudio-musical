import { ArrowSquareOutIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { APP_NAME, APP_VERSION, BRAND_NAME, SITE_LABEL, SITE_URL } from '@/constants/identity';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, radius, space } from '@/theme/tokens';
import { openExternalUrl } from '@/utils/external-url';

type HomeFooterProps = { onOpenTerms:()=>void; onOpenPrivacy:()=>void; onOpenCookies:()=>void };

export function HomeFooter({onOpenTerms,onOpenPrivacy,onOpenCookies}:HomeFooterProps) {
  const {palette}=useAppTheme();
  return <View style={styles.footer}>
    <View style={[styles.rule,{backgroundColor:palette.borderMuted}]}/>
    <View style={styles.links}>
      <FooterLink label="Termos" testID="footer-terms-link" onPress={onOpenTerms}/>
      <FooterLink label="Privacidade" testID="footer-privacy-link" onPress={onOpenPrivacy}/>
      <FooterLink label="Cookies" testID="footer-cookies-link" onPress={onOpenCookies}/>
      <AppPressable testID="footer-site-link" accessibilityRole="link" accessibilityLabel={SITE_LABEL} onPress={()=>void openExternalUrl(SITE_URL)} style={()=>styles.link}>
        <AppText variant="caption" color={palette.link}>{SITE_LABEL}</AppText><ArrowSquareOutIcon size={12} color={palette.link} weight="regular"/>
      </AppPressable>
    </View>
    <View style={styles.credits}>
      <Credit label="Leo" role="dono do projeto original" url="https://instagram.com/leo_bianchini1"/>
      <Credit label="Otavio Andre Campos" role="auxiliar" url="https://instagram.com/o_tavio.ac"/>
      <Credit label="Jefferson" role="desenvolvedor" url="https://instagram.com/jeff.silva_souza"/>
    </View>
    <AppText variant="caption" color={palette.textMuted} center>{BRAND_NAME} · {APP_NAME} v{APP_VERSION}</AppText>
    <AppText variant="small" color={palette.textMuted} center style={styles.notice}>Projeto independente, sem vínculo institucional com a CCB.</AppText>
  </View>;
}

function Credit({label,role,url}:{label:string;role:string;url:string}) {
  const {palette}=useAppTheme();
  return <AppPressable accessibilityRole="link" accessibilityLabel={`${label}, ${role}. Abrir Instagram.`} onPress={()=>void openExternalUrl(url)} style={()=>styles.credit}>
    <AppText variant="caption" color={palette.link}>{label}</AppText>
    <AppText variant="small" color={palette.textMuted}>{role}</AppText>
  </AppPressable>;
}
function FooterLink({label,testID,onPress}:{label:string;testID:string;onPress:()=>void}) {
  const {palette}=useAppTheme();
  return <AppPressable testID={testID} accessibilityRole="button" onPress={onPress} style={()=>styles.link}><AppText variant="caption" color={palette.link}>{label}</AppText></AppPressable>;
}
const styles=StyleSheet.create({
  footer:{alignItems:'center',gap:space.xs,paddingTop:space.md},
  rule:{width:56,height:2,borderRadius:radius.pill,marginBottom:space.xs},
  links:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center',columnGap:space.xs},
  link:{minHeight:layout.minTouchTarget,flexDirection:'row',alignItems:'center',gap:space.xxs,paddingHorizontal:space.sm},
  credits:{width:'100%',flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:space.lg,paddingTop:space.xs},
  credit:{alignItems:'center',justifyContent:'center',minHeight:layout.minTouchTarget,gap:0,paddingHorizontal:space.xs},
  notice:{maxWidth:760},
});
