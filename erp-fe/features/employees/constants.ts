import { tr } from '@/lib/i18n/runtime';
/** Seeded department and job-level ids (see Flyway seed data). */
export const DEPARTMENTS = [
  { id: '11111111-1111-1111-1111-111111111111', get name() { return tr('employees.dept.board'); } },
  { id: '22222222-2222-2222-2222-222222222222', get name() { return tr('employees.dept.dev'); } },
  { id: '33333333-3333-3333-3333-333333333333', get name() { return tr('employees.dept.hr'); } },
  { id: '44444444-4444-4444-4444-444444444444', get name() { return tr('employees.dept.qa'); } },
];

export const LEVELS = [
  { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Director' },
  { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'HR Manager' },
  { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', name: 'Technical Leader' },
  { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', name: 'Middle Developer' },
  { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', name: 'Junior Developer' },
  { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', name: 'Intern' },
];
