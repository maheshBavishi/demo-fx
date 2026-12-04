// Allow CSS custom properties (e.g. "--reveal-transform") in React style objects.
import 'react';

declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
