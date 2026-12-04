"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { ActionResult } from "@/lib/actions/crm";

/** One line of the quick search (⌘K). */
export type SearchEntry = {
  key: string;
  href: string;
  name: string;
  /** "Client", "Demande", "Intervenant". */
  kind: string;
  color: string;
  /** Lower-case text without accents the search runs on. */
  blob: string;
};

export type WorkspaceUser = { name: string; isStaff: boolean; isHelper: boolean };
export type WorkspaceCounts = { alerts: number; tasks: number; leads: number; clients: number; helpers: number };

type WorkspaceValue = {
  user: WorkspaceUser;
  counts: WorkspaceCounts;
  index: SearchEntry[];
  /** Demo mode: sample data, with the role the space is seen as. */
  demo: "admin" | "helper" | null;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
};

const Ctx = createContext<WorkspaceValue | null>(null);
const ToastCtx = createContext<(message: string) => void>(() => {});

export function WorkspaceProvider({
  user,
  counts,
  index,
  demo,
  children,
}: Pick<WorkspaceValue, "user" | "counts" | "index" | "demo"> & { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 3200);
  }, []);
  return (
    <Ctx.Provider value={{ user, counts, index, demo, navOpen, setNavOpen, searchOpen, setSearchOpen }}>
      <ToastCtx.Provider value={toast}>
        <div className={"app" + (navOpen ? " nav-open" : "")} onClick={(e) => navOpen && e.target === e.currentTarget && setNavOpen(false)}>
          {children}
        </div>
        {message ? (
          <div className="toast" role="status" aria-live="polite">
            {message}
          </div>
        ) : null}
      </ToastCtx.Provider>
    </Ctx.Provider>
  );
}

export function useWorkspace() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useWorkspace outside WorkspaceProvider");
  return value;
}

export const useToast = () => useContext(ToastCtx);

/**
 * Runs a server action and tells the user how it went: the action's own
 * message when it refuses, `done` when it worked.
 */
export function useAct() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = useCallback(
    (work: () => Promise<ActionResult>, options: { done?: string; then?: (result: ActionResult) => void; fail?: () => void } = {}) => {
      start(async () => {
        let result: ActionResult;
        try {
          result = await work();
        } catch {
          result = { error: "Connexion interrompue. Réessayez dans un instant." };
        }
        if (result.error) {
          toast(result.error);
          options.fail?.();
          return;
        }
        if (options.done) toast(options.done);
        options.then?.(result);
      });
    },
    [toast],
  );
  return [run, pending] as const;
}

export function Modal({
  title,
  icon,
  iconStyle,
  onClose,
  children,
  footer,
  className,
}: {
  title?: string;
  icon?: ReactNode;
  iconStyle?: CSSProperties;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal" + (className ? " " + className : "")} role="dialog" aria-modal="true" aria-label={title}>
        {title ? (
          <h2 className="mhead" style={iconStyle}>
            {icon}
            {title}
          </h2>
        ) : null}
        {children}
        {footer ? <div className="mf">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ConfirmModal({
  question,
  confirmLabel = "Supprimer",
  onConfirm,
  onClose,
}: {
  question: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      className="confirm"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button type="button" className="btn danger solid" onClick={onConfirm} autoFocus>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="q">{question}</p>
    </Modal>
  );
}
