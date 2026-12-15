import {useState, type ReactNode} from 'react';
import styles from './page.module.css';

interface PageProperties {
  title: string;
  supportingText?: string;
  toolbar?: ReactNode;
  children: ReactNode;
}

export function Page({title, supportingText, toolbar, children}: PageProperties) {
  const [isContentScrolled, setIsContentScrolled] = useState(false);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {supportingText !== undefined && (
          <p className={styles.supportingText} aria-live="polite">
            {supportingText}
          </p>
        )}
      </header>
      {toolbar !== undefined && (
        <div className={styles.toolbar} data-content-scrolled={isContentScrolled || undefined}>
          {toolbar}
        </div>
      )}
      <div
        className={styles.content}
        onScroll={event => {
          setIsContentScrolled(event.currentTarget.scrollTop > 4);
        }}
      >
        {children}
      </div>
    </div>
  );
}
