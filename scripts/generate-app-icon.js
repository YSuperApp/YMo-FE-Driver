/* global __dirname */
const fs = require('node:fs/promises');
const path = require('node:path');
const { generateImageAsync, generateImageBackgroundAsync, compositeImagesAsync } = require('@expo/image-utils');

async function generateAppIcon() {
  const projectRoot = path.resolve(__dirname, '..');
  const { source } = await generateImageAsync({ projectRoot, cacheType: 'ymo-app-icon' }, {
    src: path.join(projectRoot, 'assets/images/ymo-driver-logo.png'),
    width: 980, height: 980, resizeMode: 'contain', backgroundColor: '#FFFFFF',
  });
  const background = await generateImageBackgroundAsync({
    width: 1024, height: 1024, resizeMode: 'contain', backgroundColor: '#FFFFFF',
  });
  const icon = await compositeImagesAsync({ foreground: source, background, x: 22, y: 22 });
  await fs.writeFile(path.join(projectRoot, 'assets/images/ymo-driver-icon.png'), icon);
}

generateAppIcon().catch(error => { console.error(error); process.exitCode = 1; });
