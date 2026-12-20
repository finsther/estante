import styles from './executable-path.module.css';

function lastSeparatorIndex(path: string): number {
  return Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/'));
}

// The folder shrinks with an ellipsis so the file name, the part that identifies the game, stays whole.
export function ExecutablePath({path}: {path: string}) {
  const fileNameStart = lastSeparatorIndex(path) + 1;

  return (
    <span className={styles.executablePath} title={path}>
      <span className={styles.folder}>{path.slice(0, fileNameStart)}</span>
      <span className={styles.fileName}>{path.slice(fileNameStart)}</span>
    </span>
  );
}
