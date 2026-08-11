import { useEffect, useState } from "react";
import { vault } from "./vault";
import type { VaultFile } from "./types";
import { buildGraph, type Graph } from "./graph";

// Lightweight reactive hooks around the Vault singleton.

export function useVault(): VaultFile[] {
  const [, setTick] = useState(0);
  useEffect(() => {
    const off = vault.subscribe(() => setTick((t) => t + 1));
    return () => {
      off();
    };
  }, []);
  return vault.all();
}

export function useGraph(): Graph {
  const [g, setG] = useState<Graph>(() => buildGraph());
  useEffect(() => {
    const off = vault.subscribe(() => {
      setG(buildGraph());
    });
    return () => {
      off();
    };
  }, []);
  return g;
}

export { vault };
