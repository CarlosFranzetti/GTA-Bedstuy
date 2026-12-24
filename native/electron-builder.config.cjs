// electron-builder config. Signing and notarization are driven purely by environment secrets; with none set,
// the mac build is ad-hoc signed (scripts/adhoc-sign.cjs) and the Windows build is unsigned.
const haveMacCert = !!(process.env.CSC_LINK || process.env.CSC_NAME);
const haveNotary = !!(process.env.APPLE_ID && process.env.APPLE_APP_SPECIFIC_PASSWORD && process.env.APPLE_TEAM_ID);
// Installer names carry the commit (CI sets GTA_BUILD_ID to the short sha): GTA-Bed-Stuy-0.1.0-ab12cd3-mac-arm64.dmg
const id = /^[\w.-]+$/.test(process.env.GTA_BUILD_ID || '') ? `-${process.env.GTA_BUILD_ID}` : '';
module.exports = {
  appId: 'org.gtabedstuy.fantribute',
  productName: 'GTA Bed-Stuy',
  copyright: 'Non-commercial fan tribute. Not affiliated with Rockstar Games or Take-Two.',
  directories: { output: 'release', buildResources: 'build' },
  files: ['out/**/*', 'package.json'],
  extraResources: [{ from: 'web', to: 'web' }],
  afterSign: 'scripts/adhoc-sign.cjs',
  mac: {
    category: 'public.app-category.games',
    target: [{ target: 'dmg', arch: ['arm64'] }, { target: 'zip', arch: ['arm64'] }],
    icon: 'build/icon.png',
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    ...(haveMacCert ? {} : { identity: null }),
    notarize: haveMacCert && haveNotary,
  },
  dmg: { title: 'GTA Bed-Stuy' },
  win: {
    target: [{ target: 'nsis', arch: ['x64'] }, { target: 'portable', arch: ['x64'] }],
    icon: 'build/icon.png',
  },
  // Linux x64: an AppImage (one file, any distribution) and a .deb (Debian, Ubuntu, Mint). The maintainer address is a placeholder
  // that receives no mail: the package format requires one and the owner's address must never be in it.
  linux: {
    target: [{ target: 'AppImage', arch: ['x64'] }, { target: 'deb', arch: ['x64'] }],
    category: 'Game',
    icon: 'build/icon.png',
    executableName: 'gta-bedstuy',
    synopsis: 'Non-commercial fan tribute driving game',
    maintainer: 'GTA Bed-Stuy fan tribute <noreply@gta-bedstuy.vercel.app>',
    vendor: 'GTA Bed-Stuy fan tribute',
    syncDesktopName: true, // the running window is matched to its menu entry (package.json desktopName)
    publish: null, // no auto-update: without this the Linux build fails writing update files where it cannot tell the repository
  },
  // The static AppImage runtime: the older default one needs libfuse2, which current distributions no longer install.
  toolsets: { appimage: '1.0.3' },
  appImage: { artifactName: 'GTA-Bed-Stuy-${version}' + id + '-linux-x64.${ext}' },
  deb: { packageName: 'gta-bedstuy', artifactName: 'GTA-Bed-Stuy-${version}' + id + '-linux-x64.${ext}' },
  nsis: { oneClick: false, allowToChangeInstallationDirectory: true, perMachine: false, artifactName: 'GTA-Bed-Stuy-Setup-${version}' + id + '-win-${arch}.${ext}' },
  portable: { artifactName: 'GTA-Bed-Stuy-Portable-${version}' + id + '-win-${arch}.${ext}' },
  artifactName: 'GTA-Bed-Stuy-${version}' + id + '-mac-${arch}.${ext}',
};
