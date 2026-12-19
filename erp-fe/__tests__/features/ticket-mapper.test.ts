import { describe, it, expect } from 'vitest';
import { mapDtoToTicket } from '@/features/tickets/mapper';
import type { TicketDto } from '@/services/ticket';

const base = {
  id: 't1', title: 'T', category: 'ACCOUNT', priority: 'HIGH', status: 'OPEN',
  creatorName: 'A', creatorEmail: 'a@x.io', createdAt: '2026-01-01',
} as unknown as TicketDto;

describe('mapDtoToTicket', () => {
  it('normalises null/empty optional fields to undefined or empty string', () => {
    const t = mapDtoToTicket({ ...base, description: null, assigneeName: null, fileUrl: '' } as unknown as TicketDto);
    expect(t.description).toBe('');
    expect(t.assigneeName).toBeUndefined();
    expect(t.fileUrl).toBeUndefined();
    expect(t.comments).toEqual([]);
    expect(t.timeline).toEqual([]);
    expect(t.creatorRole).toBe('STAFF');
  });

  it('maps comments and timeline', () => {
    const t = mapDtoToTicket({
      ...base,
      comments: [{ id: 'c', senderName: 'S', content: 'hi', createdAt: 'x' }],
      timeline: [{ id: 'e', title: 'Opened', description: null, createdAt: 'y', status: 'DONE' }],
    } as unknown as TicketDto);
    expect(t.comments[0]).toMatchObject({ senderName: 'S', senderRole: 'USER', content: 'hi' });
    expect(t.timeline[0]).toMatchObject({ title: 'Opened', description: '', time: 'y', status: 'DONE' });
  });
});
