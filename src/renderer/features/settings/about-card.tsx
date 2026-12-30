import {useQuery} from '@tanstack/react-query';
import type {ApplicationUpdate} from '../../../shared/model/application-update';
import {applicationUpdateQuery, useInstallApplicationUpdate} from '../../api/application-update';
import {queryKeys} from '../../api/query-keys';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {messages} from '../../messages';
import styles from './settings-screen.module.css';

const aboutMessages = messages.settings.about;
const updateMessages = aboutMessages.update;

function updateStatus(update: ApplicationUpdate): string {
  switch (update.status) {
    case 'downloading':
      return updateMessages.downloading(update.version, update.percentage);
    case 'ready':
      return updateMessages.ready(update.version);
    default:
      return updateMessages.statuses[update.status];
  }
}

function UpdateButton({status}: {status: ApplicationUpdate['status']}) {
  const installApplicationUpdate = useInstallApplicationUpdate();
  if (status === 'unavailable') {
    return null;
  }
  if (status === 'ready') {
    return (
      <Button
        variant="filled"
        iconName="restart_alt"
        onPress={() => {
          installApplicationUpdate.mutate();
        }}
      >
        {updateMessages.restart}
      </Button>
    );
  }
  return (
    <Button
      variant="outlined"
      iconName="refresh"
      isDisabled={status === 'checking' || status === 'downloading'}
      onPress={() => {
        void window.estante.checkForApplicationUpdate();
      }}
    >
      {updateMessages.check}
    </Button>
  );
}

function ApplicationUpdateRow() {
  const {data: update} = useQuery(applicationUpdateQuery);
  if (update === undefined) {
    return null;
  }
  return (
    <div className={styles.row}>
      <Icon name="update" className={styles.rowIcon} />
      <div className={styles.rowText}>
        <span className={styles.rowTitle}>{updateMessages.title}</span>
        <span className={styles.rowSupportingText}>{updateStatus(update)}</span>
      </div>
      <UpdateButton status={update.status} />
    </div>
  );
}

export function AboutCard() {
  const applicationInformation = useQuery({
    queryKey: queryKeys.applicationInformation,
    queryFn: () => window.estante.getApplicationInformation(),
  });

  return (
    <section className={styles.card} aria-labelledby="about-heading">
      <h2 id="about-heading" className={styles.cardHeading}>
        {aboutMessages.heading}
      </h2>
      <div className={styles.row}>
        <Icon name="info" className={styles.rowIcon} />
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>{aboutMessages.applicationName}</span>
          {applicationInformation.data && (
            <span className={styles.rowSupportingText}>
              {aboutMessages.version(applicationInformation.data.version)}
            </span>
          )}
        </div>
      </div>
      <ApplicationUpdateRow />
    </section>
  );
}
