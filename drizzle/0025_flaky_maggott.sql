ALTER TABLE "anlass" ADD COLUMN "mit_essen" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "anlass_anmeldung" ADD COLUMN "essen" boolean;--> statement-breakpoint
ALTER TABLE "anlass_anmeldung" ADD CONSTRAINT "anlass_anmeldung_essen_check" CHECK ("anlass_anmeldung"."antwort" = 'kommt' or "anlass_anmeldung"."essen" is null);