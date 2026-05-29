-- 1. Table: roles (Vai trò hệ thống)
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 2. Table: permissions (Danh sách các quyền)
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 3. Table: role_permissions (Mối liên kết vai trò và quyền)
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    CONSTRAINT uq_role_permission UNIQUE (role_id, permission_id)
);

-- 4. Table: departments (Phòng ban công ty)
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 5. Table: job_levels (Cấp bậc chuyên môn)
CREATE TABLE job_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 6. Table: users (Thông tin nhân viên)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(255),
    phone_number VARCHAR(20),
    role_id UUID NOT NULL REFERENCES roles(id),
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    level_id UUID REFERENCES job_levels(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    join_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 7. Table: contracts (Hợp đồng lao động)
CREATE TABLE contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contract_code VARCHAR(50) UNIQUE NOT NULL,
    contract_type VARCHAR(30) NOT NULL, -- PROBATION, FIXED_TERM, PERMANENT
    start_date DATE NOT NULL,
    end_date DATE,
    basic_salary DECIMAL(15, 2) NOT NULL,
    salary_effective_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' -- ACTIVE, EXPIRED, TERMINATED
);

-- 8. Table: leave_balances (Quỹ phép năm)
CREATE TABLE leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INT NOT NULL,
    total_allowed DECIMAL(3, 1) NOT NULL DEFAULT 12.0,
    used DECIMAL(3, 1) NOT NULL DEFAULT 0.0,
    remaining DECIMAL(3, 1) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_user_year UNIQUE (user_id, year)
);

-- 9. Table: leave_requests (Đơn xin nghỉ phép)
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leave_type VARCHAR(30) NOT NULL, -- ANNUAL, SICK, UNPAID, MATERNITY
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    total_days DECIMAL(3, 1) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED_BY_PM, APPROVED, REJECTED
    approved_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 10. Table: timekeeping (Dữ liệu chấm công)
CREATE TABLE timekeeping (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    work_date DATE NOT NULL,
    check_in TIMESTAMP,
    check_out TIMESTAMP,
    ip_address VARCHAR(45),
    gps_coordinates VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, LATE, EARLY, ABSENT
    CONSTRAINT uq_user_date UNIQUE (user_id, work_date)
);

-- 11. Table: projects (Dự án)
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    project_key VARCHAR(10) UNIQUE NOT NULL,
    description TEXT,
    start_date DATE,
    end_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNING', -- PLANNING, ACTIVE, ON_HOLD, COMPLETED
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 12. Table: project_members (Thành viên dự án)
CREATE TABLE project_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_role VARCHAR(20) NOT NULL, -- PO, SM, DEV, QA
    joined_at TIMESTAMP DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_project_member UNIQUE (project_id, user_id)
);

-- 13. Table: sprints (Chu kỳ phát triển - Sprint)
CREATE TABLE sprints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    goal TEXT,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNING' -- PLANNING, ACTIVE, COMPLETED
);

-- 14. Table: issues (Công việc / Thẻ công việc)
CREATE TABLE issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    sprint_id UUID REFERENCES sprints(id) ON DELETE SET NULL,
    issue_key VARCHAR(20) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    issue_type VARCHAR(20) NOT NULL, -- EPIC, STORY, TASK, BUG
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
    status VARCHAR(20) NOT NULL DEFAULT 'BACKLOG', -- BACKLOG, TODO, IN_PROGRESS, IN_REVIEW, DONE
    story_points INT,
    due_date DATE,
    estimated_hours DECIMAL(5, 2),
    actual_hours DECIMAL(5, 2),
    reporter_id UUID NOT NULL REFERENCES users(id),
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    parent_id UUID REFERENCES issues(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 15. Table: issue_comments (Thảo luận trên Task)
CREATE TABLE issue_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 16. Table: chat_channels (Kênh chat nhóm)
CREATE TABLE chat_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 17. Table: chat_channel_members (Thành viên kênh chat)
CREATE TABLE chat_channel_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID NOT NULL REFERENCES chat_channels(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP DEFAULT NOW() NOT NULL,
    CONSTRAINT uq_channel_member UNIQUE (channel_id, user_id)
);

-- 18. Table: chat_messages (Tin nhắn trong kênh chat nhóm)
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID NOT NULL REFERENCES chat_channels(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) NOT NULL DEFAULT 'TEXT', -- TEXT, FILE, IMAGE
    file_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 19. Table: direct_messages (Tin nhắn trực tiếp 1-1)
CREATE TABLE direct_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) NOT NULL DEFAULT 'TEXT', -- TEXT, FILE, IMAGE
    file_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 20. Table: events (Sự kiện / Lịch biểu)
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    event_type VARCHAR(30) NOT NULL, -- COMPANY_EVENT, PROJECT_MEETING, PERSONAL
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- 21. Table: event_participants (Người tham gia sự kiện)
CREATE TABLE event_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, ACCEPTED, DECLINED, TENTATIVE
    CONSTRAINT uq_event_participant UNIQUE (event_id, user_id)
);

-- 22. Table: notifications (Thông báo)
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    content TEXT NOT NULL,
    notification_type VARCHAR(30) NOT NULL, -- TASK_ASSIGNED, LEAVE_STATUS, MEETING_REMINDER, CHAT_MENTION
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    reference_id UUID,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);
