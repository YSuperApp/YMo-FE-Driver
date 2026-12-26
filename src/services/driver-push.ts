import type {DriverAuthSession} from './driver-auth';
import type {PushTarget} from './driver-push-core';

export type PushCallbacks = {received: () => void; tapped: (target: PushTarget) => void; status: (value: string) => void};
// Metro selects the native implementation on phones; web keeps its existing SignalR feed.
export async function startDriverPush(_session: DriverAuthSession, callbacks: PushCallbacks, _signal: AbortSignal): Promise<() => void> {
  callbacks.status('unsupported'); return () => {};
}
