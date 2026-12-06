ALTER TABLE accounts ADD COLUMN school INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE accounts ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE accounts ADD COLUMN display TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE sessions ADD COLUMN elevated INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE schools(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE);
--> statement-breakpoint
CREATE TABLE guardians(parent TEXT NOT NULL,child TEXT NOT NULL,PRIMARY KEY(parent,child));
--> statement-breakpoint
CREATE TABLE policies(id INTEGER PRIMARY KEY,config TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE audit(id INTEGER PRIMARY KEY,actor TEXT NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,stamp INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE modules(id INTEGER PRIMARY KEY,school INTEGER NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL,author TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE awards(name TEXT NOT NULL,module INTEGER NOT NULL,answers TEXT NOT NULL,score INTEGER NOT NULL,points INTEGER NOT NULL,passed INTEGER NOT NULL,stamp INTEGER NOT NULL,PRIMARY KEY(name,module));
--> statement-breakpoint
CREATE TABLE grade_keys(school INTEGER PRIMARY KEY,digest TEXT NOT NULL UNIQUE,expires INTEGER NOT NULL);
