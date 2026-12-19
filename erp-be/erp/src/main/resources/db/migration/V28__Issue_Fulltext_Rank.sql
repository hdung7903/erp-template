-- Relevance score for ordering search results; same vector and query as issue_fts_match.
CREATE OR REPLACE FUNCTION issue_fts_rank(p_key text, p_title text, p_description text, p_query text)
RETURNS real
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
    SELECT ts_rank(issue_fts_vector(p_key, p_title, p_description), to_tsquery('simple'::regconfig, p_query))
$$;
