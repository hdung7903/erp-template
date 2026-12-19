-- @mention trong comment: người được nhắc (chỉ thành viên dự án, kiểm tra ở tầng service)
CREATE TABLE issue_comment_mentions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    comment_id UUID NOT NULL REFERENCES issue_comments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (comment_id, user_id)
);
CREATE INDEX idx_issue_comment_mentions_comment ON issue_comment_mentions(comment_id);

-- File đính kèm của issue; file lưu trên volume uploads/issues/<stored_name>
CREATE TABLE issue_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    uploader_id UUID NOT NULL REFERENCES users(id),
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(100) NOT NULL UNIQUE,
    content_type VARCHAR(150),
    size_bytes BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_issue_attachments_issue ON issue_attachments(issue_id);
