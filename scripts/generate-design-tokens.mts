import {readFileSync, writeFileSync} from 'node:fs';
import {z} from 'zod';

const SOURCE_PATH = 'design/tokens.json';
const OUTPUT_PATH = 'src/renderer/theme/tokens.css';
const SPRING_SAMPLE_COUNT = 40;

const namedValueSchema = z.object({name: z.string(), value: z.string()});
const typefaceSchema = z.enum(['brand', 'plain', 'mono']);
type Typeface = z.infer<typeof typefaceSchema>;

const designTokensSchema = z.object({
  color: z.object({
    themes: z.array(z.object({id: z.string()})),
    tokens: z.array(z.object({name: z.string(), value: z.record(z.string(), z.string())})),
  }),
  type: z.object({
    groups: z.array(
      z.object({
        family: typefaceSchema,
        styles: z.array(
          z.object({
            name: z.string(),
            fontSize: z.string(),
            lineHeight: z.string(),
            fontWeight: z.number(),
            family: typefaceSchema.optional(),
          }),
        ),
      }),
    ),
  }),
  spacing: z.object({tokens: z.array(namedValueSchema)}),
  radius: z.object({tokens: z.array(namedValueSchema)}),
  shadow: z.object({tokens: z.array(namedValueSchema)}),
  duration: z.object({tokens: z.array(namedValueSchema)}),
  easing: z.object({tokens: z.array(namedValueSchema)}),
});

const bundledTypefaces: Record<Typeface, string> = {
  brand: '"Bricolage Grotesque Variable", system-ui, sans-serif',
  plain: '"Manrope Variable", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
};

const contrastSelectors: Record<string, string> = {
  dark: ':root',
  'dark-medium': ":root[data-contrast='medium']",
  'dark-high': ":root[data-contrast='high']",
};

// The design system keeps short names for its preview pages; the code uses full ones.
const renamedTokens: Record<string, string> = {
  'rail-col': 'navigation-rail-width',
  'spring-fast-d': 'md-sys-motion-spring-fast-duration',
  'spring-default-d': 'md-sys-motion-spring-default-duration',
  'spring-effects-d': 'md-sys-motion-spring-effects-duration',
  'spring-fast': 'md-sys-motion-spring-fast',
  'spring-default': 'md-sys-motion-spring-default',
  'spring-effects': 'md-sys-motion-spring-effects',
};

const springs = [
  {token: 'spring-fast', durationToken: 'spring-fast-d', dampingRatio: 0.6, stiffness: 800},
  {token: 'spring-default', durationToken: 'spring-default-d', dampingRatio: 0.8, stiffness: 380},
  {token: 'spring-effects', durationToken: 'spring-effects-d', dampingRatio: 1, stiffness: 1600},
];

function cssPropertyName(tokenName: string): string {
  const spacingStep = /^s(\d+)$/.exec(tokenName)?.[1];
  if (spacingStep !== undefined) {
    return `spacing-${spacingStep}`;
  }
  return renamedTokens[tokenName] ?? tokenName;
}

function springPosition(seconds: number, dampingRatio: number, stiffness: number): number {
  const naturalFrequency = Math.sqrt(stiffness);
  const decay = Math.exp(-dampingRatio * naturalFrequency * seconds);
  if (dampingRatio >= 1) {
    return 1 - decay * (1 + naturalFrequency * seconds);
  }
  const dampedFrequency = naturalFrequency * Math.sqrt(1 - dampingRatio ** 2);
  return (
    1 -
    decay *
      (Math.cos(dampedFrequency * seconds) +
        ((dampingRatio * naturalFrequency) / dampedFrequency) * Math.sin(dampedFrequency * seconds))
  );
}

function springEasing(
  durationMilliseconds: number,
  dampingRatio: number,
  stiffness: number,
): string {
  const points = Array.from(Array(SPRING_SAMPLE_COUNT).keys(), index => {
    const seconds = (index / SPRING_SAMPLE_COUNT) * (durationMilliseconds / 1000);
    return Number(springPosition(seconds, dampingRatio, stiffness).toFixed(4));
  });
  return `linear(${[...points, 1].join(', ')})`;
}

function declarations(entries: [string, string][]): string {
  return entries.map(([name, value]) => `  --${name}: ${value};`).join('\n');
}

const designTokens = designTokensSchema.parse(JSON.parse(readFileSync(SOURCE_PATH, 'utf8')));

const valueByToken = new Map(
  [designTokens.duration, designTokens.easing].flatMap(group =>
    group.tokens.map(token => [token.name, token.value] as const),
  ),
);
const springEasings = new Map(
  springs.map(spring => {
    const duration = Number.parseFloat(valueByToken.get(spring.durationToken) ?? '');
    if (Number.isNaN(duration)) {
      throw new Error(`${SOURCE_PATH} has no duration for ${spring.durationToken}`);
    }
    return [spring.token, springEasing(duration, spring.dampingRatio, spring.stiffness)];
  }),
);

const sharedEntries: [string, string][] = [
  ...Object.entries(bundledTypefaces).map(([typeface, family]): [string, string] => [
    `md-ref-typeface-${typeface}`,
    family,
  ]),
  ...designTokens.type.groups.flatMap(group =>
    group.styles.flatMap((style): [string, string][] => {
      const prefix = `md-sys-typescale-${style.name}`;
      return [
        [
          prefix,
          `${String(style.fontWeight)} ${style.fontSize}/${style.lineHeight} var(--md-ref-typeface-${style.family ?? group.family})`,
        ],
        [`${prefix}-font`, `var(--md-ref-typeface-${style.family ?? group.family})`],
        [`${prefix}-size`, style.fontSize],
        [`${prefix}-line-height`, style.lineHeight],
        [`${prefix}-weight`, String(style.fontWeight)],
      ];
    }),
  ),
  ...[
    designTokens.spacing,
    designTokens.radius,
    designTokens.shadow,
    designTokens.duration,
    designTokens.easing,
  ].flatMap(group =>
    group.tokens.map((token): [string, string] => [
      cssPropertyName(token.name),
      springEasings.get(token.name) ?? token.value,
    ]),
  ),
];

const colorBlocks = designTokens.color.themes.map(theme => {
  const selector = contrastSelectors[theme.id];
  if (selector === undefined) {
    throw new Error(`${SOURCE_PATH} has a color theme this script does not know: ${theme.id}`);
  }
  const entries = designTokens.color.tokens.map((token): [string, string] => {
    const value = token.value[theme.id];
    if (value === undefined) {
      throw new Error(`${token.name} has no value for the ${theme.id} theme`);
    }
    return [token.name, value];
  });
  const sharedDeclarations = selector === ':root' ? `\n${declarations(sharedEntries)}` : '';
  return `${selector} {\n${declarations(entries)}${sharedDeclarations}\n}`;
});

writeFileSync(
  OUTPUT_PATH,
  `/* Generated from ${SOURCE_PATH} by scripts/generate-design-tokens.mts: run pnpm tokens instead of editing it. */\n\n${colorBlocks.join('\n\n')}\n`,
);
