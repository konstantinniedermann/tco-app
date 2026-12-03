/**
 * MyTCO Probelauf – Feedback-Formular (Google Apps Script)
 *
 * Baut das Google Formular für den Probelauf der Testgruppe (docs/testgruppe.md) samt
 * verknüpfter Antwort-Tabelle. Kein Teil der App: Der Projektleiter führt es einmal unter
 * script.google.com aus (Funktion `erstelleFormular`), Anleitung in docs/testgruppe.md#formular.
 * Erzeugt mit `python3 docs/testgruppe-werkzeug/erzeuge.py .` aus der Einsatzliste, nicht von
 * Hand ändern. Die Schritte stehen wörtlich so in docs/testgruppe-rollenbuecher.md.
 * Formular und Tabelle nach der Auswertung löschen.
 */

const ROLLEN = [
  "Mitgliederverwaltung",
  "CM-Leitung",
  "Doppel-Sucher",
  "Partner",
  "Spätzünder (Sepp Spät)"
];

/** Rolle → Akt → Schritte («<Einsatz> · <Schritt>»). */
const SCHRITTE = {
  "Mitgliederverwaltung": {
    "0": [
      "0.2 · Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "0.2 · MyTCO auf den Startbildschirm legen",
      "0.2 · Mit dem Code aus dem Brief einloggen",
      "0.2 · Passkey einrichten",
      "0.2 · Am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen",
      "0.2 · Auf der Seite «Rollen» dir selbst den Mitglieder-Admin geben",
      "0.2 · Die Datei der Regie einlesen: Vorschau prüfen (3 neu, 2 vorhanden), dann einlesen",
      "0.2 · Sepp Spät von Hand anlegen (Herr, Jahrgang 1958, erfundene Adresse und Telefonnummer, Mail an die zweite Adresse der CM-Leitung, die du von der Regie bekommst)",
      "0.2 · Auf der Seite «Rollen» der CM-Leitung den CM-Admin geben",
      "0.2 · Briefe von CM-Leitung, Doppel-Sucher, Partner und Sepp Spät als PDF erzeugen und der Regie privat schicken"
    ],
    "1": [
      "1.2 · Push einschalten",
      "1.2 · Im Profil prüfen, ob deine Angaben stimmen",
      "1.2 · Deine Lizenznummer eintragen",
      "1.2 · Einen Rufnamen setzen",
      "1.2 · Die GV als Anlass anlegen (Beginn Fr 18.12., Anmeldeschluss Di 15.12.)",
      "1.2 · Otto Ohnehandy von Hand anlegen (Herr, Jahrgang 1950, erfundene Adresse und Mail, ohne Telefon) und seinen Brief als PDF ansehen",
      "1.2 · Die Seite «Rollen» ansehen"
    ],
    "2": [
      "2.1 · Mitteilung an den Verein «Einladung zur GV» schicken (Push, sonst E-Mail)",
      "2.1 · Mitteilung an den Verein «Die CM ist offen» schicken",
      "2.1 · Beim Partner die Telefonnummer ändern, mit Meldung an ihn",
      "2.1 · Liste «Für Fairgate» öffnen und die selbst geänderten Angaben abhaken",
      "2.1 · Im Verlauf die Änderungen von heute ansehen",
      "2.1 · Als Mitglied zur GV zusagen",
      "2.1 · Auf der CM-Seite deine Klassierung eintragen"
    ],
    "3": [
      "3.1 · Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "3.3 · Dich im Doppel offen allein anmelden, mit «sucht Partner» und einem Kommentar",
      "3.3 · Die Anfrage von Sepp Spät im Doppel Plausch nicht beantworten",
      "3.3 · Die Antworten zur GV ansehen",
      "3.3 · Mitteilung zur GV an «noch keine Antwort» schicken (trifft Otto und die Regie)",
      "3.3 · Den Ort der GV ändern"
    ],
    "4": [
      "4.1 · Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen"
    ],
    "5": [
      "5.4 · Die Sitzungen von Sepp Spät beenden"
    ],
    "6": [
      "6.2 · Im Verlauf die Änderungen der Woche ansehen",
      "6.3 · Deine Anmeldungen ansehen",
      "6.3 · Im Interclub ein Spiel mit Einzelpartien öffnen",
      "6.3 · Die Datenschutzerklärung finden",
      "6.3 · Den Passkey entfernen",
      "6.5 · Formular «Gesamt» ausfüllen"
    ]
  },
  "CM-Leitung": {
    "1": [
      "1.1 · Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "1.1 · MyTCO auf den Startbildschirm legen",
      "1.1 · Mit dem Code aus dem Brief einloggen",
      "1.1 · Passkey einrichten",
      "1.1 · Push einschalten",
      "1.1 · Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "1.1 · Die Hilfe-Seite und den Kontakt für Fragen finden",
      "1.1 · Im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief)",
      "1.1 · Deine Lizenznummer eintragen (Sepp: keine)",
      "1.1 · Einen Rufnamen setzen",
      "1.3 · Am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen",
      "1.3 · Die Probe-CM mit Anmeldeschluss Mi 9.12. anlegen",
      "1.3 · Die sechs Kategorien aus der Liste anlegen",
      "1.3 · Dich als Kontaktperson eintragen",
      "1.3 · Die Anmeldung öffnen"
    ],
    "2": [
      "2.2 · Zur GV zusagen",
      "2.2 · Auf der CM-Seite deine Klassierung eintragen",
      "2.2 · Dich im Einzel Herren B anmelden und die Bestätigung prüfen",
      "2.2 · Im Doppel offen den Doppel-Sucher als Partner anfragen"
    ],
    "3": [
      "3.1 · Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "3.2 · In der Verwaltung den Wildcard-Antrag des Partners bestätigen"
    ],
    "4": [
      "4.1 · Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "4.2 · Doppel-Sucher und Mitgliederverwaltung im Doppel offen zum Paar zusammenlegen",
      "4.2 · Die Frage an die Turnierleitung beantworten und als erledigt markieren",
      "4.2 · Das Doppel Plausch absagen"
    ],
    "5": [
      "5.3 · Den Anmeldeschluss auf Tag 8 (So 13.12.) verschieben",
      "5.3 · Otto Ohnehandy die Klassierung R8 geben",
      "5.3 · Ihn von Hand im Einzel Herren 55+ anmelden"
    ],
    "6": [
      "6.3 · Deine Anmeldungen ansehen",
      "6.3 · Im Interclub ein Spiel mit Einzelpartien öffnen",
      "6.3 · Die Datenschutzerklärung finden",
      "6.3 · Den Passkey entfernen",
      "6.4 · Die Anmeldung schliessen",
      "6.4 · Die Anmeldeliste je Kategorie ansehen",
      "6.5 · Formular «Gesamt» ausfüllen"
    ]
  },
  "Doppel-Sucher": {
    "1": [
      "1.1 · Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "1.1 · MyTCO auf den Startbildschirm legen",
      "1.1 · Mit dem Code aus dem Brief einloggen",
      "1.1 · Passkey einrichten",
      "1.1 · Push einschalten",
      "1.1 · Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "1.1 · Die Hilfe-Seite und den Kontakt für Fragen finden",
      "1.1 · Im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief)",
      "1.1 · Deine Lizenznummer eintragen (Sepp: keine)",
      "1.1 · Einen Rufnamen setzen"
    ],
    "2": [
      "2.3 · Zur GV zusagen und sie «In den Kalender» übernehmen",
      "2.3 · Auf der CM-Seite deine Klassierung eintragen",
      "2.3 · Die passenden Kategorien ansehen",
      "2.3 · Dich im Einzel Herren B anmelden und die Bestätigung prüfen",
      "2.3 · Im Herren-Doppel den Partner anfragen",
      "2.3 · Wenn du eine zweite E-Mail-Adresse hast, kannst du das Ändern der E-Mail-Adresse testen"
    ],
    "3": [
      "3.1 · Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "3.4 · Die Anfrage der CM-Leitung im Doppel offen finden und ablehnen",
      "3.4 · Im Doppel offen Sepp Spät anfragen und die Anfrage wieder zurückziehen",
      "3.4 · Dich im Doppel offen allein anmelden, mit «sucht Partner»",
      "3.4 · Der Turnierleitung eine Frage schreiben"
    ],
    "4": [
      "4.1 · Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "4.3 · Ausloggen",
      "4.3 · Einen neuen Code per Mail holen und damit einloggen",
      "4.3 · Ausloggen und mit dem Passkey einloggen"
    ],
    "5": [
      "5.2 · Die Antwort der Turnierleitung lesen"
    ],
    "6": [
      "6.3 · Deine Anmeldungen ansehen",
      "6.3 · Im Interclub ein Spiel mit Einzelpartien öffnen",
      "6.3 · Die Datenschutzerklärung finden",
      "6.3 · Den Passkey entfernen",
      "6.5 · Formular «Gesamt» ausfüllen"
    ]
  },
  "Partner": {
    "1": [
      "1.1 · Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "1.1 · MyTCO auf den Startbildschirm legen",
      "1.1 · Mit dem Code aus dem Brief einloggen",
      "1.1 · Passkey einrichten",
      "1.1 · Push einschalten",
      "1.1 · Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "1.1 · Die Hilfe-Seite und den Kontakt für Fragen finden",
      "1.1 · Im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief)",
      "1.1 · Deine Lizenznummer eintragen (Sepp: keine)",
      "1.1 · Einen Rufnamen setzen"
    ],
    "2": [
      "2.4 · Zur GV zusagen",
      "2.4 · Auf der CM-Seite deine Klassierung eintragen",
      "2.4 · Die passenden Kategorien ansehen",
      "2.4 · Für Herren A eine Wildcard mit Begründung beantragen",
      "2.4 · Im Interclub einem Team folgen"
    ],
    "3": [
      "3.1 · Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "3.5 · Die Anfrage des Doppel-Suchers im Herren-Doppel annehmen",
      "3.5 · Die Meldung zur geänderten Telefonnummer finden",
      "3.5 · Im Profil wieder deine eigene Nummer eintragen"
    ],
    "4": [
      "4.1 · Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "4.4 · Push ausschalten und wieder einschalten",
      "4.4 · Freiwillig: am PC mit dem Passkey vom Handy einloggen"
    ],
    "6": [
      "6.3 · Deine Anmeldungen ansehen",
      "6.3 · Im Interclub ein Spiel mit Einzelpartien öffnen",
      "6.3 · Die Datenschutzerklärung finden",
      "6.3 · Den Passkey entfernen",
      "6.5 · Formular «Gesamt» ausfüllen"
    ]
  },
  "Spätzünder (Sepp Spät)": {
    "1": [
      "1.1 · Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "1.1 · MyTCO auf den Startbildschirm legen",
      "1.1 · Mit dem Code aus dem Brief einloggen",
      "1.1 · Passkey einrichten",
      "1.1 · Push einschalten",
      "1.1 · Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "1.1 · Die Hilfe-Seite und den Kontakt für Fragen finden",
      "1.1 · Im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief)",
      "1.1 · Deine Lizenznummer eintragen (Sepp: keine)",
      "1.1 · Einen Rufnamen setzen"
    ],
    "2": [
      "2.5 · Zur GV absagen, mit Bemerkung",
      "2.5 · Auf der CM-Seite die Klassierung R9 eintragen",
      "2.5 · Im Doppel Plausch die Mitgliederverwaltung als Partner anfragen"
    ],
    "3": [
      "3.1 · Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen"
    ],
    "4": [
      "4.1 · Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "4.4 · Push ausschalten und wieder einschalten",
      "4.4 · Freiwillig: am PC mit dem Passkey vom Handy einloggen"
    ],
    "5": [
      "5.1 · Die Meldung zum abgesagten Doppel Plausch finden",
      "5.1 · Versuchen, dich im Einzel Herren 55+ anzumelden (die Anmeldung ist geschlossen)"
    ],
    "6": [
      "6.1 · MyTCO öffnen und wieder einloggen (die Sitzung wurde beendet)",
      "6.1 · Dich im Einzel Herren 55+ anmelden",
      "6.1 · Dich wieder abmelden",
      "6.3 · Deine Anmeldungen ansehen",
      "6.3 · Im Interclub ein Spiel mit Einzelpartien öffnen",
      "6.3 · Die Datenschutzerklärung finden",
      "6.3 · Den Passkey entfernen",
      "6.5 · Formular «Gesamt» ausfüllen"
    ]
  }
};

/** Freiwillige Zusatz-Schritte der Admin-Rollen: Rolle → Akt → Schritte. */
const ZUSATZ = {
  "Mitgliederverwaltung": {
    "1": [
      "Mitgliederliste am PC nach Name sortieren und nach Ort filtern",
      "Seiteninfo der Mitgliederliste lesen"
    ],
    "6": [
      "«Ansicht als …» Mitglied öffnen und wieder beenden",
      "Auskunft für Otto Ohnehandy drucken"
    ]
  },
  "CM-Leitung": {
    "6": [
      "Bei Otto Ohnehandy die Anmeldung ins Einzel Herren B verschieben und zurück"
    ]
  }
};

const SPALTEN_GING = ['ging', 'ging mit Mühe', 'ging nicht', 'nicht gemacht'];
const SPALTEN_GUT = ['gut gelöst', 'geht so', 'umständlich'];
const MAIL = ['im Posteingang', 'im Spam', 'nicht angekommen', 'keine erwartet'];
const KEINE_NAMEN = 'Bitte keine Namen.';

function erstelleFormular() {
  const form = FormApp.create('MyTCO Probelauf – Rückmeldung');
  form.setDescription(
    'Ohne Namen. Bitte keine Namen in die Textfelder. Pro Akt einmal ausfüllen, am Abend.'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);

  form
    .addCheckboxItem()
    .setTitle('Mit welchen Geräten hast du heute gearbeitet?')
    .setChoiceValues(['iPhone', 'Android', 'PC'])
    .setRequired(true);
  const personaFrage = form.addMultipleChoiceItem().setTitle('Deine Rolle').setRequired(true);

  // Seiten in der Reihenfolge, in der sie im Formular stehen; `danach` = wohin es nach der Seite geht.
  const seiten = [];
  const aktSeiten = {};
  for (const persona of ROLLEN) {
    const akte = Object.keys(SCHRITTE[persona]);
    const seite = form.addPageBreakItem().setTitle(persona);
    const aktFrage = form.addMultipleChoiceItem().setTitle(persona + ': Welcher Akt?').setRequired(true);
    aktSeiten[persona] = seite;
    seiten.push({ seite: seite, danach: null });
    const abschnitte = [];
    for (const akt of akte) {
      const titel = persona + ' – Akt ' + akt;
      const abschnitt = form.addPageBreakItem().setTitle(titel);
      const zeilen = SCHRITTE[persona][akt];
      form.addGridItem().setTitle(titel + ': Hat es funktioniert?').setRows(zeilen).setColumns(SPALTEN_GING);
      form.addGridItem().setTitle(titel + ': Wie gut gelöst?').setRows(zeilen).setColumns(SPALTEN_GUT);
      const zusatz = (ZUSATZ[persona] || {})[akt];
      if (zusatz) {
        form.addGridItem().setTitle(titel + ': Zusatz – hat es funktioniert?').setRows(zusatz).setColumns(SPALTEN_GING);
        form.addGridItem().setTitle(titel + ': Zusatz – wie gut gelöst?').setRows(zusatz).setColumns(SPALTEN_GUT);
      }
      form.addMultipleChoiceItem().setTitle(titel + ': Kam die Mail an?').setChoiceValues(MAIL);
      form.addParagraphTextItem().setTitle(titel + ': Was war unklar oder hat gefehlt?').setHelpText(KEINE_NAMEN);
      abschnitte.push({ akt: akt, seite: abschnitt });
      seiten.push({ seite: abschnitt, danach: akt === '6' ? 'gesamt' : 'absenden' });
    }
    aktFrage.setChoices(abschnitte.map((a) => aktFrage.createChoice('Akt ' + a.akt, a.seite)));
  }

  const gesamt = form.addPageBreakItem().setTitle('Gesamt');
  seiten.push({ seite: gesamt, danach: null });
  form.addParagraphTextItem().setTitle('Was gefällt dir an MyTCO?').setHelpText(KEINE_NAMEN);
  form.addParagraphTextItem().setTitle('Was fehlt dir?').setHelpText(KEINE_NAMEN);
  form.addMultipleChoiceItem().setTitle('Würdest du MyTCO nutzen?').setChoiceValues(['gern', 'vielleicht', 'eher nicht']);
  form.addMultipleChoiceItem().setTitle('Dein Mailanbieter').setChoiceValues(['Bluewin', 'Gmail', 'GMX', 'iCloud', 'anderer']);
  form.addParagraphTextItem().setTitle('Was sollten wir sonst noch wissen?').setHelpText(KEINE_NAMEN);

  // Google Forms setzt «nach dieser Seite» am folgenden Seitenumbruch.
  for (let i = 0; i < seiten.length - 1; i++) {
    const ziel = seiten[i].danach;
    if (ziel === 'gesamt' && seiten[i + 1].seite !== gesamt) seiten[i + 1].seite.setGoToPage(gesamt);
    else if (ziel === 'absenden') seiten[i + 1].seite.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  }

  personaFrage.setChoices(ROLLEN.map((p) => personaFrage.createChoice(p, aktSeiten[p])));

  const tabelle = SpreadsheetApp.create('MyTCO Probelauf – Antworten');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, tabelle.getId());

  Logger.log('Formular für die Testpersonen: ' + form.getPublishedUrl());
  Logger.log('Formular bearbeiten: ' + form.getEditUrl());
  Logger.log('Antwort-Tabelle (Link an Claude): ' + tabelle.getUrl());
}
