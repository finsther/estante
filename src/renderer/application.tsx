import {useQuery} from '@tanstack/react-query';
import {channelNames} from '../shared/contract/channel-names';
import styles from './application.module.css';
import {messages} from './messages';

export function Application() {
  const applicationInformation = useQuery({
    queryKey: [channelNames.getApplicationInformation],
    queryFn: () => window.estante.getApplicationInformation(),
  });

  return (
    <main className={styles.applicationShell}>
      <h1 className={styles.title}>{messages.application.name}</h1>
      {applicationInformation.data && (
        <p className={styles.version}>
          {messages.application.version(applicationInformation.data.version)}
        </p>
      )}
    </main>
  );
}
