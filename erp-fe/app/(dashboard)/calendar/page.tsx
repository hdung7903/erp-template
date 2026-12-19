'use client';

import { format } from 'date-fns';
import { useAsyncEffect } from '@/hooks/use-async-effect';
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarDays, MapPin, Clock, Plus, Users, CheckCircle2, Sparkles, Calendar } from 'lucide-react';
import { toast } from 'sonner';

interface CalendarEvent {
  id: string;
  title: string;
  type: 'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL';
  room: string;
  date: string;
  time: string;
  participants: number;
}

import { calendarService } from '@/services/calendar';
import { useI18n } from '@/lib/i18n';
import { tr } from '@/lib/i18n/runtime';

interface CalendarEvent {
  id: string;
  title: string;
  type: 'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL';
  room: string;
  date: string;
  time: string;
  participants: number;
  description?: string;
}

export default function CalendarPage() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [selectedRoomFilter, setSelectedRoomFilter] = useState('ALL');
  const [currentMonth, setCurrentMonth] = useState(() => format(new Date(), 'yyyy-MM'));
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [upcomingViewMode, setUpcomingViewMode] = useState<'DAY' | 'ALL'>('DAY');
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<CalendarEvent | null>(null);
  const [, setIsLoading] = useState(false);
  const [, setIsSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<'COMPANY_EVENT' | 'PROJECT_MEETING' | 'PERSONAL'>('PROJECT_MEETING');
  const [room, setRoom] = useState(t('calendar.meetingRoomA'));
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [time, setTime] = useState('10:00 - 11:00');
  const [participants, setParticipants] = useState('5');

  // State for events
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Load events from database via API
  const loadEvents = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [year, month] = currentMonth.split('-').map(Number);
      const startStr = `${year}-${month < 10 ? '0' + month : month}-01T00:00:00`;
      const lastDay = new Date(year, month, 0).getDate();
      const endStr = `${year}-${month < 10 ? '0' + month : month}-${lastDay < 10 ? '0' + lastDay : lastDay}T23:59:59`;

      const data = await calendarService.getEvents(startStr, endStr, selectedRoomFilter);
      
      const mapped = data.map(evt => {
        const startT = evt.startTime.split('T')[1].substring(0, 5);
        const endT = evt.endTime.split('T')[1].substring(0, 5);
        return {
          id: evt.id,
          title: evt.title,
          type: evt.eventType,
          room: evt.location || tr('calendar.meetingRoomA'),
          date: evt.startTime.split('T')[0],
          time: `${startT} - ${endT}`,
          participants: evt.participants ? evt.participants.length : 1,
          description: evt.description
        };
      });

      setEvents(mapped);
    } catch (err) {
      console.error('Failed to load events', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentMonth, selectedRoomFilter]);

  // Fetch events when month or room filter changes
  useAsyncEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date || !time) {
      toast.error(t('calendar.pleaseFillInThe'));
      return;
    }

    const [startHour, endHour] = time.split(' - ');
    const startTime = `${date}T${startHour}:00`;
    const endTime = `${date}T${endHour}:00`;

    try {
      setIsSubmitting(true);
      await calendarService.createEvent({
        title,
        description: t('calendar.discussProjectProgressAnd'),
        location: room,
        eventType,
        startTime,
        endTime,
        participantIds: []
      });

      toast.success(t('calendar.roomAndMeetingBooked'), {
        icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
      });

      setOpen(false);
      setTitle('');
      loadEvents(); // Reload actual database events
    } catch (err) {
      // Error is already toasted by apiFetch
    } finally {
      setIsSubmitting(false);
    }
  };

  const getEventBadge = (type: CalendarEvent['type']) => {
    switch (type) {
      case 'COMPANY_EVENT':
        return <Badge className="bg-rose-500/15 border-rose-500/30 text-rose-400 dark:bg-rose-950/40 border shadow-none font-bold text-[9px] px-2 py-0.5 rounded-md">{t('calendar.companyEvent')}</Badge>;
      case 'PROJECT_MEETING':
        return <Badge className="bg-indigo-500/15 border-indigo-500/30 text-indigo-400 dark:bg-indigo-950/40 border shadow-none font-bold text-[9px] px-2 py-0.5 rounded-md">{t('calendar.projectMeeting')}</Badge>;
      case 'PERSONAL':
      default:
        return <Badge className="bg-zinc-500/15 border-zinc-500/30 text-zinc-400 dark:bg-zinc-900/40 border shadow-none font-bold text-[9px] px-2 py-0.5 rounded-md">{t('calendar.personalCalendar')}</Badge>;
    }
  };

  const getPriorityLeftBorder = (type: CalendarEvent['type']) => {
    switch (type) {
      case 'COMPANY_EVENT': return 'border-l-4 border-l-rose-500';
      case 'PROJECT_MEETING': return 'border-l-4 border-l-indigo-500';
      case 'PERSONAL': return 'border-l-4 border-l-zinc-500';
      default: return '';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
              <Calendar className="h-5 w-5" />
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white">{t('nav.calendar')}</h2>
          </div>
          <p className="text-xs text-zinc-400">
            {t('calendar.bookPhysicalMeetingRooms')}
          </p>
        </div>

        {/* Create Booking Event Dialog */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold gap-1.5 py-3.5 px-5 text-xs shadow-lg shadow-white/5 uppercase tracking-wider shrink-0 self-start sm:self-auto">
              <Plus className="h-4 w-4" /> {t('calendar.scheduleBookRoom')}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg rounded-2xl dark:border-zinc-900 dark:bg-zinc-950 p-0 gap-0 shadow-2xl border-zinc-800">
            <form onSubmit={handleBooking}>
              <div className="p-6 pb-4 border-b border-zinc-900">
                <DialogHeader>
                  <DialogTitle className="text-base font-extrabold text-zinc-200 flex items-center gap-2">
                    <Sparkles className="h-4.5 w-4.5 text-indigo-400" />
                    {t('calendar.scheduleMeetingBookRoom')}
                  </DialogTitle>
                  <DialogDescription className="text-xxs text-zinc-400">
                    {t('calendar.theSystemAutomaticallyChecks')}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="p-6 space-y-4">
                {/* Row 1: Title and Room */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-title" className="text-xs font-semibold text-zinc-300">{t('calendar.meetingTitle')}</Label>
                    <Input
                      id="evt-title"
                      placeholder={t('calendar.eGSprint6')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs focus-visible:ring-1 focus-visible:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-room" className="text-xs font-semibold text-zinc-300">{t('calendar.selectAMeetingRoom')}</Label>
                    <Select value={room} onValueChange={setRoom}>
                      <SelectTrigger id="evt-room" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs">
                        <SelectValue placeholder={t('calendar.selectARoom')} />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                        <SelectItem value={t('calendar.meetingRoomA')}>{t('calendar.meetingRoomA6')}</SelectItem>
                        <SelectItem value={t('calendar.meetingRoomB')}>{t('calendar.meetingRoomB12')}</SelectItem>
                        <SelectItem value={t('calendar.mainHall')}>{t('calendar.mainHall100People')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Row 2: Type and Participants */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900">
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-type" className="text-xs font-semibold text-zinc-300">{t('calendar.meetingType')}</Label>
                    <Select
                      value={eventType}
                      onValueChange={(val) => setEventType(val as CalendarEvent['type'])}
                    >
                      <SelectTrigger id="evt-type" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs">
                        <SelectValue placeholder={t('calendar.selectAType')} />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                        <SelectItem value="PROJECT_MEETING">{t('calendar.scrumProjectMeeting')}</SelectItem>
                        <SelectItem value="COMPANY_EVENT">{t('calendar.companyWideEvent')}</SelectItem>
                        <SelectItem value="PERSONAL">{t('calendar.privateCalendar')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-part" className="text-xs font-semibold text-zinc-300">{t('calendar.numberOfAttendees')}</Label>
                    <Input
                      id="evt-part"
                      type="number"
                      value={participants}
                      onChange={(e) => setParticipants(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs font-mono focus-visible:ring-1 focus-visible:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Row 3: Date and Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900">
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-date" className="text-xs font-semibold text-zinc-300">{t('calendar.meetingDate')}</Label>
                    <Input
                      id="evt-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs focus-visible:ring-1 focus-visible:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="evt-time" className="text-xs font-semibold text-zinc-300">{t('common.time')}</Label>
                    <Select value={time} onValueChange={setTime}>
                      <SelectTrigger id="evt-time" className="w-full rounded-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs">
                        <SelectValue placeholder={t('calendar.selectTime')} />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 text-xs border-zinc-800">
                        <SelectItem value="09:00 - 09:30">09:00 - 09:30</SelectItem>
                        <SelectItem value="10:00 - 11:00">10:00 - 11:00</SelectItem>
                        <SelectItem value="14:00 - 15:30">14:00 - 15:30</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-zinc-900 bg-zinc-950/20 flex gap-3 justify-end rounded-b-2xl">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 text-xs font-semibold border-zinc-800"
                >
                  {t('common.cancel2')}
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-600 font-bold gap-1.5 px-6 text-xs"
                >
                  {t('calendar.checkConflictsBookNow')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Mock Calendar Grid */}
        <Card className="lg:col-span-2 overflow-hidden dark:border-zinc-800 dark:bg-zinc-950/40 shadow-xl rounded-2xl">
          <CardHeader className="pb-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <CardTitle className="text-base font-bold text-zinc-100">
                  {t('calendar.monthView', { month: currentMonth.split('-')[1], year: currentMonth.split('-')[0] })}
                </CardTitle>
                <CardDescription className="text-xxs text-zinc-400">{t('calendar.clickADateTo')}</CardDescription>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-xxs font-semibold text-zinc-300 whitespace-nowrap">{t('calendar.selectMonth')}</span>
                  <input
                    type="month"
                    value={currentMonth}
                    onChange={(e) => {
                      setCurrentMonth(e.target.value);
                      setSelectedDate(`${e.target.value}-01`);
                    }}
                    className="h-8 px-2.5 rounded-xl text-xxs border border-zinc-850 bg-zinc-900/60 text-zinc-200 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500/50 cursor-pointer transition-all hover:bg-zinc-850 hover:border-zinc-700/60"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xxs font-semibold text-zinc-300 whitespace-nowrap">{t('calendar.filterRooms')}</span>
                  <Select value={selectedRoomFilter} onValueChange={setSelectedRoomFilter}>
                    <SelectTrigger className="w-[150px] h-8 rounded-xl text-xxs border border-zinc-850 bg-zinc-900/60 text-zinc-200 font-medium hover:bg-zinc-850 hover:border-zinc-700/60 transition-all focus:ring-1 focus:ring-indigo-500/50">
                      <SelectValue placeholder={t('calendar.allRooms')} />
                    </SelectTrigger>
                    <SelectContent className="dark:bg-zinc-950 dark:border-zinc-900 border-zinc-800 text-xxs">
                      <SelectItem value="ALL">{t('calendar.allMeetingRooms')}</SelectItem>
                      <SelectItem value={t('calendar.meetingRoomA')}>{t('calendar.meetingRoomA')}</SelectItem>
                      <SelectItem value={t('calendar.meetingRoomB')}>{t('calendar.meetingRoomB')}</SelectItem>
                      <SelectItem value={t('calendar.mainHall')}>{t('calendar.mainHall')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4 pt-0">
            {/* Unified Calendar Grid Container */}
            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/20 overflow-hidden shadow-2xl">
              {/* Weekdays header - contained visually inside the grid card */}
              <div className="grid grid-cols-7 bg-zinc-900/60 border-b border-zinc-800/80 text-center py-3 text-[10px] font-black uppercase tracking-widest text-zinc-400">
                <span>{t('calendar.wd.mon')}</span>
                <span>{t('calendar.wd.tue')}</span>
                <span>{t('calendar.wd.wed')}</span>
                <span>{t('calendar.wd.thu')}</span>
                <span>{t('calendar.wd.fri')}</span>
                <span>{t('calendar.wd.sat')}</span>
                <span>{t('calendar.wd.sun')}</span>
              </div>

              {/* Grid of days with 1px border separator gap */}
              <div className="grid grid-cols-7 gap-px bg-zinc-850/60">
                {(() => {
                  const [year, month] = currentMonth.split('-').map(Number);
                  
                  // Get the first day of the month
                  const firstDayOfMonth = new Date(year, month - 1, 1);
                  // getDay() is 0 for Sunday, 1 for Monday, etc.
                  // Map to: Monday -> 0, Tuesday -> 1, ..., Sunday -> 6
                  let startDayIndex = firstDayOfMonth.getDay() - 1;
                  if (startDayIndex === -1) startDayIndex = 6;

                  const daysInMonth = new Date(year, month, 0).getDate();
                  
                  // Render empty padding cells for weekdays before 1st of the month
                  const paddingCells = Array.from({ length: startDayIndex }).map((_, idx) => (
                    <div
                      key={`empty-${idx}`}
                      className="bg-zinc-950/20 min-h-[96px]"
                    />
                  ));

                  const dayCells = Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const dateStr = `${currentMonth}-${dayNum < 10 ? '0' + dayNum : dayNum}`;
                    const dayEvents = events.filter(
                      (evt) => evt.date === dateStr && (selectedRoomFilter === 'ALL' || evt.room === selectedRoomFilter)
                    );
                    const hasEvent = dayEvents.length > 0;
                    const isSelected = selectedDate === dateStr;

                    const maxVisibleEvents = 2;
                    const visibleEvents = dayEvents.slice(0, maxVisibleEvents);
                    const extraEventsCount = dayEvents.length - maxVisibleEvents;

                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setUpcomingViewMode('DAY');
                        }}
                        className={`flex flex-col h-24 p-2 transition-all duration-200 select-none cursor-pointer group ${
                          isSelected
                            ? 'bg-indigo-950/25 dark:bg-indigo-950/30'
                            : 'bg-zinc-950/35 hover:bg-zinc-900/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[10px] font-extrabold h-5 w-5 flex items-center justify-center rounded-full transition-all ${
                            isSelected
                              ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                              : 'text-zinc-400 group-hover:text-zinc-200'
                          }`}>
                            {dayNum}
                          </span>
                        </div>
                        {hasEvent && (
                          <div className="space-y-0.5 w-full mt-auto">
                            {visibleEvents.map((evt) => {
                              const isCompany = evt.type === 'COMPANY_EVENT';
                              const isProject = evt.type === 'PROJECT_MEETING';
                              return (
                                <div
                                  key={evt.id}
                                  className={`text-[8px] leading-tight px-1.5 py-0.5 rounded-md truncate font-extrabold text-left border ${
                                    isCompany
                                      ? 'bg-rose-500/10 text-rose-400 dark:text-rose-400 border-rose-500/20'
                                      : isProject
                                      ? 'bg-indigo-500/10 text-indigo-400 dark:text-indigo-400 border-indigo-500/20'
                                      : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                                  }`}
                                  title={`${evt.title} (${evt.time} - ${evt.room})`}
                                >
                                  {evt.title}
                                </div>
                              );
                            })}
                            {extraEventsCount > 0 && (
                              <div className="text-[8px] font-black text-indigo-400 pl-1 text-left mt-0.5 animate-pulse">
                                {t('calendar.moreEvents', { n: extraEventsCount })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  });

                  return [...paddingCells, ...dayCells];
                })()}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming events list - Premium Segmented Control & Glass Event Cards */}
        <Card className="dark:border-zinc-900 dark:bg-zinc-950/40 shadow-xl rounded-2xl">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-extrabold text-zinc-100">{t('calendar.meetingsEvents')}</CardTitle>
              
              {/* Premium Slider Segmented Control */}
              <div className="flex bg-zinc-900/60 border border-zinc-800/60 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setUpcomingViewMode('DAY')}
                  className={`px-3 py-1.5 text-[9.5px] font-bold rounded-lg transition-all duration-300 cursor-pointer ${
                    upcomingViewMode === 'DAY'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-500 hover:text-zinc-350'
                  }`}
                >
                  {t('calendar.selectedDate')}
                </button>
                <button
                  type="button"
                  onClick={() => setUpcomingViewMode('ALL')}
                  className={`px-3 py-1.5 text-[9.5px] font-bold rounded-lg transition-all duration-300 cursor-pointer ${
                    upcomingViewMode === 'ALL'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-500 hover:text-zinc-350'
                  }`}
                >
                  {t('common.all')}
                </button>
              </div>
            </div>
            <CardDescription className="text-xxs text-zinc-400">
              {upcomingViewMode === 'DAY' ? t('calendar.meetingRoomLogFor', { selectedDate }) : t('calendar.showingAllUpcomingMeetings')}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-4 pb-4 pt-2.5 space-y-4 max-h-[500px] overflow-y-auto">
            {(() => {
              const filteredDisplayedEvents = events
                .filter((evt) => selectedRoomFilter === 'ALL' || evt.room === selectedRoomFilter)
                .filter((evt) => upcomingViewMode === 'ALL' || evt.date === selectedDate);

              if (filteredDisplayedEvents.length === 0) {
                return (
                  <div className="flex flex-col items-center justify-center py-16 text-center space-y-3.5 border border-dashed border-zinc-900 rounded-2xl bg-zinc-950/20">
                    <div className="h-10 w-10 rounded-full bg-zinc-900 flex items-center justify-center border border-zinc-800">
                      <CalendarDays className="h-5 w-5 text-zinc-500" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xxs font-extrabold text-zinc-400">{t('calendar.noMeetings')}</p>
                      <p className="text-[10px] text-zinc-500 max-w-[200px] leading-relaxed">
                        {t('calendar.noEventsFoundOn')}
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        setDate(selectedDate);
                        setOpen(true);
                      }}
                      size="xs"
                      className="rounded-xl text-[10px] py-2 h-8 bg-white text-zinc-950 hover:bg-zinc-200 transition-all font-bold px-4 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> {t('calendar.bookNow')}
                    </Button>
                  </div>
                );
              }              return filteredDisplayedEvents.map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => setSelectedDetailEvent(evt)}
                  className={`flex flex-col gap-2 p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 backdrop-blur-sm hover:border-zinc-700/80 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-pointer ${getPriorityLeftBorder(evt.type)}`}
                >
                  <div className="flex items-center justify-between">
                    {getEventBadge(evt.type)}
                  </div>
                  <h4 className="text-xs font-bold text-zinc-200 leading-snug">{evt.title}</h4>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-zinc-400 font-semibold mt-1.5">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      {evt.date.split('-').reverse().join('/')}
                    </span>
                    <span className="flex items-center gap-1 border-l border-zinc-800 pl-2">
                      <Clock className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      {evt.time}
                    </span>
                    <span className="flex items-center gap-1 border-l border-zinc-800 pl-2">
                      <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      {evt.room}
                    </span>
                    <span className="flex items-center gap-1 border-l border-zinc-800 pl-2">
                      <Users className="h-3.5 w-3.5 text-emerald-450 shrink-0" />
                      {t('calendar.peopleCount', { n: evt.participants })}
                    </span>
                  </div>
                </div>
              ));
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Meeting Details Dialog */}
      <Dialog open={!!selectedDetailEvent} onOpenChange={(open) => !open && setSelectedDetailEvent(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl dark:border-zinc-800 dark:bg-zinc-950 p-6 shadow-2xl border-zinc-850">
          {selectedDetailEvent && (
            <div className="space-y-4">
              <DialogHeader className="border-b border-zinc-900/60 pb-3">
                <div className="flex items-center justify-between">
                  {getEventBadge(selectedDetailEvent.type)}
                </div>
                <DialogTitle className="text-sm font-bold text-zinc-200 mt-2">
                  {selectedDetailEvent.title}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3 text-zinc-400">
                  <Clock className="h-4 w-4 text-indigo-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-zinc-500 font-semibold uppercase">{t('common.time')}</p>
                    <p className="font-semibold text-zinc-300">
                      {t('calendar.dateAndTime', { date: selectedDetailEvent.date.split('-').reverse().join('/'), time: selectedDetailEvent.time })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-zinc-400 border-t border-zinc-900/60 pt-2.5">
                  <MapPin className="h-4 w-4 text-amber-450 shrink-0" />
                  <div>
                    <p className="text-[10px] text-zinc-500 font-semibold uppercase">{t('calendar.locationMeetingRoom')}</p>
                    <p className="font-semibold text-zinc-300">{selectedDetailEvent.room}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-zinc-400 border-t border-zinc-900/60 pt-2.5">
                  <Users className="h-4 w-4 text-emerald-450 shrink-0" />
                  <div>
                    <p className="text-[10px] text-zinc-500 font-semibold uppercase">{t('calendar.attendees')}</p>
                    <p className="font-semibold text-zinc-300">{t('calendar.officialMembers', { n: selectedDetailEvent.participants })}</p>
                  </div>
                </div>
                
                <div className="border-t border-zinc-900/60 pt-2.5">
                  <p className="text-[10px] text-zinc-500 font-semibold uppercase mb-1">{t('calendar.meetingAgenda')}</p>
                  <p className="text-[11px] text-zinc-400 leading-relaxed bg-zinc-900/40 p-2.5 rounded-lg border border-zinc-900">
                    {t('calendar.discussProjectProgressSync')}
                  </p>
                </div>
              </div>

              <div className="flex justify-between gap-3 border-t border-zinc-900/60 pt-4 mt-2">
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      await calendarService.deleteEvent(selectedDetailEvent.id);
                      toast.success(t('calendar.meetingCancelledSuccessfully'));
                      setSelectedDetailEvent(null);
                      loadEvents();
                    } catch (err) {}
                  }}
                  className="rounded-xl px-4 text-xxs h-9 bg-rose-950/20 text-rose-400 border-rose-900/50 hover:bg-rose-900/30 font-bold transition-all border"
                >
                  {t('calendar.cancelMeeting')}
                </Button>
                <Button
                  onClick={() => setSelectedDetailEvent(null)}
                  className="rounded-xl px-5 text-xxs h-9 bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800 hover:text-white font-bold transition-all"
                >
                  {t('common.close')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
