import { useRegisterSW } from 'virtual:pwa-register/react';
import { UpdateToast } from '@/components/update-toast';

/** Ogni quanto chiedere al server se c'è una versione nuova, con l'app aperta. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

/**
 * Registra il service worker (l'app si apre anche offline) e avvisa quando c'è una nuova versione:
 * si aggiorna solo quando l'utente lo chiede, così non si ricarica la pagina nel mezzo di una modifica.
 */
export function PwaUpdate() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => void registration.update(), CHECK_EVERY_MS);
    },
  });

  if (needRefresh) {
    return (
      <UpdateToast
        message="È disponibile una nuova versione di Diet App."
        actionLabel="Aggiorna"
        onAction={() => void updateServiceWorker(true)}
        onClose={() => setNeedRefresh(false)}
      />
    );
  }
  if (offlineReady) return <UpdateToast message="Diet App ora si apre anche senza connessione." onClose={() => setOfflineReady(false)} />;
  return null;
}
