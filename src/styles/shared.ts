import { type CSSResult, css } from "lit";

export const sharedStyles: CSSResult = css`
  :host {
    box-sizing: border-box;
    font-family: var(--gz-font-sans);
    font-synthesis: none;
    -webkit-font-smoothing: antialiased;
  }

  :host([hidden]) {
    display: none !important;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
`;

export const reducedMotionStyles: CSSResult = css`
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`;
