import {Page} from '../../components/page';
import {messages} from '../../messages';
import {AboutCard} from './about-card';
import {LibraryFoldersCard} from './library-folders-card';
import {MetadataProviderCard} from './metadata-provider-card';
import {SteamLibraryCard} from './steam-library-card';
import {SystemCard} from './system-card';
import styles from './settings-screen.module.css';

export function SettingsScreen() {
  return (
    <Page title={messages.settings.title}>
      <div className={styles.settings}>
        <LibraryFoldersCard />
        <SteamLibraryCard />
        <MetadataProviderCard />
        <SystemCard />
        <AboutCard />
      </div>
    </Page>
  );
}
