CREATE TABLE "fantasy_aufstellung" (
	"id" serial PRIMARY KEY NOT NULL,
	"teilnahme_id" integer NOT NULL,
	"runde" integer NOT NULL,
	"gespeichert_am" timestamp with time zone NOT NULL,
	CONSTRAINT "fantasy_aufstellung_teilnahme_runde_unique" UNIQUE("teilnahme_id","runde")
);
--> statement-breakpoint
CREATE TABLE "fantasy_platz" (
	"aufstellung_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"prio1" integer NOT NULL,
	"prio2" integer NOT NULL,
	"captain" boolean NOT NULL,
	CONSTRAINT "fantasy_platz_aufstellung_id_team_id_pk" PRIMARY KEY("aufstellung_id","team_id"),
	CONSTRAINT "fantasy_platz_prio_check" CHECK ("fantasy_platz"."prio1" <> "fantasy_platz"."prio2")
);
--> statement-breakpoint
CREATE TABLE "fantasy_spieler" (
	"id" serial PRIMARY KEY NOT NULL,
	"st_id" integer NOT NULL,
	CONSTRAINT "fantasy_spieler_st_id_unique" UNIQUE("st_id")
);
--> statement-breakpoint
CREATE TABLE "fantasy_teilnahme" (
	"id" serial PRIMARY KEY NOT NULL,
	"mitglied_id" integer NOT NULL,
	"saison" integer NOT NULL,
	"seit" timestamp with time zone NOT NULL,
	CONSTRAINT "fantasy_teilnahme_mitglied_saison_unique" UNIQUE("mitglied_id","saison")
);
--> statement-breakpoint
CREATE TABLE "fantasy_vorgabe" (
	"saison" integer NOT NULL,
	"team_id" integer NOT NULL,
	"st_id" integer NOT NULL,
	CONSTRAINT "fantasy_vorgabe_saison_team_id_st_id_pk" PRIMARY KEY("saison","team_id","st_id")
);
--> statement-breakpoint
ALTER TABLE "fantasy_aufstellung" ADD CONSTRAINT "fantasy_aufstellung_teilnahme_id_fantasy_teilnahme_id_fk" FOREIGN KEY ("teilnahme_id") REFERENCES "public"."fantasy_teilnahme"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fantasy_platz" ADD CONSTRAINT "fantasy_platz_aufstellung_id_fantasy_aufstellung_id_fk" FOREIGN KEY ("aufstellung_id") REFERENCES "public"."fantasy_aufstellung"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fantasy_teilnahme" ADD CONSTRAINT "fantasy_teilnahme_mitglied_id_mitglied_id_fk" FOREIGN KEY ("mitglied_id") REFERENCES "public"."mitglied"("id") ON DELETE cascade ON UPDATE no action;