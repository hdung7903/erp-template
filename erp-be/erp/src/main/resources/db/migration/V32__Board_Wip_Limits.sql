-- Per-project WIP limit for a board column (Jira-style). No row means "no limit".
CREATE TABLE board_wip_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    wip_limit INTEGER NOT NULL CHECK (wip_limit > 0),
    CONSTRAINT uq_board_wip_limit UNIQUE (project_id, status)
);
