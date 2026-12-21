-- Pinterest queue: carry pin alt text through to the publish payload
-- (previously publishNextQueuedPin fell back to the pin title).

ALTER TABLE pinterest_queue ADD COLUMN alt_text TEXT;
