/**
 * Sign in with Google through Google's own button (Google Identity Services). Google hands the
 * ID token straight to this page, so its popup names this site, not the Supabase project; the
 * token then goes to Supabase with `signInWithIdToken` / `linkIdentity`.
 *
 * Where that can't work the app keeps the old redirect through Supabase: no client ID set
 * (local Supabase has no Google), the script blocked, or an iPhone Home Screen app, whose
 * popups can't report back to the page.
 */

interface GoogleId {
  initialize(config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    nonce: string;
    ux_mode: 'popup';
    use_fedcm_for_button?: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT = 'https://accounts.google.com/gsi/client';

const homeScreenIphone = () => (navigator as { standalone?: boolean }).standalone === true;

/** Whether Google's button should be tried here at all. */
export const googleButtonWanted = () => !!CLIENT_ID && !homeScreenIphone();

let loading: Promise<GoogleId> | null = null;

function loadScript(): Promise<GoogleId> {
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = SCRIPT;
    tag.async = true;
    tag.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('no google')));
    tag.onerror = () => {
      loading = null;
      tag.remove();
      reject(new Error('google script blocked'));
    };
    document.head.append(tag);
  });
  return loading;
}

/** A fresh nonce: Google gets its SHA-256, Supabase the original, and checks they match. */
async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { raw, hashed };
}

type OnToken = (token: string, nonce: string) => void;

/** The buttons on screen, newest last: Google keeps one callback per page, and the newest button answers. */
const listeners: OnToken[] = [];
let ready: Promise<GoogleId> | null = null;

/** Sets Google up once per page load, with one nonce for this page's buttons. */
function setUp(): Promise<GoogleId> {
  ready ??= Promise.all([loadScript(), makeNonce()]).then(([id, nonce]) => {
    id.initialize({
      client_id: CLIENT_ID!,
      callback: ({ credential }) => listeners.at(-1)?.(credential, nonce.raw),
      nonce: nonce.hashed,
      ux_mode: 'popup',
      use_fedcm_for_button: true,
    });
    return id;
  });
  ready.catch(() => (ready = null));
  return ready;
}

/**
 * Draws Google's button into `parent`; a click ends in `onToken` with the ID token and its nonce.
 * Throws when Google's script can't load, so the caller shows the redirect button instead.
 * Returns the undo, for when the button leaves the screen.
 */
export async function drawGoogleButton(parent: HTMLElement, text: 'continue_with' | 'signin', onToken: OnToken) {
  const id = await setUp();
  // the app's own theme choice wins over the system one (theme.ts)
  const chosen = document.documentElement.dataset.theme;
  const dark = chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  id.renderButton(parent, {
    // the app is in English; otherwise Google picks the visitor's language
    locale: 'en',
    type: 'standard',
    theme: dark ? 'filled_black' : 'outline',
    size: 'large',
    shape: 'pill',
    text,
    logo_alignment: 'center',
    width: Math.min(400, Math.max(200, parent.clientWidth)),
  });
  listeners.push(onToken);
  return () => {
    const at = listeners.lastIndexOf(onToken);
    if (at >= 0) listeners.splice(at, 1);
  };
}
