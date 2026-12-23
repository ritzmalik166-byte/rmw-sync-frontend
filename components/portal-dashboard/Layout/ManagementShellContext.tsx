"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SidebarIcon } from "@/components/portal-dashboard/PortalSidebar";

/** A sidebar section the header can use for its title and sub-page tabs. */
export type ShellNavSection = {
  id: string;
  name: string;
  description?: string;
  icon?: SidebarIcon;
  /** Shown in the header's Settings popup instead of the sidebar. */
  inSettings?: boolean;
  group?: string;
  path?: string;
  children: { id: string; name: string; path?: string }[];
};

type ManagementShellContextValue = {
  navSections: ShellNavSection[];
  setNavSections: (sections: ShellNavSection[]) => void;
  appsPanelOpen: boolean;
  setAppsPanelOpen: (open: boolean) => void;
  toggleAppsPanel: () => void;
  closeAppsPanel: () => void;
};

const ManagementShellContext = createContext<ManagementShellContextValue | null>(
  null,
);

export function ManagementShellProvider({ children }: { children: ReactNode }) {
  const [appsPanelOpen, setAppsPanelOpen] = useState(false);
  const [navSections, setNavSections] = useState<ShellNavSection[]>([]);

  const toggleAppsPanel = useCallback(() => {
    setAppsPanelOpen((open) => !open);
  }, []);

  const closeAppsPanel = useCallback(() => {
    setAppsPanelOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      navSections,
      setNavSections,
      appsPanelOpen,
      setAppsPanelOpen,
      toggleAppsPanel,
      closeAppsPanel,
    }),
    [navSections, appsPanelOpen, toggleAppsPanel, closeAppsPanel],
  );

  return (
    <ManagementShellContext.Provider value={value}>
      {children}
    </ManagementShellContext.Provider>
  );
}

export function useManagementShell(): ManagementShellContextValue {
  const ctx = useContext(ManagementShellContext);
  if (!ctx) {
    throw new Error("useManagementShell must be used within ManagementShellProvider");
  }
  return ctx;
}

/** Safe when layout may not wrap with shell provider. */
export function useManagementShellOptional(): ManagementShellContextValue | null {
  return useContext(ManagementShellContext);
}
