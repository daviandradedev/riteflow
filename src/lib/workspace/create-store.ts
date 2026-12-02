import {
  getWorkspaceStorage,
  notifyWorkspaceMutation,
} from "@/lib/workspace/storage-mode";

type WorkspaceStoreOptions<T> = {
  key: string;
  event: string;
  empty: T;
  parse: (raw: unknown) => T;
};

export type WorkspaceStore<T> = {
  read: () => T;
  write: (value: T, emitSync?: boolean) => void;
  invalidate: () => void;
  subscribe: (onStoreChange: () => void) => () => void;
};

export function createWorkspaceStore<T>({
  key,
  event,
  empty,
  parse,
}: WorkspaceStoreOptions<T>): WorkspaceStore<T> {
  let cache: T | null = null;
  let cacheStorage: Storage | null = null;

  function emit() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(event));
    }
  }

  function read(): T {
    const storage = getWorkspaceStorage();
    if (!storage) return empty;
    if (cache !== null && cacheStorage === storage) return cache;
    cacheStorage = storage;
    try {
      const raw = storage.getItem(key);
      cache = raw ? parse(JSON.parse(raw)) : empty;
      return cache;
    } catch {
      cache = empty;
      return cache;
    }
  }

  function write(value: T, emitSync = true) {
    const storage = getWorkspaceStorage();
    cache = value;
    cacheStorage = storage;
    try {
      storage?.setItem(key, JSON.stringify(value));
    } catch {
      cacheStorage = null;
    }
    emit();
    if (emitSync) notifyWorkspaceMutation();
  }

  function invalidate() {
    cache = null;
    cacheStorage = null;
    emit();
  }

  function subscribe(onStoreChange: () => void) {
    const onExternalStorage = () => {
      cache = null;
      cacheStorage = null;
      onStoreChange();
    };
    window.addEventListener("storage", onExternalStorage);
    window.addEventListener(event, onStoreChange);
    return () => {
      window.removeEventListener("storage", onExternalStorage);
      window.removeEventListener(event, onStoreChange);
    };
  }

  return { read, write, invalidate, subscribe };
}
