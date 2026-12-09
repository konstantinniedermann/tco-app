CREATE TABLE "fantasy_gemeldet" (
	"saison" integer NOT NULL,
	"runde" integer NOT NULL,
	"art" text NOT NULL,
	"gemeldet_am" timestamp with time zone NOT NULL,
	CONSTRAINT "fantasy_gemeldet_saison_runde_art_pk" PRIMARY KEY("saison","runde","art"),
	CONSTRAINT "fantasy_gemeldet_art_check" CHECK ("fantasy_gemeldet"."art" in ('resultat', 'erinnerung'))
);
--> statement-breakpoint
ALTER TABLE "konto" ADD COLUMN "thema_fantasy" boolean DEFAULT false NOT NULL;