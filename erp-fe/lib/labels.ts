/** Vietnamese display labels for backend enum values. Keep raw enums out of the UI. */
export const STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Backlog',
  TODO: 'Cần làm',
  IN_PROGRESS: 'Đang làm',
  IN_REVIEW: 'Đang review',
  DONE: 'Hoàn thành',
};

export const TYPE_LABEL: Record<string, string> = {
  EPIC: 'Epic',
  STORY: 'Story',
  TASK: 'Task',
  BUG: 'Bug',
};

export const PRIORITY_LABEL: Record<string, string> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  CRITICAL: 'Khẩn cấp',
};

export const SYSTEM_ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  HR_MANAGER: 'Nhân sự',
  PROJECT_MANAGER: 'Quản lý dự án',
  DEVELOPER: 'Lập trình viên',
};

export const PROJECT_ROLE_LABEL: Record<string, string> = {
  PRODUCT_OWNER: 'Product Owner',
  SCRUM_MASTER: 'Scrum Master',
  DEVELOPER: 'Lập trình viên',
  QA: 'QA',
  DESIGNER: 'Thiết kế',
  BA: 'Business Analyst',
};

export const label = (map: Record<string, string>, key: string | null | undefined) =>
  (key && map[key]) || key || '—';

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  CREATE: 'Tạo mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa',
};

export const AUDIT_ENTITY_LABEL: Record<string, string> = {
  Issue: 'Công việc (issue)',
  Project: 'Dự án',
  Sprint: 'Sprint',
  Ticket: 'Yêu cầu hỗ trợ',
  User: 'Người dùng',
  LeaveRequest: 'Đơn nghỉ phép',
  Contract: 'Hợp đồng lao động',
  ClientContract: 'Hợp đồng khách hàng',
  TimesheetSubmission: 'Timesheet tuần',
};
