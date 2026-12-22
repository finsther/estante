export interface TranslatedText {
  readonly latam?: string | undefined;
  readonly spanish?: string | undefined;
  readonly english?: string | undefined;
}

// Steam repeats the English text in the languages a game is not translated to, and many games only have Spain's Spanish.
export function chooseSpanishText({latam, spanish, english}: TranslatedText): string | null {
  const writtenTexts = [latam, spanish, english].filter(text => text !== undefined && text !== '');
  return writtenTexts.find(text => text !== english) ?? writtenTexts[0] ?? null;
}
