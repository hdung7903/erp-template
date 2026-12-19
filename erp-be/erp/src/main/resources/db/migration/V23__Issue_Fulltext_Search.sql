-- Full-text search over issues. The 'simple' configuration does no stemming or stop-word removal,
-- so Vietnamese (and any other language) tokenizes consistently without extra extensions.
CREATE OR REPLACE FUNCTION issue_fts_vector(p_key text, p_title text, p_description text)
RETURNS tsvector
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
    -- hyphens become spaces so keys like 'ERP-12' index as 'erp' + '12' (the parser would otherwise emit '-12')
    SELECT to_tsvector('simple'::regconfig,
                       replace(coalesce(p_key, '') || ' ' || coalesce(p_title, '') || ' ' || coalesce(p_description, ''),
                               '-', ' '))
$$;

-- p_query is a tsquery expression built (and sanitised) by the application, e.g. 'fix:* & login:*'.
CREATE OR REPLACE FUNCTION issue_fts_match(p_key text, p_title text, p_description text, p_query text)
RETURNS boolean
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
    SELECT issue_fts_vector(p_key, p_title, p_description) @@ to_tsquery('simple'::regconfig, p_query)
$$;

CREATE INDEX idx_issues_fts ON issues USING GIN (issue_fts_vector(issue_key, title, description));
