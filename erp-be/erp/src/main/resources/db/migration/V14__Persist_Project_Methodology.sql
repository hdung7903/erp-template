-- Methodology used to be inferred from "has sprints"; persist it explicitly.
ALTER TABLE projects ADD COLUMN methodology VARCHAR(10) NOT NULL DEFAULT 'SCRUM';

UPDATE projects p SET methodology = 'KANBAN'
WHERE NOT EXISTS (SELECT 1 FROM sprints s WHERE s.project_id = p.id);

ALTER TABLE projects ADD CONSTRAINT chk_projects_methodology CHECK (methodology IN ('SCRUM', 'KANBAN'));
