import type {Configuration} from 'electron-builder';

// The certificate never leaves the Windows certificate store of the machine that builds the
// installer: only its thumbprint is passed in, and without it the installer is left unsigned.
const certificateThumbprint = process.env.ESTANTE_CERTIFICATE_SHA1;

const configuration: Configuration = {
  appId: 'io.github.finsther.estante',
  productName: 'Estante',
  directories: {
    output: 'release/${version}',
    buildResources: 'build',
  },
  files: ['out/**/*', 'package.json'],
  extraResources: [{from: 'src/main/infrastructure/database/migrations', to: 'migrations'}],
  win: {
    target: [{target: 'nsis', arch: ['x64']}],
    ...(certificateThumbprint !== undefined && {
      signtoolOptions: {
        certificateSha1: certificateThumbprint,
        signingHashAlgorithms: ['sha256'],
        rfc3161TimeStampServer: 'http://timestamp.digicert.com',
      },
    }),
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
