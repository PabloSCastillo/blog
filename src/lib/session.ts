// Se reinicia cada vez que se carga la aplicación desde cero.
let sessionVerifiedInCurrentLoad = false;

export function markSessionVerified() {
  sessionVerifiedInCurrentLoad = true;
}

export function clearSessionVerified() {
  sessionVerifiedInCurrentLoad = false;
}

export function isSessionVerifiedInCurrentLoad(): boolean {
  return sessionVerifiedInCurrentLoad;
}
