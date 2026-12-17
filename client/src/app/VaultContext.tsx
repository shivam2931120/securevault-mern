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
import { api, ApiError, invalidateApiRequests } from "../lib/api.js";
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
  open: (
    identity: Identity,
    key: CryptoKey,
    expected: number,
    announce?: boolean,
    isCurrent?: () => boolean,
  ) => Promise<void>;
  unlock: (password: string, isCurrent?: () => boolean) => Promise<void>;
  refresh: () => Promise<void>;
  acceptSaved: (item: StoredItem, expected: number) => Promise<void>;
  removeSaved: (id: string, expected: number) => void;
};
const lockNotice =
  "Vault locked. Unsaved drafts and generated passwords were cleared.";
const sameVault = (a: Identity, b: Identity) =>
  a.user.id === b.user.id &&
  a.vault.vaultSalt === b.vault.vaultSalt &&
  a.vault.protocolVersion === b.vault.protocolVersion &&
  a.vault.kdfIterations === b.vault.kdfIterations &&
  a.vault.verifier.iv === b.vault.verifier.iv &&
  a.vault.verifier.encryptedData === b.vault.verifier.encryptedData;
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
    invalidateApiRequests();
    generation.current++;
    key.current = null;
    setEntries([]);
    setUnlocked(false);
    setEpoch((v) => v + 1);
  }, []);
  const lock = useCallback(() => {
    clear();
    setNotice(lockNotice);
    channel.current?.postMessage("lock");
  }, [clear]);
  const expire = useCallback(() => {
    clear();
    setIdentity(null);
    setNotice("Session expired. Please log in.");
  }, [clear]);
  const load = useCallback(
    async (
      k: CryptoKey,
      expected: number,
      userId: string,
      isCurrent: () => boolean = () => true,
    ) => {
      const { items } = await api<{ items: StoredItem[] }>("/vault/items", {
        expectedUserId: userId,
      });
      const decrypted = await Promise.all(
        items.map(async (item) => {
          try {
            return { ...item, content: await decryptEntry(k, item) };
          } catch {
            return { ...item, unreadable: true };
          }
        }),
      );
      if (generation.current === expected && isCurrent()) setEntries(decrypted);
    },
    [],
  );
  const open = useCallback(
    async (
      who: Identity,
      k: CryptoKey,
      expected: number,
      announce = false,
      isCurrent: () => boolean = () => true,
    ) => {
      if (generation.current !== expected || !isCurrent()) return;
      if (announce) channel.current?.postMessage("lock");
      await verifyKey(k, who.vault.verifier);
      if (generation.current !== expected || !isCurrent()) return;
      await load(k, expected, who.user.id, isCurrent);
      if (generation.current !== expected || !isCurrent()) return;
      setIdentity(who);
      key.current = k;
      setUnlocked(true);
      setNotice("");
      last.current = Date.now();
    },
    [load],
  );
  const unlock = async (
    password: string,
    isCurrent: () => boolean = () => true,
  ) => {
    if (!identity) return;
    const expected = generation.current;
    const who = await api<Identity>("/auth/me");
    if (generation.current !== expected || !isCurrent()) return;
    if (!sameVault(identity, who)) {
      clear();
      setIdentity(who);
      setNotice("Account changed. Unlock the current account.");
      return;
    }
    if (who.vault.protocolVersion !== 1 || who.vault.kdfIterations !== 600000)
      throw new Error("Unsupported vault protocol.");
    const k = await vaultKey(password, who.vault.vaultSalt);
    await open(who, k, expected, false, isCurrent);
  };
  const refresh = async () => {
    if (key.current && identity)
      await load(key.current, generation.current, identity.user.id);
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
      if (e.data === "lock") {
        clear();
        setNotice(lockNotice);
      }
      if (e.data === "logout") {
        clear();
        setIdentity(null);
      }
    };
    window.addEventListener("session-expired", expire);
    return () => {
      active = false;
      invalidateApiRequests();
      generation.current++;
      key.current = null;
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

    return () => {
      clearInterval(timer);
      ["pointerdown", "pointermove", "keydown", "touchstart"].forEach((e) =>
        window.removeEventListener(e, activity),
      );
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [unlocked, lock]);
  useEffect(() => {
    if (!identity) return;
    const expected = generation.current;
    const checkSession = () => {
      void api<Identity>("/auth/me")
        .then((who) => {
          if (generation.current !== expected || sameVault(identity, who))
            return;
          clear();
          setIdentity(who);
          setNotice("Account changed. Unlock the current account.");
        })
        .catch(() => {});
    };
    const session = setInterval(checkSession, 30000);
    window.addEventListener("focus", checkSession);
    return () => {
      clearInterval(session);
      window.removeEventListener("focus", checkSession);
    };
  }, [identity, clear, epoch]);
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
