/** View-model types of the Kanban board. */
export interface KanbanIssue {
  id: string;
  key: string;
  title: string;
  type: 'EPIC' | 'STORY' | 'TASK' | 'BUG';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
  points: number;
  sprintId?: string;
  assigneeId?: string;
  assignee: {
    name: string;
    avatar: string;
  };
}

export interface SprintInfo {
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: string;
}
