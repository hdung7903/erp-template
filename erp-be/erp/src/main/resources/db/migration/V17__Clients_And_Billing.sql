CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(20),
    tax_code VARCHAR(30),
    address TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE client_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id),
    project_id UUID NOT NULL REFERENCES projects(id),
    name VARCHAR(200) NOT NULL,
    contract_type VARCHAR(20) NOT NULL CHECK (contract_type IN ('FIXED_PRICE', 'TIME_MATERIALS')),
    fixed_value NUMERIC(16, 0),
    hourly_rate NUMERIC(12, 0),
    start_date DATE,
    end_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CLOSED')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_client_contracts_project ON client_contracts(project_id);
CREATE INDEX idx_client_contracts_client ON client_contracts(client_id);

CREATE TABLE contract_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES client_contracts(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    amount NUMERIC(16, 0) NOT NULL CHECK (amount >= 0),
    due_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'INVOICED', 'PAID')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO permissions (id, name, code, description, category, created_at) VALUES
('00000000-0000-0000-0000-000000000222', 'Xem khách hàng & hợp đồng', 'BILLING_VIEW', 'Xem khách hàng, hợp đồng, milestone và lợi nhuận dự án', 'Quản lý Dự án & Kanban', NOW()),
('00000000-0000-0000-0000-000000000223', 'Quản lý khách hàng & hợp đồng', 'BILLING_MANAGE', 'Tạo, sửa khách hàng, hợp đồng và milestone', 'Quản lý Dự án & Kanban', NOW())
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003')
  AND p.code IN ('BILLING_VIEW', 'BILLING_MANAGE')
ON CONFLICT (role_id, permission_id) DO NOTHING;
