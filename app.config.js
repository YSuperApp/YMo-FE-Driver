module.exports = ({ config }) => {
  const androidKey = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  const iosKey = process.env.GOOGLE_MAPS_IOS_API_KEY?.trim();
  const plugins = (config.plugins ?? []).filter(plugin => !['react-native-maps', 'expo-location'].includes(typeof plugin === 'string' ? plugin : plugin[0]));
  return {
    ...config,
    plugins: [
      ...plugins,
      ['react-native-maps', { ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}), ...(iosKey ? { iosGoogleMapsApiKey: iosKey } : {}) }],
      ['expo-location', {
        locationWhenInUsePermission: 'YMo Driver cần vị trí để hiển thị bản đồ và tìm chuyến gần bạn khi trực tuyến.',
        isIosBackgroundLocationEnabled: false, isAndroidBackgroundLocationEnabled: false, isAndroidForegroundServiceEnabled: false,
      }],
    ],
    extra: { ...config.extra, maps: { androidConfigured: !!androidKey, iosGoogleConfigured: !!iosKey } },
  };
};
