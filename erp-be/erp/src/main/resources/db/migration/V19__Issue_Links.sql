CREATE TABLE issue_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id UUID NOT NULL REFERENCES issues(id),
    link_type VARCHAR(20) NOT NULL CHECK (link_type IN ('COMMIT', 'PULL_REQUEST')),
    ref VARCHAR(100) NOT NULL,
    title VARCHAR(500),
    url VARCHAR(500),
    author VARCHAR(150),
    state VARCHAR(20),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (issue_id, link_type, ref)
);
CREATE INDEX idx_issue_links_issue ON issue_links(issue_id);
