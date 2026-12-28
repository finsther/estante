import {RouterProvider} from '@tanstack/react-router';
import {I18nProvider} from 'react-aria-components';
import {messages} from './messages';
import type {ApplicationRouter} from './routing/router';

export function Application({router}: {router: ApplicationRouter}) {
  return (
    <I18nProvider locale={messages.locale}>
      <RouterProvider router={router} />
    </I18nProvider>
  );
}
