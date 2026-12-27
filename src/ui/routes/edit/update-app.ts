const TIMEOUT_MS = 15_000;

const settled = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        resolve();
      }
    };
    worker.addEventListener('statechange', check);
    check();
  });

const installLatest = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  await registration?.update();
  const worker = registration?.installing ?? registration?.waiting ?? null;
  if (worker !== null) {
    await settled(worker);
  }
};

/**
 * Installs the latest version of the app, if there is a newer one. The page
 * must then reload to run it. Gives up quietly when the network fails or is too
 * slow.
 */
export async function updateApp(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return;
  }
  const timeout = new Promise<void>((resolve) => {
    setTimeout(resolve, TIMEOUT_MS);
  });
  try {
    await Promise.race([installLatest(), timeout]);
  } catch {
    // Reloading still helps: it shows the version already on the phone.
  }
}
