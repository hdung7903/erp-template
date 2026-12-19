export interface MentionCandidate {
  userId: string;
  fullName: string;
  email: string;
}

export interface MentionRef {
  handle: string;
  fullName?: string;
}

/** The mention handle of an email: the part before '@', lower-cased (matches the backend). */
export function handleOf(email: string): string {
  const at = email.indexOf('@');
  return (at < 0 ? email : email.slice(0, at)).toLowerCase();
}

/** If the caret sits right after an "@partial" token, returns the partial text and where the token starts. */
export function activeMentionQuery(text: string, caret: number): { query: string; start: number } | null {
  const before = text.slice(0, caret);
  const m = /(^|[^\w.@])@([A-Za-z0-9._-]{0,64})$/.exec(before);
  if (!m) return null;
  return { query: m[2].toLowerCase(), start: caret - m[2].length - 1 };
}

export function filterCandidates(candidates: MentionCandidate[], query: string, limit = 6): MentionCandidate[] {
  const q = query.toLowerCase();
  return candidates
    .filter((c) => !q || handleOf(c.email).includes(q) || c.fullName.toLowerCase().includes(q))
    .slice(0, limit);
}

/** Replaces the "@partial" token with the full "@handle " and returns the new text and caret position. */
export function insertMention(text: string, start: number, caret: number, handle: string) {
  const insert = `@${handle} `;
  return { text: text.slice(0, start) + insert + text.slice(caret), caret: start + insert.length };
}

export type Segment = { text: string; mention: boolean };

/** Splits comment text so that only real (server-confirmed) mentions are highlighted. */
export function splitMentions(content: string, mentions: MentionRef[] = []): Segment[] {
  const handles = new Set(mentions.map((m) => m.handle.toLowerCase()));
  if (handles.size === 0) return [{ text: content, mention: false }];
  const out: Segment[] = [];
  const re = /(^|[^\w.@])@([A-Za-z0-9][A-Za-z0-9._-]{0,63})/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    const raw = m[2];
    const trimmed = raw.replace(/[._-]+$/, '');
    if (!handles.has(trimmed.toLowerCase())) continue;
    const start = m.index + m[1].length;
    if (start > last) out.push({ text: content.slice(last, start), mention: false });
    out.push({ text: `@${trimmed}`, mention: true });
    last = start + 1 + trimmed.length;
    re.lastIndex = last;
  }
  if (last < content.length) out.push({ text: content.slice(last), mention: false });
  return out;
}
