import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import type { Child } from '@/modules/auth/domain/entities/child';
import { useServices } from '@/di/services-provider';
import { useSession } from '@/modules/auth/ui/state/session-context';

interface ActiveChildContextValue {
  readonly activeChild: Child | null;
  /**
   * True while the child the device remembers is restored after sign-in, and
   * while `selectChild` fetches a child; screens wait instead of redirecting.
   */
  readonly isLoading: boolean;
  /** Fetches the child and makes it active; rejects when it can't be loaded. */
  selectChild(childId: string): Promise<void>;
  adoptChild(child: Child): void;
  /**
   * A household of one child skips the list: when no child is active yet (just
   * signed in), adopts that child and returns true. Once a child is active, the
   * list stays reachable to switch or add one.
   */
  adoptOnlyChild(children: readonly Child[]): boolean;
  /**
   * After the active child was deleted: `next` becomes active, or, with no
   * child left, none is and the device forgets the deleted one.
   */
  replaceActiveChild(next: Child | null): void;
  /** On sign-out: the device forgets the child too. */
  clearActiveChild(): void;
}

const ActiveChildContext = createContext<ActiveChildContextValue | null>(null);

export function ActiveChildProvider({ children }: PropsWithChildren) {
  const services = useServices();
  const { account } = useSession();
  const accountId = account?.id ?? null;
  const [activeChild, setActiveChild] = useState<Child | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  // The account whose remembered child was looked up. Derived on render, so
  // the very first render after the session is restored already waits.
  const [restoredFor, setRestoredFor] = useState<string | null>(null);
  const isLoading = isSelecting || (accountId !== null && restoredFor !== accountId);
  // Only the latest selection lands: an older answer arriving late is dropped.
  const latestSelection = useRef(0);

  useEffect(() => {
    if (!accountId) {
      return;
    }
    const selection = ++latestSelection.current;
    let cancelled = false;
    services.restoreActiveChild
      .execute(accountId)
      // An unreachable server restores nothing: the household list is where
      // the parent picks a child again.
      .catch(() => null)
      .then((child) => {
        if (cancelled) {
          return;
        }
        if (child && selection === latestSelection.current) {
          setActiveChild(child);
        }
        setRestoredFor(accountId);
      });
    return () => {
      cancelled = true;
    };
  }, [services, accountId]);

  const selectChild = useCallback(
    async (childId: string) => {
      const selection = ++latestSelection.current;
      const isLatest = () => selection === latestSelection.current;
      setIsSelecting(true);
      try {
        const child = await services.getChild.execute(childId);
        if (isLatest()) {
          setActiveChild(child);
          void services.rememberActiveChild.execute(child.id);
        }
      } catch (error) {
        if (isLatest()) {
          throw error;
        }
      } finally {
        if (isLatest()) {
          setIsSelecting(false);
        }
      }
    },
    [services],
  );

  const adoptChild = useCallback(
    (child: Child) => {
      latestSelection.current += 1;
      setIsSelecting(false);
      setActiveChild(child);
      void services.rememberActiveChild.execute(child.id);
    },
    [services],
  );

  const adoptOnlyChild = useCallback(
    (children: readonly Child[]) => {
      const [onlyChild] = children;
      if (activeChild || isLoading || children.length !== 1 || !onlyChild) {
        return false;
      }
      adoptChild(onlyChild);
      return true;
    },
    [activeChild, isLoading, adoptChild],
  );

  const replaceActiveChild = useCallback(
    (next: Child | null) => {
      if (next) {
        adoptChild(next);
        return;
      }
      // Unlike sign-out, the session stays: nothing is left to restore.
      latestSelection.current += 1;
      setIsSelecting(false);
      setActiveChild(null);
      void services.forgetActiveChild.execute();
    },
    [services, adoptChild],
  );

  const clearActiveChild = useCallback(() => {
    latestSelection.current += 1;
    setIsSelecting(false);
    setActiveChild(null);
    // The next sign-in, even of the same parent, looks the child up again.
    setRestoredFor(null);
    void services.forgetActiveChild.execute();
  }, [services]);

  const value = useMemo(
    () => ({
      activeChild,
      isLoading,
      selectChild,
      adoptChild,
      adoptOnlyChild,
      replaceActiveChild,
      clearActiveChild,
    }),
    [
      activeChild,
      isLoading,
      selectChild,
      adoptChild,
      adoptOnlyChild,
      replaceActiveChild,
      clearActiveChild,
    ],
  );

  return <ActiveChildContext.Provider value={value}>{children}</ActiveChildContext.Provider>;
}

export function useActiveChild(): ActiveChildContextValue {
  const context = useContext(ActiveChildContext);
  if (!context) {
    throw new Error('useActiveChild must be used within an ActiveChildProvider.');
  }
  return context;
}
