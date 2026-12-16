import { useContext } from 'react';
import { DataContext, type DataContextValue } from './DataProvider';

/** Modalità attiva e azioni per entrare o uscire dalla demo. */
export function useSession(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useSession va usato dentro <DataProvider>');
  return context;
}
