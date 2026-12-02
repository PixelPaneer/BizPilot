-- Supporting index for the Settings FAQ list.

BEGIN;

CREATE INDEX IF NOT EXISTS idx_faqs_business_active
ON faqs (business_id, is_active, created_at DESC);

COMMIT;
