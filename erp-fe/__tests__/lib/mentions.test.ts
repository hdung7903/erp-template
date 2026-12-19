import { describe, it, expect } from 'vitest';
import { activeMentionQuery, filterCandidates, handleOf, insertMention, splitMentions } from '@/lib/mentions';

const members = [
  { userId: '1', fullName: 'Alice Nguyen', email: 'alice@corp.com' },
  { userId: '2', fullName: 'Bob Tran', email: 'Bob.Tran@corp.com' },
];

describe('mentions', () => {
  it('derives handle from email', () => {
    expect(handleOf('Bob.Tran@corp.com')).toBe('bob.tran');
  });

  it('detects an active @query at the caret', () => {
    expect(activeMentionQuery('hi @al', 6)).toEqual({ query: 'al', start: 3 });
    expect(activeMentionQuery('mail a@b', 8)).toBeNull();
    expect(activeMentionQuery('no mention', 10)).toBeNull();
  });

  it('filters candidates by handle or name', () => {
    expect(filterCandidates(members, 'bob').map((m) => m.userId)).toEqual(['2']);
    expect(filterCandidates(members, 'nguyen').map((m) => m.userId)).toEqual(['1']);
    expect(filterCandidates(members, '')).toHaveLength(2);
  });

  it('inserts the full handle', () => {
    expect(insertMention('hi @al there', 3, 6, 'alice')).toEqual({ text: 'hi @alice  there', caret: 10 });
  });

  it('highlights only server-confirmed mentions', () => {
    const segs = splitMentions('ping @alice, @ghost and @bob.tran.', [{ handle: 'alice' }, { handle: 'bob.tran' }]);
    expect(segs.filter((s) => s.mention).map((s) => s.text)).toEqual(['@alice', '@bob.tran']);
    expect(segs.map((s) => s.text).join('')).toBe('ping @alice, @ghost and @bob.tran.');
  });

  it('returns plain text without mentions', () => {
    expect(splitMentions('hello @x', [])).toEqual([{ text: 'hello @x', mention: false }]);
  });
});
