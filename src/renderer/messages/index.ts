import {LANGUAGE_PARAMETER, type InterfaceLanguage} from '../../shared/model/interface-language';
import {englishMessages} from './en-US';
import {spanishMexicoMessages, type Messages} from './es-MX';

const messagesByLanguage: Record<InterfaceLanguage, Messages> = {
  'es-MX': spanishMexicoMessages,
  'en-US': englishMessages,
};

function isInterfaceLanguage(language: string | null): language is InterfaceLanguage {
  return language !== null && Object.hasOwn(messagesByLanguage, language);
}

const chosenLanguage = new URLSearchParams(window.location.search).get(LANGUAGE_PARAMETER);

export const messages =
  messagesByLanguage[isInterfaceLanguage(chosenLanguage) ? chosenLanguage : 'es-MX'];
