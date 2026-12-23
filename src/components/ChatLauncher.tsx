// The site's own button for the chat, used in place of the popup's (the popup's `hideLauncher`). On Netlify's free
// plan every page carries a "Powered by Netlify" badge in the bottom right corner, right where the popup's button
// sits, and taps on the button's lower part went to the badge. This button floats above the badge instead.
//
// While the chat is open the button fades out and leaves the tab order, since the chat has its own close button. It
// is not removed with `hidden`: a hidden button loses the focus before the module notes which element opened it, and
// on closing the module gives the focus back to that element.

import { WAVE_ARCS, WAVE_STROKE_WIDTH } from '@tensorpass/aiconnect-react/launcher';

const LABEL = 'Open the price assistant';

export function ChatLauncher({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="chat-launcher" aria-label={LABEL} title={LABEL} aria-haspopup="dialog"
      data-open={open || undefined} tabIndex={open ? -1 : undefined} onClick={onOpen}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth={WAVE_STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        focusable="false">
        {WAVE_ARCS.map((arc) => <path key={arc} d={arc} />)}
      </svg>
    </button>
  );
}
