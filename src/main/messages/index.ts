import type {InterfaceLanguage} from '../../shared/model/interface-language';
import {englishMainProcessMessages} from './en-US';
import {spanishMainProcessMessages, type MainProcessMessages} from './es-MX';

export type {MainProcessMessages} from './es-MX';

export const mainProcessMessages: Record<InterfaceLanguage, MainProcessMessages> = {
  'es-MX': spanishMainProcessMessages,
  'en-US': englishMainProcessMessages,
};
