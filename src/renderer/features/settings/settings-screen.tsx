import {Page} from '../../components/page';
import {messages} from '../../messages';
import {AboutCard} from './about-card';
import {CoverProviderCard} from './cover-provider-card';
import {LibraryBackupCard} from './library-backup-card';
import {LibraryFoldersCard} from './library-folders-card';
import {MetadataProviderCard} from './metadata-provider-card';
import {StoreLibrariesCard} from './store-libraries-card';
import {SystemCard} from './system-card';
import styles from './settings-screen.module.css';

export function SettingsScreen() {
  return (
    <Page title={messages.settings.title}>
      <div className={styles.settings} data-stacked-rows>
        <LibraryFoldersCard />
        <StoreLibrariesCard />
        <MetadataProviderCard />
        <CoverProviderCard />
        <SystemCard />
        <LibraryBackupCard />
        <AboutCard />
      </div>
    </Page>
  );
}
