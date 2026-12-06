CREATE TABLE responses (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, name TEXT NOT NULL, chapter INTEGER NOT NULL, section TEXT NOT NULL, item INTEGER NOT NULL, pick TEXT NOT NULL, correct INTEGER, stamp INTEGER NOT NULL, UNIQUE(name,event));
--> statement-breakpoint
CREATE INDEX responds_by_player ON responses(name,chapter,id);
--> statement-breakpoint
CREATE TABLE presence (name TEXT PRIMARY KEY, room TEXT NOT NULL, zone INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, stamp INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX present_in_room ON presence(room,zone,stamp);
