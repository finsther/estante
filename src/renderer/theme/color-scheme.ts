import {
  argbFromHex,
  type DynamicColor,
  type DynamicScheme,
  hexFromArgb,
  Hct,
  MaterialDynamicColors,
  SchemeContent,
  SchemeTonalSpot,
} from '@material/material-color-utilities';

export const contrastLevels = {standard: 0, medium: 0.5, high: 1} as const;
export type ContrastLevel = keyof typeof contrastLevels;

export type ColorSource =
  {kind: 'gameImage'; seedColor: string} | {kind: 'chosenColor'; seedColor: string};

// Estante's own teal, worn until a game image gives the interface its colors.
export const defaultColorSource: ColorSource = {kind: 'gameImage', seedColor: '#009c9a'};

export type ColorScheme = Readonly<Record<string, string>>;

const dynamicColors = new MaterialDynamicColors();

const colorRoles: Record<string, DynamicColor> = {
  '--md-sys-color-primary': dynamicColors.primary(),
  '--md-sys-color-on-primary': dynamicColors.onPrimary(),
  '--md-sys-color-primary-container': dynamicColors.primaryContainer(),
  '--md-sys-color-on-primary-container': dynamicColors.onPrimaryContainer(),
  '--md-sys-color-secondary': dynamicColors.secondary(),
  '--md-sys-color-on-secondary': dynamicColors.onSecondary(),
  '--md-sys-color-secondary-container': dynamicColors.secondaryContainer(),
  '--md-sys-color-on-secondary-container': dynamicColors.onSecondaryContainer(),
  '--md-sys-color-tertiary': dynamicColors.tertiary(),
  '--md-sys-color-on-tertiary': dynamicColors.onTertiary(),
  '--md-sys-color-tertiary-container': dynamicColors.tertiaryContainer(),
  '--md-sys-color-on-tertiary-container': dynamicColors.onTertiaryContainer(),
  '--md-sys-color-surface': dynamicColors.surface(),
  '--md-sys-color-surface-container-lowest': dynamicColors.surfaceContainerLowest(),
  '--md-sys-color-surface-container-low': dynamicColors.surfaceContainerLow(),
  '--md-sys-color-surface-container': dynamicColors.surfaceContainer(),
  '--md-sys-color-surface-container-high': dynamicColors.surfaceContainerHigh(),
  '--md-sys-color-surface-container-highest': dynamicColors.surfaceContainerHighest(),
  '--md-sys-color-on-surface': dynamicColors.onSurface(),
  '--md-sys-color-on-surface-variant': dynamicColors.onSurfaceVariant(),
  '--md-sys-color-outline': dynamicColors.outline(),
  '--md-sys-color-outline-variant': dynamicColors.outlineVariant(),
  '--md-sys-color-inverse-surface': dynamicColors.inverseSurface(),
  '--md-sys-color-inverse-on-surface': dynamicColors.inverseOnSurface(),
  '--md-sys-color-inverse-primary': dynamicColors.inversePrimary(),
  '--md-sys-color-error': dynamicColors.error(),
  '--md-sys-color-on-error': dynamicColors.onError(),
  '--md-sys-color-error-container': dynamicColors.errorContainer(),
  '--md-sys-color-on-error-container': dynamicColors.onErrorContainer(),
  '--md-sys-color-scrim': dynamicColors.scrim(),
};

function createDynamicScheme(source: ColorSource, contrastLevel: ContrastLevel): DynamicScheme {
  const sourceColor = Hct.fromInt(argbFromHex(source.seedColor));
  const isDark = true;
  return source.kind === 'gameImage'
    ? new SchemeContent(sourceColor, isDark, contrastLevels[contrastLevel])
    : new SchemeTonalSpot(sourceColor, isDark, contrastLevels[contrastLevel]);
}

export function createColorScheme(source: ColorSource, contrastLevel: ContrastLevel): ColorScheme {
  const scheme = createDynamicScheme(source, contrastLevel);
  return Object.fromEntries(
    Object.entries(colorRoles).map(([propertyName, color]) => [
      propertyName,
      hexFromArgb(color.getArgb(scheme)),
    ]),
  );
}

export function applyColorScheme(colorScheme: ColorScheme, element: HTMLElement): void {
  for (const [propertyName, value] of Object.entries(colorScheme)) {
    element.style.setProperty(propertyName, value);
  }
}
