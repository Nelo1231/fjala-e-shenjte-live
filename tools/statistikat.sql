-- Vetëm statistika të përmbledhura. Asnjë rresht për vizitorin individual.
CREATE TABLE IF NOT EXISTS hapjet (
  dita TEXT NOT NULL,
  kategoria TEXT NOT NULL CHECK (kategoria IN ('sherbesat','shkrimi','ikonat','lajmet','psaltiri','librat','muzika','kalendari','theniet','radioja')),
  hapje INTEGER NOT NULL DEFAULT 0 CHECK (hapje >= 0),
  PRIMARY KEY (dita,kategoria)
) WITHOUT ROWID;
