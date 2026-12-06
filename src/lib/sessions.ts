import type { FluxStore } from '@unbound-app/api/flux';

type Session = { sessionId?: string; clientInfo?: { client?: string } };
export type Sessions = FluxStore & { getSessions(): Record<string, Session> | null };
