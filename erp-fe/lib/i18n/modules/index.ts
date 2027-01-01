import { validationVi, validationEn } from './validation';
import { labelsVi, labelsEn } from './labels';
import { attendanceVi, attendanceEn } from './attendance';
import { auditVi, auditEn } from './audit';
import { authVi, authEn } from './auth';
import { billingVi, billingEn } from './billing';
import { calendarVi, calendarEn } from './calendar';
import { chatVi, chatEn } from './chat';
import { commonVi, commonEn } from './common';
import { contractsVi, contractsEn } from './contracts';
import { dashboardVi, dashboardEn } from './dashboard';
import { employeesVi, employeesEn } from './employees';
import { epicsVi, epicsEn } from './epics';
import { issuesVi, issuesEn } from './issues';
import { leaveVi, leaveEn } from './leave';
import { notificationsVi, notificationsEn } from './notifications';
import { payrollVi, payrollEn } from './payroll';
import { profileVi, profileEn } from './profile';
import { projectsVi, projectsEn } from './projects';
import { resourcesVi, resourcesEn } from './resources';
import { settingsVi, settingsEn } from './settings';
import { ticketsVi, ticketsEn } from './tickets';
import { timesheetVi, timesheetEn } from './timesheet';

export const moduleVi = {
  ...validationVi,
  ...labelsVi,
  ...attendanceVi,
  ...auditVi,
  ...authVi,
  ...billingVi,
  ...calendarVi,
  ...chatVi,
  ...commonVi,
  ...contractsVi,
  ...dashboardVi,
  ...employeesVi,
  ...epicsVi,
  ...issuesVi,
  ...leaveVi,
  ...notificationsVi,
  ...payrollVi,
  ...profileVi,
  ...projectsVi,
  ...resourcesVi,
  ...settingsVi,
  ...ticketsVi,
  ...timesheetVi,
} as const;

export const moduleEn: Record<keyof typeof moduleVi, string> = {
  ...validationEn,
  ...labelsEn,
  ...attendanceEn,
  ...auditEn,
  ...authEn,
  ...billingEn,
  ...calendarEn,
  ...chatEn,
  ...commonEn,
  ...contractsEn,
  ...dashboardEn,
  ...employeesEn,
  ...epicsEn,
  ...issuesEn,
  ...leaveEn,
  ...notificationsEn,
  ...payrollEn,
  ...profileEn,
  ...projectsEn,
  ...resourcesEn,
  ...settingsEn,
  ...ticketsEn,
  ...timesheetEn,
};
