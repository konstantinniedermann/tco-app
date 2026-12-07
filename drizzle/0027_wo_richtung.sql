-- Interclub: Der Import las den w.o.-Vermerk von Swiss Tennis verkehrt herum (`wo: 1` steht bei der
-- Seite, der die Partie zugesprochen wird). Gespeicherte Partien mit Aufgabe oder w.o. umdrehen.
UPDATE "ic_partie" SET "aufgabe" = CASE "aufgabe" WHEN 'tco' THEN 'gegner' ELSE 'tco' END WHERE "aufgabe" IS NOT NULL;
