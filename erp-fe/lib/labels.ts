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
