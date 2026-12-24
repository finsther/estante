export interface EpicProduct {
  readonly appName: string;
  readonly categories: readonly string[];
  readonly compatibleApps: readonly string[];
}

const UNREAL_ENGINE_APP_PREFIX = 'UE_';

function isInCategory(categories: readonly string[], name: string): boolean {
  return categories.some(category => category === name || category.startsWith(`${name}/`));
}

// Epic also installs add-ons, Unreal Engine and its plugins, and writes them down like games.
export function isEpicGame({appName, categories, compatibleApps}: EpicProduct): boolean {
  const isAddOn = isInCategory(categories, 'addons') && !categories.includes('addons/launchable');
  const isForUnrealEngine =
    appName.startsWith(UNREAL_ENGINE_APP_PREFIX) ||
    compatibleApps.some(compatibleApp => compatibleApp.startsWith(UNREAL_ENGINE_APP_PREFIX)) ||
    isInCategory(categories, 'engines') ||
    isInCategory(categories, 'plugins');
  return !isAddOn && !isForUnrealEngine;
}
