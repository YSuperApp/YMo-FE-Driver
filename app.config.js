/* global __dirname */
const {existsSync} = require('node:fs');
const {join} = require('node:path');

module.exports = ({ config }) => {
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  const iosKey = process.env.GOOGLE_MAPS_IOS_API_KEY?.trim();
  const plugins = (config.plugins ?? []).filter(plugin => !['react-native-maps', 'expo-location', 'expo-audio', 'expo-asset', 'expo-notifications'].includes(typeof plugin === 'string' ? plugin : plugin[0]));
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim() || config.extra?.eas?.projectId;
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (existsSync(join(__dirname, 'google-services.json')) ? './google-services.json' : undefined);
  return {
    ...config,
    plugins: [
      ...plugins,
      'expo-asset',
      ['expo-notifications', {sounds: ['./assets/audio/driver_notification.mp3'], defaultChannel: 'driver_notifications_v1', color: '#075FFF'}],
      ['expo-audio', {microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false, enableBackgroundRecording: false}],
      ['react-native-maps', { ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}), ...(iosKey ? { iosGoogleMapsApiKey: iosKey } : {}) }],
      ['expo-location', {
        locationWhenInUsePermission: 'YMo Driver cần vị trí để hiển thị bản đồ và tìm chuyến gần bạn khi trực tuyến.',
        isIosBackgroundLocationEnabled: false, isAndroidBackgroundLocationEnabled: false, isAndroidForegroundServiceEnabled: false,
      }],
    ],
    android: {...config.android, ...(googleServicesFile ? {googleServicesFile} : {})},
    extra: { ...config.extra, ...(projectId ? {eas: {...config.extra?.eas, projectId}} : {}), maps: { androidConfigured: !!androidKey, iosGoogleConfigured: !!iosKey } },
  };
};
