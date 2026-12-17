import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Content,
  Identity,
  StoredItem,
} from "../../../packages/shared/src/index.js";
import { api, ApiError } from "../lib/api.js";
import { decryptEntry, verifyKey, vaultKey } from "../lib/crypto.js";
export type Entry = StoredItem & { content?: Content; unreadable?: boolean };
type State = {
  identity: Identity | null;
  booting: boolean;
  unlocked: boolean;
  entries: Entry[];
  epoch: number;
  notice: string;
  key: React.MutableRefObject<CryptoKey | null>;
  generation: React.MutableRefObject<number>;
  lock: () => void;
  logout: () => Promise<void>;
  open: (identity: Identity, key: CryptoKey, expected: number) => Promise<void>;
  unlock: (password: string) => Promise<void>;
  refresh: () => Promise<void>;
  acceptSaved: (item: StoredItem, expected: number) => Promise<void>;
  removeSaved: (id: string, expected: number) => void;
};
const Context = createContext<State | null>(null);
export function VaultProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [booting, setBooting] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [epoch, setEpoch] = useState(0);
  const [notice, setNotice] = useState("");
  const key = useRef<CryptoKey | null>(null);
  const generation = useRef(0);
  const last = useRef(Date.now());
  const channel = useRef<BroadcastChannel | null>(null);
  const clear = useCallback(() => {
    generation.current++;
    key.current = null;
    setEntries([]);
    setUnlocked(false);
    setEpoch((v) => v + 1);
  }, []);
  const lock = useCallback(() => {
    clear();
    setNotice(
      "Vault locked. Unsaved drafts and generated passwords were cleared.",
    );
    channel.current?.postMessage("lock");
  }, [clear]);
  const expire = useCallback(() => {
    clear();
    setIdentity(null);
    setNotice("Session expired. Please log in.");
  }, [clear]);
  const load = useCallback(async (k: CryptoKey, expected: number) => {
    const { items } = await api<{ items: StoredItem[] }>("/vault/items");
    const decrypted = await Promise.all(
      items.map(async (item) => {
        try {
          return { ...item, content: await decryptEntry(k, item) };
        } catch {
          return { ...item, unreadable: true };
        }
      }),
    );
    if (generation.current === expected) setEntries(decrypted);
  }, []);
  const open = useCallback(
    async (who: Identity, k: CryptoKey, expected: number) => {
      await verifyKey(k, who.vault.verifier);
      await load(k, expected);
      if (generation.current !== expected) return;
      setIdentity(who);
      key.current = k;
      setUnlocked(true);
      setNotice("");
      last.current = Date.now();
    },
    [load],
  );
  const unlock = async (password: string) => {
    if (!identity) return;
    const expected = generation.current;
    const k = await vaultKey(password, identity.vault.vaultSalt);
    await open(identity, k, expected);
  };
  const refresh = async () => {
    if (key.current) await load(key.current, generation.current);
  };
  const acceptSaved = async (item: StoredItem, expected: number) => {
    if (!key.current || generation.current !== expected) return;
    const content = await decryptEntry(key.current, item);
    if (generation.current !== expected) return;
    setEntries((current) =>
      [
        { ...item, content },
        ...current.filter((entry) => entry.id !== item.id),
      ].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    );
  };
  const removeSaved = (id: string, expected: number) => {
    if (generation.current === expected)
      setEntries((current) => current.filter((entry) => entry.id !== id));
  };
  const logout = async () => {
    setBooting(true);
    clear();
    channel.current?.postMessage("logout");
    setIdentity(null);
    try {
      await api("/auth/logout", { method: "POST", body: {} });
      setNotice("Signed out.");
    } catch {
      setNotice(
        "Local vault cleared. Server sign-out could not be confirmed; retry sign-out or close the browser.",
      );
    } finally {
      setBooting(false);
    }
  };
  useEffect(() => {
    let active = true;
    const expected = generation.current;
    api<Identity>("/auth/me", { notify401: false })
      .then((who) => {
        if (active && expected === generation.current) setIdentity(who);
      })
      .catch((error) => {
        if (active && (!(error instanceof ApiError) || error.status !== 401))
          setNotice(
            "Session check failed. Check your connection and reload to retry.",
          );
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    const bc = new BroadcastChannel("securevault-lifecycle");
    channel.current = bc;
    bc.onmessage = (e) => {
      if (e.data === "lock") clear();
      if (e.data === "logout") {
        clear();
        setIdentity(null);
      }
    };
    window.addEventListener("session-expired", expire);
    return () => {
      active = false;
      bc.close();
      window.removeEventListener("session-expired", expire);
    };
  }, [clear, expire]);
  useEffect(() => {
    if (!unlocked) return;
    const check = () => {
      if (Date.now() - last.current >= 300000) {
        lock();
        return false;
      }
      return true;
    };
    const activity = () => {
      if (check()) last.current = Date.now();
    };
    const focus = () => {
      check();
    };
    ["pointerdown", "pointermove", "keydown", "touchstart"].forEach((e) =>
      window.addEventListener(e, activity, { passive: true }),
    );
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    const timer = setInterval(check, 1000);
    const session = setInterval(() => {
      void api("/auth/me").catch(() => {});
    }, 30000);
    return () => {
      clearInterval(timer);
      clearInterval(session);
      ["pointerdown", "pointermove", "keydown", "touchstart"].forEach((e) =>
        window.removeEventListener(e, activity),
      );
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [unlocked, lock]);
  return (
    <Context.Provider
      value={{
        identity,
        booting,
        unlocked,
        entries,
        epoch,
        notice,
        key,
        generation,
        lock,
        logout,
        open,
        unlock,
        refresh,
        acceptSaved,
        removeSaved,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useVault = () => {
  const value = useContext(Context);
  if (!value) throw new Error("Missing VaultProvider");
  return value;
};
