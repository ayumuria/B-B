ALTER TABLE messages ADD COLUMN spoken INTEGER;
--> statement-breakpoint
CREATE INDEX spoken_by_player ON messages(room,name,id);
