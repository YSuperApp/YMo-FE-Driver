import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet } from 'react-native';

import { ActivityIndicator, Pressable, Text, View } from '@/components/localized';
import { driverAuthColors, driverColors as c } from '@/constants/driver-theme';
import type { Language } from '@/i18n/language';
import { useLanguage } from '@/stores/language';

import { DriverIcon } from './driver-icon';

const languages: readonly { code: Language; title: string }[] = [{ code: 'vi', title: 'Tiếng Việt' }, { code: 'en', title: 'English' }];

export function LanguagePicker({ onClose }: { onClose: () => void }) {
  const { language, setLanguage } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const closeRef = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !saving.current) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const dismiss = () => { if (!saving.current) onClose(); };
  async function select(next: Language) {
    if (saving.current) return;
    if (next === language) { onClose(); return; }
    saving.current = true; setBusy(true); setError('');
    try { await setLanguage(next); onClose(); }
    catch { setError('Không thể lưu ngôn ngữ. Vui lòng thử lại.'); }
    finally { saving.current = false; setBusy(false); }
  }
  return <Modal transparent animationType="fade" onRequestClose={dismiss} onShow={() => closeRef.current?.focus()}>
    <View style={s.backdrop}>
      <Pressable accessible={false} focusable={false} onPress={dismiss} style={StyleSheet.absoluteFill} />
      <View role="dialog" aria-modal accessibilityLabel="Ngôn ngữ" accessibilityViewIsModal style={s.dialog}>
        <View style={s.header}><Text accessibilityRole="header" style={s.title}>Ngôn ngữ</Text><Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Đóng lựa chọn ngôn ngữ" disabled={busy} onPress={dismiss} style={s.close}><DriverIcon name="close" size={22} /></Pressable></View>
        <Text style={s.description}>Chọn ngôn ngữ hiển thị</Text>
        <View accessibilityRole="radiogroup" style={s.options}>
          {languages.map(option => <Pressable key={option.code} testID={`language-option-${option.code}`} accessibilityRole="radio" aria-checked={language === option.code} accessibilityState={{ checked: language === option.code, disabled: busy }} disabled={busy} onPress={() => select(option.code)} style={({ pressed }) => [s.option, language === option.code && s.selected, pressed && s.pressed]}>
            <View style={s.code}><Text translate={false} style={s.codeText}>{option.code.toUpperCase()}</Text></View>
            <View style={s.name}><Text translate={false} style={s.optionText}>{option.title}</Text>{option.code === 'vi' && <Text style={s.defaultText}>Mặc định</Text>}</View>
            <View style={[s.radio, language === option.code && s.radioSelected]}>{language === option.code && <View style={s.radioDot} />}</View>
          </Pressable>)}
        </View>
        {busy && <View style={s.saving}><ActivityIndicator color={c.primary} /><Text style={s.description}>Đang lưu…</Text></View>}
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#17233E66' },
  dialog: { width: '100%', maxWidth: 360, padding: 20, borderRadius: 20, backgroundColor: c.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flex: 1, color: c.ink, fontSize: 21, fontWeight: '800' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  description: { color: driverAuthColors.muted, fontSize: 13, lineHeight: 20 },
  options: { gap: 10, marginTop: 20 },
  option: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: c.border, borderRadius: 12 },
  selected: { borderColor: '#A3CAFF', backgroundColor: '#F4F9FF' },
  code: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
  codeText: { color: c.primary, fontWeight: '700', fontSize: 12 },
  name: { flex: 1, gap: 4 },
  optionText: { color: c.ink, fontSize: 15, fontWeight: '600' },
  defaultText: { color: c.secondary, fontSize: 11 },
  radio: { width: 20, height: 20, borderWidth: 1.5, borderColor: '#BAC5D8', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  radioSelected: { borderColor: c.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  saving: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  error: { marginTop: 14, color: driverAuthColors.error, fontSize: 13, lineHeight: 20 },
  pressed: { opacity: 0.65 },
});
