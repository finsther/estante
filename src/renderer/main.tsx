import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/manrope';
import '@fontsource-variable/jetbrains-mono';
import 'material-symbols/rounded.css';
import './theme/tokens.css';
import './theme/global.css';
import './theme/color-transition.css';
import {QueryClientProvider} from '@tanstack/react-query';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {createQueryClient} from './api/create-query-client';
import {Application} from './application';
import {messages} from './messages';
import {createApplicationRouter} from './routing/router';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('index.html is missing the #root element');
}

document.documentElement.lang = messages.locale;

const queryClient = createQueryClient();
const router = createApplicationRouter();

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Application router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
