import { Image, ActivityIndicator, Pressable, Text, TextInput, View } from '@/components/localized';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DriverIcon } from '@/components/driver/driver-icon';
import { driverAuthColors as c } from '@/constants/driver-theme';
import { useDriverAuth } from '@/stores/driver-auth';
import { validateDriverLogin, type LoginErrors } from '@/utils/login';

const helpContent = {
  forgot: { title: 'Quên mật khẩu?', message: 'Vui lòng liên hệ bộ phận hỗ trợ tài xế YMo để xác minh tài khoản và được hướng dẫn khôi phục mật khẩu.' },
  register: { title: 'Trở thành tài xế YMo', message: 'Chuẩn bị căn cước, giấy phép lái xe và giấy tờ phương tiện. Bộ phận hỗ trợ tài xế YMo sẽ hướng dẫn bạn đăng ký và hoàn tất hồ sơ.' },
  support: { title: 'Hỗ trợ tài xế', message: 'Bạn cần trợ giúp về tài khoản, hồ sơ hoặc đăng nhập? Hãy liên hệ bộ phận hỗ trợ tài xế YMo để được hướng dẫn.' },
};

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { signIn } = useDriverAuth();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const submitting = useRef(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState<'username' | 'password' | null>(null);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [failure, setFailure] = useState('');
  const [loading, setLoading] = useState(false);
  const [help, setHelp] = useState<keyof typeof helpContent | null>(null);
  const compact = height < 780;

  useEffect(() => {
    if (!help || Platform.OS !== 'web') return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setHelp(null); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [help]);

  async function submit() {
    if (submitting.current) return;
    const validation = validateDriverLogin(username, password);
    setErrors(validation); setFailure('');
    if (Object.keys(validation).length) return;
    Keyboard.dismiss(); submitting.current = true; setLoading(true);
    try { await signIn(username, password); }
    catch (error) { setFailure(error instanceof Error ? error.message : 'Đăng nhập chưa thành công. Vui lòng thử lại.'); }
    finally { submitting.current = false; setLoading(false); }
  }

  return (
    <View style={s.screen}>
      <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={s.screen} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          bounces={false} alwaysBounceVertical={false} overScrollMode="never" showsVerticalScrollIndicator={false}
          contentContainerStyle={[s.scroll, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.page}>
            <View style={s.brand}>
              <Image source={require('@/assets/images/ymo-driver-logo.png')} contentFit="contain"
                accessibilityLabel="YMo Driver" style={[s.logo, compact && s.logoCompact]} />
            </View>
            <View style={s.heading}>
              <Text accessibilityRole="header" style={s.title}>Đăng nhập</Text>
              <Text style={s.subtitle}>Dành cho tài xế YMo</Text>
            </View>

            <View style={[s.form, compact && s.formCompact]}>
              <Text nativeID="account-label" style={s.label}>Tài khoản</Text>
              <View style={[s.inputBox, focused === 'username' && s.inputFocused, !!errors.username && s.inputInvalid]}>
                <View style={s.inputIcon}><DriverIcon name="user" size={22} color={c.muted} /></View>
                <View style={s.divider} />
                <TextInput accessibilityLabel="Tài khoản" accessibilityLabelledBy="account-label" placeholder="Nhập tài khoản"
                  placeholderTextColor={c.placeholder} value={username} onChangeText={value => { setUsername(value); setErrors(e => ({ ...e, username: undefined })); setFailure(''); }}
                  onFocus={() => setFocused('username')} onBlur={() => setFocused(null)} autoCapitalize="none" autoCorrect={false}
                  autoComplete="username" textContentType="username" keyboardType="email-address" returnKeyType="next"
                  onSubmitEditing={() => passwordInput.current?.focus()} editable={!loading} maxLength={100} style={s.input} />
              </View>
              {errors.username ? <Text accessibilityRole="alert" style={s.fieldError}>{errors.username}</Text> : null}

              <Text nativeID="password-label" style={[s.label, s.passwordLabel]}>Mật khẩu</Text>
              <View style={[s.inputBox, focused === 'password' && s.inputFocused, !!errors.password && s.inputInvalid]}>
                <View style={s.inputIcon}><DriverIcon name="lock" size={22} color={c.muted} /></View>
                <View style={s.divider} />
                <TextInput ref={passwordInput} accessibilityLabel="Mật khẩu" accessibilityLabelledBy="password-label" placeholder="Nhập mật khẩu"
                  placeholderTextColor={c.placeholder} value={password} onChangeText={value => { setPassword(value); setErrors(e => ({ ...e, password: undefined })); setFailure(''); }}
                  onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} secureTextEntry={!visible}
                  autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
                  returnKeyType="go" onSubmitEditing={() => void submit()} editable={!loading} maxLength={72} style={s.input} />
                <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  accessibilityState={{ expanded: visible }} onPress={() => setVisible(value => !value)} style={s.eye}>
                  <DriverIcon name={visible ? 'eyeOff' : 'eye'} size={22} color={c.placeholder} />
                </Pressable>
              </View>
              {errors.password ? <Text accessibilityRole="alert" style={s.fieldError}>{errors.password}</Text> : null}

              <Pressable accessibilityRole="button" onPress={() => setHelp('forgot')} style={({ pressed }) => [s.forgot, pressed && s.pressed]}>
                <Text style={s.link}>Quên mật khẩu?</Text>
              </Pressable>
              {failure ? <Text accessibilityRole="alert" style={s.submitError}>{failure}</Text> : null}
              <Pressable accessibilityRole="button" accessibilityLabel="Đăng nhập" accessibilityState={{ disabled: loading, busy: loading }}
                disabled={loading} onPress={() => void submit()} style={({ pressed }) => [s.loginButton, pressed && s.buttonPressed, loading && s.buttonLoading]}>
                {loading ? <ActivityIndicator color={c.surface} size="small" /> : null}
                <Text style={s.loginText}>{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}</Text>
              </Pressable>
              <View style={s.register}>
                <Text style={s.registerPrompt}>Chưa có tài khoản?</Text>
                <Pressable accessibilityRole="button" onPress={() => setHelp('register')} style={({ pressed }) => [s.registerAction, pressed && s.pressed]}>
                  <Text style={s.registerLink}>Đăng ký ngay</Text>
                </Pressable>
              </View>
            </View>

            <View style={s.illustrationSpace} />
            <Image source={require('@/assets/images/driver-login-illustration.png')} contentFit="contain"
              style={s.illustration} accessible={false} />
            <Pressable accessibilityRole="button" onPress={() => setHelp('support')} style={({ pressed }) => [s.support, pressed && s.pressed]}>
              <DriverIcon name="headset" size={22} color={c.primary} />
              <Text style={s.supportText}>Hỗ trợ tài xế</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={help !== null} transparent animationType="fade" onRequestClose={() => setHelp(null)}>
        <Pressable style={s.scrim} accessibilityLabel="Đóng thông tin" onPress={() => setHelp(null)}>
          <Pressable style={s.dialog} accessibilityViewIsModal onPress={event => event.stopPropagation()}>
            <View style={s.helpIcon}><DriverIcon name="headset" size={28} color={c.primary} /></View>
            <Text accessibilityRole="header" style={s.dialogTitle}>{help ? helpContent[help].title : ''}</Text>
            <Text style={s.dialogText}>{help ? helpContent[help].message : ''}</Text>
            <Pressable accessibilityRole="button" onPress={() => setHelp(null)} style={s.dialogClose}><Text style={s.loginText}>Đã hiểu</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.surface },
  scroll: { flexGrow: 1, alignItems: 'center' },
  page: { flexGrow: 1, width: '100%', maxWidth: 440 },
  brand: { alignItems: 'center' },
  logo: { width: 210, height: 105 },
  logoCompact: { width: 180, height: 90 },
  heading: { alignItems: 'center', marginTop: 8 },
  title: { fontSize: 32, lineHeight: 42, fontWeight: '800', color: c.ink, letterSpacing: -0.8 },
  subtitle: { marginTop: 2, fontSize: 16, lineHeight: 24, color: c.muted },
  form: { paddingHorizontal: 20, marginTop: 30 },
  formCompact: { marginTop: 24 },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: c.ink, marginBottom: 6, marginLeft: 3 },
  passwordLabel: { marginTop: 14 },
  inputBox: { minHeight: 44, borderWidth: 1, borderColor: c.border, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  inputFocused: { borderColor: c.primary, backgroundColor: c.focus },
  inputInvalid: { borderColor: c.error },
  inputIcon: { width: 42, alignItems: 'center' },
  divider: { width: 1, height: 24, backgroundColor: '#E2E5EB' },
  input: { flex: 1, minWidth: 0, minHeight: 42, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: c.ink, outlineWidth: 0 },
  eye: { width: 44, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  fieldError: { marginTop: 5, marginLeft: 3, fontSize: 12, lineHeight: 18, color: c.error },
  forgot: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center', paddingLeft: 16 },
  link: { fontSize: 14, fontWeight: '500', color: c.primary },
  loginButton: { marginTop: 12, minHeight: 46, backgroundColor: c.primary, borderRadius: 9, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 10 },
  loginText: { color: c.surface, fontSize: 17, lineHeight: 24, fontWeight: '700' },
  buttonPressed: { backgroundColor: '#003FB4' },
  buttonLoading: { opacity: 0.75 },
  submitError: { color: c.error, fontSize: 13, lineHeight: 20, marginBottom: 4 },
  register: { marginTop: 10, minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 4 },
  registerPrompt: { color: c.ink, fontSize: 15, lineHeight: 22 },
  registerAction: { minHeight: 44, justifyContent: 'center' },
  registerLink: { color: c.primary, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  illustrationSpace: { flex: 1, minHeight: 8 },
  illustration: { width: '100%', aspectRatio: 2.7 },
  support: { minHeight: 48, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  supportText: { color: c.primary, fontSize: 14, lineHeight: 22, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  scrim: { flex: 1, padding: 24, backgroundColor: '#11264F66', justifyContent: 'center', alignItems: 'center' },
  dialog: { width: '100%', maxWidth: 360, padding: 24, borderRadius: 20, backgroundColor: c.surface },
  helpIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.focus, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  dialogTitle: { color: c.ink, fontSize: 21, fontWeight: '700', marginBottom: 12 },
  dialogText: { color: c.muted, fontSize: 15, lineHeight: 24 },
  dialogClose: { backgroundColor: c.primary, borderRadius: 9, minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
});
