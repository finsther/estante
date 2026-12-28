import type {GameStore} from '../../../shared/model/game';

export const storeIconNames: Record<GameStore, string> = {
  local: 'folder',
  steam: 'storefront',
  epic: 'storefront',
  gog: 'storefront',
};
