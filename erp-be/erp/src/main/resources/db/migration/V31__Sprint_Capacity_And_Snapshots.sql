-- Jira-style sprint management: capacity, committed-points snapshot and per-issue start/end snapshots
-- used by the sprint report (added-after-start / removed / completed / incomplete).
ALTER TABLE sprints ADD COLUMN capacity_points INTEGER;
ALTER TABLE sprints ADD COLUMN committed_points INTEGER;
ALTER TABLE sprints ADD CONSTRAINT chk_sprints_capacity_nonneg CHECK (capacity_points IS NULL OR capacity_points >= 0);

CREATE TABLE sprint_issue_snapshots (
    id UUID PRIMARY KEY,
    sprint_id UUID NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
    issue_id UUID NOT NULL,
    phase VARCHAR(10) NOT NULL,
    issue_key VARCHAR(20) NOT NULL,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL,
    story_points INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT chk_sprint_snapshot_phase CHECK (phase IN ('START', 'END')),
    CONSTRAINT uq_sprint_snapshot UNIQUE (sprint_id, issue_id, phase)
);
CREATE INDEX idx_sprint_snapshots_sprint ON sprint_issue_snapshots(sprint_id, phase);

-- Sprints already running: treat current membership as the committed scope.
UPDATE sprints s SET committed_points = COALESCE(
    (SELECT SUM(COALESCE(i.story_points, 0)) FROM issues i WHERE i.sprint_id = s.id AND i.deleted = false), 0)
WHERE s.status = 'ACTIVE' AND s.deleted = false;
INSERT INTO sprint_issue_snapshots (id, sprint_id, issue_id, phase, issue_key, title, status, story_points)
SELECT gen_random_uuid(), i.sprint_id, i.id, 'START', i.issue_key, i.title, i.status, COALESCE(i.story_points, 0)
FROM issues i JOIN sprints s ON s.id = i.sprint_id
WHERE s.status = 'ACTIVE' AND s.deleted = false AND i.deleted = false;
