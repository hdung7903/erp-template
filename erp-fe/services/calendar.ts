'use client';

import { apiFetch } from '@/lib/api-client';
import type { Require, Schemas } from '@/types/api';

export type ParticipantDto = Require<Schemas['ParticipantDto'], 'userId' | 'fullName' | 'email'> & {
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'TENTATIVE';
};

export type EventDto = Omit<
  Require<Schemas['EventDto'], 'id' | 'title' | 'startTime' | 'endTime' | 'createdById' | 'creatorName'>,
  'participants'
> & {
  eventType: 'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL';
  participants: ParticipantDto[];
};

export interface CreateEventRequest {
  title: string;
  description?: string;
  location?: string;
  eventType: 'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL';
  startTime: string; // ISO DateTime
  endTime: string; // ISO DateTime
  projectId?: string;
  participantIds?: string[];
}

export const calendarService = {
  createEvent: (request: CreateEventRequest) => {
    return apiFetch<EventDto>('/api/v1/calendar/events', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  getEvents: (start: string, end: string, location?: string) => {
    return apiFetch<EventDto[]>('/api/v1/calendar/events', {
      method: 'GET',
      params: { start, end, location },
    });
  },

  deleteEvent: (id: string) => {
    return apiFetch<void>(`/api/v1/calendar/events/${id}`, {
      method: 'DELETE',
    });
  },

  respondToEvent: (id: string, status: 'ACCEPTED' | 'DECLINED' | 'TENTATIVE') => {
    return apiFetch<EventDto>(`/api/v1/calendar/events/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  },
};
