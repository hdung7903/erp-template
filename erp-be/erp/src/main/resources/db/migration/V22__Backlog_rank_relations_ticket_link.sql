-- Backlog ordering: lower rank = higher in the list. Doubles allow cheap midpoint inserts.
ALTER TABLE issues ADD COLUMN rank_value DOUBLE PRECISION NOT NULL DEFAULT 0;
UPDATE issues i SET rank_value = r.rn * 1000
FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY created_at, issue_key) AS rn FROM issues) r
WHERE i.id = r.id;
CREATE INDEX idx_issues_project_rank ON issues(project_id, rank_value);

-- Issue links: BLOCKS (source blocks target) and RELATES
CREATE TABLE issue_relations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    target_issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    relation_type VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_issue_relation UNIQUE (source_issue_id, target_issue_id, relation_type),
    CONSTRAINT chk_issue_relation_self CHECK (source_issue_id <> target_issue_id)
);
CREATE INDEX idx_issue_relations_target ON issue_relations(target_issue_id);

-- Service desk: a ticket may come from a client and be converted into an issue
ALTER TABLE tickets ADD COLUMN client_id UUID REFERENCES clients(id) ON DELETE SET NULL;
ALTER TABLE tickets ADD COLUMN issue_id UUID REFERENCES issues(id) ON DELETE SET NULL;
