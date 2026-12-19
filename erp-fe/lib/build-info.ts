export interface InfoResponse {
  app?: { name?: string; commit?: string; demoLockdown?: boolean };
  build?: { version?: string; time?: string };
}

export interface BuildDetails {
  name: string;
  version: string | null;
  commit: string | null;
  shortCommit: string | null;
  builtAt: string | null;
}

/** Normalises the actuator /info payload; "unknown"/"dev" commits are treated as absent-ish but kept. */
export function parseBuildInfo(info?: InfoResponse | null): BuildDetails {
  const commit = info?.app?.commit && info.app.commit !== 'unknown' ? info.app.commit : null;
  return {
    name: info?.app?.name ?? 'HDWorkspace',
    version: info?.build?.version ?? null,
    commit,
    shortCommit: commit ? commit.slice(0, 7) : null,
    builtAt: info?.build?.time ?? null,
  };
}
