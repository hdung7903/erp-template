/** audit module messages. `vi` is the source of truth; `en` must mirror its keys. */
export const auditVi = {
  'audit.auditLog': 'nhật ký thay đổi',
  'audit.whoCreatedEditedOr': 'Ai đã tạo, sửa hoặc xóa dữ liệu nào, và vào lúc nào.',
  'audit.entity': 'Đối tượng',
  'audit.allEntities': 'Mọi đối tượng',
  'audit.action': 'Hành động',
  'audit.allActions': 'Mọi hành động',
  'audit.actorEmail': 'Email người thực hiện',
  'audit.entityId': 'Mã đối tượng',
  'audit.noRecordsMatchThe': 'Chưa có bản ghi nào khớp bộ lọc.',
  'audit.records': '{totalElements} bản ghi',
} as const;

export const auditEn: Record<keyof typeof auditVi, string> = {
  'audit.auditLog': 'audit log',
  'audit.whoCreatedEditedOr': 'Who created, edited or deleted which data, and when.',
  'audit.entity': 'Entity',
  'audit.allEntities': 'All entities',
  'audit.action': 'Action',
  'audit.allActions': 'All actions',
  'audit.actorEmail': 'Actor email',
  'audit.entityId': 'Entity ID',
  'audit.noRecordsMatchThe': 'No records match the filter.',
  'audit.records': '{totalElements} records',
};
