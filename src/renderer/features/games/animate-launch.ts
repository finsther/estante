import {easingToken} from '../../components/easing-token';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

const DURATION_IN_MILLISECONDS = 500;

// Windows takes a while to show the game, so the button answers first.
export function animateLaunch(button: Element): void {
  if (prefersReducedMotion()) {
    return;
  }
  button.animate(
    [{boxShadow: '0 0 0 0 var(--md-sys-color-primary)'}, {boxShadow: '0 0 0 16px transparent'}],
    {
      duration: DURATION_IN_MILLISECONDS,
      easing: easingToken(button, '--md-sys-motion-easing-emphasized-decelerate'),
    },
  );
  button
    .querySelector('.material-symbols-rounded')
    ?.animate(
      [
        {translate: '0'},
        {translate: '75%', opacity: 0, offset: 0.4},
        {translate: '-75%', opacity: 0, offset: 0.41},
        {translate: '0'},
      ],
      {
        duration: DURATION_IN_MILLISECONDS,
        easing: easingToken(button, '--md-sys-motion-easing-emphasized'),
      },
    );
}
