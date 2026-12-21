import {Link} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
import styles from './metadata-source-link.module.css';

interface MetadataSourceLinkProperties {
  game: GameSummary;
  className?: string;
}

// RAWG's terms ask for a link to it wherever its data is shown.
export function MetadataSourceLink({game, className}: MetadataSourceLinkProperties) {
  const showMessage = useSnackbarStore(state => state.showMessage);
  if (game.metadata === null) {
    return null;
  }
  const {provider} = game.metadata;

  return (
    <Link
      className={classNames(styles.link, className)}
      aria-label={messages.gameMetadata.openSource(provider, game.name)}
      onPress={() => {
        void window.estante.openGameSourcePage({gameId: game.id, provider}).then(result => {
          if (!result.ok) {
            showMessage(messages.gameMetadata.sourceUnavailable);
          }
        });
      }}
    >
      {messages.gameMetadata.source(provider)}
      <Icon name="open_in_new" className={styles.icon} />
    </Link>
  );
}
