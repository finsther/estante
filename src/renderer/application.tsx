import {useQuery} from '@tanstack/react-query';
import {queryKeys} from './api/query-keys';
import styles from './application.module.css';
import {LibraryScreen} from './features/library/library-screen';
import {messages} from './messages';

export function Application() {
  const applicationInformation = useQuery({
    queryKey: queryKeys.applicationInformation,
    queryFn: () => window.estante.getApplicationInformation(),
  });

  return (
    <main className={styles.applicationShell}>
      <header className={styles.header}>
        <h1 className={styles.title}>{messages.application.name}</h1>
        {applicationInformation.data && (
          <p className={styles.version}>
            {messages.application.version(applicationInformation.data.version)}
          </p>
        )}
      </header>
      <LibraryScreen />
    </main>
  );
}
