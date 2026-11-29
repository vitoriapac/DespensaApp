import type { State } from './types';

/** Versão lida do provedor; parent identifica a versão usada na gravação. */
export interface RemoteState {
  state: State;
  updated: number;
  parent?: number;
}

/** Os provedores devem rejeitar gravações que não possam ser concluídas. */
export interface SyncAdapter {
  get(): Promise<RemoteState | null>;
  set(json: string, updated: number, parent: number): Promise<void>;
  photo?(id: string, source: string | null): Promise<string | void>;
}
