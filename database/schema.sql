PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS ingredients(
 name TEXT PRIMARY KEY, unit TEXT CHECK(unit IN ('g','ml','pc','slice')),
 rate REAL NOT NULL CHECK(rate>0)
);
CREATE TABLE IF NOT EXISTS recipes(
 name TEXT PRIMARY KEY, category TEXT, minutes INTEGER, method TEXT, photo INTEGER
);
CREATE TABLE IF NOT EXISTS requirements(
 recipe TEXT REFERENCES recipes(name), ingredient TEXT REFERENCES ingredients(name),
 quantity INTEGER CHECK(quantity>0), PRIMARY KEY(recipe,ingredient)
);

CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt BLOB NOT NULL,
 digest BLOB NOT NULL, role TEXT NOT NULL CHECK(role IN ('customer','admin')),
 mfa BLOB, last_code INTEGER DEFAULT -1
);
CREATE TABLE IF NOT EXISTS sessions(
 token TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id),
 expires INTEGER NOT NULL, touched INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts(bucket TEXT, moment INTEGER);
CREATE INDEX IF NOT EXISTS attempts_time ON attempts(moment);
CREATE TABLE IF NOT EXISTS pantry(owner INTEGER NOT NULL REFERENCES users(id), name TEXT REFERENCES ingredients(name), quantity INTEGER CHECK(quantity>0), PRIMARY KEY(owner,name));
CREATE TABLE IF NOT EXISTS cart(owner INTEGER NOT NULL REFERENCES users(id), name TEXT REFERENCES ingredients(name), quantity INTEGER CHECK(quantity>0), PRIMARY KEY(owner,name));
CREATE TABLE IF NOT EXISTS plan(owner INTEGER NOT NULL REFERENCES users(id), slot TEXT, recipe TEXT REFERENCES recipes(name), PRIMARY KEY(owner,slot));
CREATE TABLE IF NOT EXISTS recovery_codes(
 owner INTEGER PRIMARY KEY REFERENCES users(id), fingerprint TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS order_history(
 id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id),
 created INTEGER NOT NULL, items TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Draft','Received'))
);
CREATE INDEX IF NOT EXISTS order_owner ON order_history(owner,id);
