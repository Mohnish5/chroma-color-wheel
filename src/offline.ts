export function registerOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const url = new URL(import.meta.env.BASE_URL + 'sw.js', document.baseURI)
  void navigator.serviceWorker.register(url, { updateViaCache: 'none' }).catch(() => {
    // Color tools remain usable without offline storage.
  })
}
