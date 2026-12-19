/** issues module messages. `vi` is the source of truth; `en` must mirror its keys. */
export const issuesVi = {
  'issues.searchByKeyTitle': 'Tìm theo mã, tiêu đề hoặc mô tả, rồi lọc theo dự án, trạng thái, loại và độ ưu tiên.',
  'issues.eGHdw12': 'Ví dụ: HDW-12, đăng nhập, crash…',
  'issues.keyword': 'Từ khóa',
  'issues.allProjects': 'Mọi dự án',
  'issues.allStatuses': 'Mọi trạng thái',
  'issues.allTypes': 'Mọi loại',
  'issues.allPriorities': 'Mọi ưu tiên',
  'issues.priority': 'Ưu tiên',
  'issues.assignee': 'Người nhận',
  'issues.noIssuesMatchThe': 'Không có issue nào khớp bộ lọc.',
  'issues.results': '{totalElements} kết quả',
} as const;

export const issuesEn: Record<keyof typeof issuesVi, string> = {
  'issues.searchByKeyTitle': 'Search by key, title or description, then filter by project, status, type and priority.',
  'issues.eGHdw12': 'E.g. HDW-12, login, crash…',
  'issues.keyword': 'Keyword',
  'issues.allProjects': 'All projects',
  'issues.allStatuses': 'All statuses',
  'issues.allTypes': 'All types',
  'issues.allPriorities': 'All priorities',
  'issues.priority': 'Priority',
  'issues.assignee': 'Assignee',
  'issues.noIssuesMatchThe': 'No issues match the filter.',
  'issues.results': '{totalElements} results',
};
