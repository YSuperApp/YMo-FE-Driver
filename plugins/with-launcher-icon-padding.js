const { withFinalizedMod } = require('@expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

// Apply after Expo generates launcher resources so prebuild keeps this padding.
module.exports = function withLauncherIconPadding(config) {
  return withFinalizedMod(config, ['android', async (modConfig) => {
    const resources = path.join(modConfig.modRequest.platformProjectRoot, 'app/src/main/res');
    const foreground = `    <foreground>
        <inset android:drawable="@mipmap/ic_launcher_foreground"
            android:insetLeft="20%" android:insetTop="20%"
            android:insetRight="20%" android:insetBottom="20%"/>
    </foreground>`;

    for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
      const filename = path.join(resources, 'mipmap-anydpi-v26', name);
      const xml = await fs.readFile(filename, 'utf8');
      const updated = xml.replace(
        /[ \t]*<foreground\b[^>]*(?:\/>|>[\s\S]*?<\/foreground>)/,
        foreground,
      );
      if (updated === xml && !xml.includes('android:insetLeft="20%"')) {
        throw new Error(`Cannot add launcher padding: missing foreground in ${name}`);
      }
      await fs.writeFile(filename, updated);
    }

    return modConfig;
  }]);
};
