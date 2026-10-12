// Pushadressen die browsers uitgeven. Zonder controle kon een gebruiker een willekeurig adres opgeven
// waar de server dan (elke ochtend) een bericht naartoe stuurt.
const ALLOWED_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

export function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    return ALLOWED_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

const KEY = /^[A-Za-z0-9_-]{16,200}={0,2}$/;

export function isValidPushKey(value: string): boolean {
  return KEY.test(value);
}
