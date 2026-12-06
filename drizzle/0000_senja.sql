CREATE TABLE accounts (name TEXT PRIMARY KEY, salt TEXT NOT NULL, pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'Player');
--> statement-breakpoint
CREATE TABLE sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE messages (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX room_messages ON messages(room,id);
--> statement-breakpoint
INSERT INTO accounts(name,salt,pass,role) VALUES ('iumuria','05b8a576c1ab7d0ab61044e2f1a2481c','b7780aaa3d2dfafb0a915596c323e47e517343d1de1732c0cbb4f5777a5abf57','Super Admin');
