import {useQuery} from '@tanstack/react-query';
import {queryKeys} from '../../api/query-keys';
import {Icon} from '../../components/icon';
import {Page} from '../../components/page';
import {messages} from '../../messages';
import {LibraryFoldersCard} from './library-folders-card';
import {MetadataProviderCard} from './metadata-provider-card';
import {SteamLibraryCard} from './steam-library-card';
import {SystemCard} from './system-card';
import styles from './settings-screen.module.css';

function AboutCard() {
  const applicationInformation = useQuery({
    queryKey: queryKeys.applicationInformation,
    queryFn: () => window.estante.getApplicationInformation(),
  });

  return (
    <section className={styles.card} aria-labelledby="about-heading">
      <h2 id="about-heading" className={styles.cardHeading}>
        {messages.settings.about.heading}
      </h2>
      <div className={styles.row}>
        <Icon name="info" className={styles.rowIcon} />
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{messages.settings.about.applicationName}</span>
          {applicationInformation.data && (
            <span className={styles.rowSupportingText}>
              {messages.settings.about.version(applicationInformation.data.version)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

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
