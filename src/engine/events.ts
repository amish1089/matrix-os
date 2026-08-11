/** Global event bus for real-time UI updates */

type EventType = "vault:changed" | "schedule:changed" | "metrics:changed" | "skill:executed";

interface EventPayload {
  "vault:changed": { fileIds?: string[] };
  "schedule:changed": {};
  "metrics:changed": {};
  "skill:executed": { skillId: string };
}

type Listener<T extends EventType> = (payload: EventPayload[T]) => void;

class EventBus {
  private listeners = new Map<EventType, Set<Listener<any>>>();

  on<T extends EventType>(event: T, listener: Listener<T>) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
    return () => this.off(event, listener);
  }

  off<T extends EventType>(event: T, listener: Listener<T>) {
    this.listeners.get(event)?.delete(listener);
  }

  emit<T extends EventType>(event: T, payload: EventPayload[T]) {
    this.listeners.get(event)?.forEach((fn) => fn(payload));
  }

  clear() {
    this.listeners.clear();
  }
}

export const eventBus = new EventBus();
