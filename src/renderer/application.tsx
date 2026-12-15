import {RouterProvider} from '@tanstack/react-router';
import type {ApplicationRouter} from './routing/router';

export function Application({router}: {router: ApplicationRouter}) {
  return <RouterProvider router={router} />;
}
