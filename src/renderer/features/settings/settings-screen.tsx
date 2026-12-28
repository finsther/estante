import {Page} from '../../components/page';
import {messages} from '../../messages';
import {AboutCard} from './about-card';
import {CoverProviderCard} from './cover-provider-card';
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
        <CoverProviderCard />
        <SystemCard />
        <AboutCard />
      </div>
    </Page>
  );
}
