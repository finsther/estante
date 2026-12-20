import type {Configuration} from 'electron-builder';

const configuration: Configuration = {
  appId: 'io.github.finsther.estante',
  productName: 'Estante',
  directories: {
    output: 'release/${version}',
    buildResources: 'build',
  },
  files: ['out/**/*', 'package.json'],
  // better-sqlite3 ships Node-API binaries for every platform, so rebuilding it would only demand a C++ toolchain.
  npmRebuild: false,
  extraResources: [{from: 'src/main/infrastructure/database/migrations', to: 'migrations'}],
  win: {
    target: [{target: 'nsis', arch: ['x64']}],
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    installerLanguages: ['es_ES'],
    language: '3082',
    shortcutName: 'Estante',
    uninstallDisplayName: 'Estante',
    artifactName: 'Estante-${version}-instalador.${ext}',
  },
};

export default configuration;
