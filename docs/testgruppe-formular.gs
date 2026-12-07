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

/** Rolle → Akt → Schritte, wörtlich wie im Rollenbuch, ohne Erklärung. */
const SCHRITTE = {
  "Mitgliederverwaltung": {
    "0": [
      "Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "MyTCO auf den Startbildschirm legen",
      "Mit dem Code aus dem Brief einloggen",
      "Passkey einrichten",
      "Am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen",
      "Auf der Seite «Rollen» dir selbst den Mitglieder-Admin geben",
      "Die Datei der Projektleitung einlesen: Vorschau prüfen (3 neu, 2 vorhanden), dann einlesen",
      "Sepp Spät von Hand anlegen (Herr, Jahrgang 1958, erfundene Adresse und Telefonnummer, Mail an die zweite Adresse der CM-Leitung, die du von der Projektleitung bekommst)",
      "Auf der Seite «Rollen» der CM-Leitung den CM-Admin geben",
      "Briefe von CM-Leitung, Doppel-Sucher, Partner und Sepp Spät als PDF erzeugen und der Projektleitung privat schicken"
    ],
    "1": [
      "Push einschalten",
      "Im Profil prüfen, ob deine Angaben stimmen",
      "Deine Lizenznummer eintragen",
      "Einen Rufnamen setzen",
      "Die GV als Anlass anlegen (Beginn Fr 18.12., Anmeldeschluss Di 15.12.)",
      "Otto Ohnehandy von Hand anlegen (Herr, Jahrgang 1950, erfundene Adresse und Mail, ohne Telefon) und seinen Brief als PDF ansehen",
      "Die Seite «Rollen» ansehen"
    ],
    "2": [
      "Mitteilung an den Verein «Einladung zur GV» schicken (Push, sonst E-Mail)",
      "Mitteilung an den Verein «Die CM ist offen» schicken",
      "Beim Partner die Telefonnummer ändern, mit Meldung an ihn",
      "Liste «Für Fairgate» öffnen und die selbst geänderten Angaben abhaken",
      "Im Verlauf die Änderungen von heute ansehen",
      "Zur GV zusagen",
      "Auf der CM-Seite deine Klassierung eintragen"
    ],
    "3": [
      "Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "Dich im Doppel offen allein anmelden, mit «sucht Partner» und einem Kommentar",
      "Die Anfrage von Sepp Spät im Doppel Plausch nicht beantworten",
      "Die Antworten zur GV ansehen",
      "Mitteilung zur GV an «noch keine Antwort» schicken (trifft Otto und die Projektleitung)",
      "Den Ort der GV ändern"
    ],
    "4": [
      "Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "Liste «Für Fairgate» öffnen und abhaken, wer dort steht",
      "Bei Otto Ohnehandy den Ort ändern und vor dem Speichern «Für Fairgate vormerken» anhaken",
      "Otto in der Liste «Für Fairgate» finden und abhaken"
    ],
    "5": [
      "Die Sitzungen von Sepp Spät beenden"
    ],
    "6": [
      "Im Verlauf die Änderungen der Woche ansehen",
      "Deine Anmeldungen ansehen",
      "Unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen",
      "Die Datenschutzerklärung finden",
      "Den Passkey entfernen"
    ]
  },
  "CM-Leitung": {
    "1": [
      "Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "MyTCO auf den Startbildschirm legen",
      "Mit dem Code aus dem Brief einloggen",
      "Passkey einrichten",
      "Push einschalten",
      "Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "Die Hilfe-Seite und den Kontakt für Fragen finden",
      "Im Profil prüfen, ob deine Angaben stimmen",
      "Deine Lizenznummer eintragen",
      "Einen Rufnamen setzen",
      "Am PC die Verwaltung öffnen und mit dem Code per Mail bestätigen",
      "Die Probe-CM mit Anmeldeschluss Mi 9.12. anlegen",
      "Die sechs Kategorien aus der Liste anlegen",
      "Dich als Kontaktperson eintragen",
      "Die Anmeldung öffnen"
    ],
    "2": [
      "Zur GV zusagen",
      "Auf der CM-Seite deine Klassierung eintragen",
      "Dich im Einzel Herren B anmelden und die Bestätigung prüfen",
      "Im Doppel offen den Doppel-Sucher als Partner anfragen"
    ],
    "3": [
      "Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "In der Verwaltung den Wildcard-Antrag des Partners bestätigen"
    ],
    "4": [
      "Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "Doppel-Sucher und Mitgliederverwaltung im Doppel offen zum Paar zusammenlegen",
      "Die Frage an die Turnierleitung beantworten und als erledigt markieren",
      "Das Doppel Plausch absagen"
    ],
    "5": [
      "Den Anmeldeschluss auf Tag 8 (So 13.12.) verschieben",
      "Otto Ohnehandy die Klassierung R8 geben",
      "Ihn von Hand im Einzel Herren 55+ anmelden"
    ],
    "6": [
      "Deine Anmeldungen ansehen",
      "Unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen",
      "Die Datenschutzerklärung finden",
      "Den Passkey entfernen",
      "Die Anmeldung schliessen",
      "Die Anmeldeliste je Kategorie ansehen"
    ]
  },
  "Doppel-Sucher": {
    "1": [
      "Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "MyTCO auf den Startbildschirm legen",
      "Mit dem Code aus dem Brief einloggen",
      "Passkey einrichten",
      "Push einschalten",
      "Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "Die Hilfe-Seite und den Kontakt für Fragen finden",
      "Im Profil prüfen, ob deine Angaben stimmen",
      "Deine Lizenznummer eintragen",
      "Einen Rufnamen setzen"
    ],
    "2": [
      "Zur GV zusagen und sie «In den Kalender» übernehmen",
      "Auf der CM-Seite deine Klassierung eintragen",
      "Die passenden Kategorien ansehen",
      "Dich im Einzel Herren B anmelden und die Bestätigung prüfen",
      "Im Herren-Doppel den Partner anfragen",
      "Wenn du eine zweite E-Mail-Adresse hast, kannst du das Ändern der E-Mail-Adresse testen"
    ],
    "3": [
      "Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "Die Anfrage der CM-Leitung im Doppel offen finden und ablehnen",
      "Im Doppel offen Sepp Spät anfragen und die Anfrage wieder zurückziehen",
      "Dich im Doppel offen allein anmelden, mit «sucht Partner»",
      "Der Turnierleitung eine Frage schreiben"
    ],
    "4": [
      "Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "Ausloggen",
      "Einen neuen Code per Mail holen und damit einloggen",
      "Ausloggen und mit dem Passkey einloggen"
    ],
    "5": [
      "Die Antwort der Turnierleitung lesen"
    ],
    "6": [
      "Deine Anmeldungen ansehen",
      "Unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen",
      "Die Datenschutzerklärung finden",
      "Den Passkey entfernen"
    ]
  },
  "Partner": {
    "1": [
      "Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "MyTCO auf den Startbildschirm legen",
      "Mit dem Code aus dem Brief einloggen",
      "Passkey einrichten",
      "Push einschalten",
      "Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "Die Hilfe-Seite und den Kontakt für Fragen finden",
      "Im Profil prüfen, ob deine Angaben stimmen",
      "Deine Lizenznummer eintragen",
      "Einen Rufnamen setzen"
    ],
    "2": [
      "Zur GV zusagen",
      "Auf der CM-Seite deine Klassierung eintragen",
      "Die passenden Kategorien ansehen",
      "Für Herren A eine Wildcard mit Begründung beantragen",
      "Im Interclub einem Team folgen"
    ],
    "3": [
      "Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen",
      "Die Anfrage des Doppel-Suchers im Herren-Doppel annehmen",
      "Die Meldung zur geänderten Telefonnummer finden",
      "Im Profil wieder deine eigene Nummer eintragen"
    ],
    "4": [
      "Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "Push ausschalten und wieder einschalten",
      "Freiwillig: am PC mit dem Passkey vom Handy einloggen"
    ],
    "6": [
      "Deine Anmeldungen ansehen",
      "Unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen",
      "Die Datenschutzerklärung finden",
      "Den Passkey entfernen"
    ]
  },
  "Spätzünder (Sepp Spät)": {
    "1": [
      "Brief am Laptop öffnen und den QR-Code mit dem Handy scannen",
      "MyTCO auf den Startbildschirm legen",
      "Mit dem Code aus dem Brief einloggen",
      "Passkey einrichten",
      "Push einschalten",
      "Handy neu starten und MyTCO öffnen: noch angemeldet?",
      "Die Hilfe-Seite und den Kontakt für Fragen finden",
      "Im Profil prüfen, ob deine Angaben stimmen (Sepp: laut Steckbrief)",
      "Deine Lizenznummer eintragen (Sepp: keine)",
      "Einen Rufnamen setzen"
    ],
    "2": [
      "Zur GV absagen, mit Bemerkung",
      "Auf der CM-Seite die Klassierung R9 eintragen",
      "Im Doppel Plausch die Mitgliederverwaltung als Partner anfragen"
    ],
    "3": [
      "Prüfen, ob die Mitteilungen «Einladung zur GV» und «Die CM ist offen» per Push oder Mail ankamen"
    ],
    "4": [
      "Die GV ist «zu prüfen» (Ort geändert): Antwort neu bestätigen",
      "Push ausschalten und wieder einschalten",
      "Freiwillig: am PC mit dem Passkey vom Handy einloggen"
    ],
    "5": [
      "Die Meldung zum abgesagten Doppel Plausch finden",
      "Versuchen, dich im Einzel Herren 55+ anzumelden (die Anmeldung ist geschlossen)"
    ],
    "6": [
      "MyTCO öffnen und wieder einloggen (die Sitzung wurde beendet)",
      "Dich im Einzel Herren 55+ anmelden",
      "Dich wieder abmelden",
      "Deine Anmeldungen ansehen",
      "Unten auf «IC» tippen, dann «2L Herren 1», unter «Runde 1» das Spiel antippen, bei «Einzel» die Nr. 3 aufklappen und das solide Ergebnis bestaunen",
      "Die Datenschutzerklärung finden",
      "Den Passkey entfernen"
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
    'Ohne Namen. Bitte keine Namen in die Textfelder. Einmal am Schluss ausfüllen, nach Akt 6, für die ganze Woche. ' +
      'Wer zwei Rollen spielt, füllt es pro Rolle einmal aus.'
  );
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);

  form
    .addCheckboxItem()
    .setTitle('Mit welchen Geräten hast du diese Woche gearbeitet?')
    .setChoiceValues(['iPhone', 'Android', 'PC'])
    .setRequired(true);
  const personaFrage = form.addMultipleChoiceItem().setTitle('Deine Rolle').setRequired(true);

  // Seiten in der Reihenfolge, in der sie im Formular stehen; `danach` = wohin es nach der Seite geht.
  // Pro Rolle folgen ihre Akte nacheinander, nach dem letzten geht es zu «Gesamt».
  const seiten = [];
  const ersteSeite = {};
  for (const persona of ROLLEN) {
    const akte = Object.keys(SCHRITTE[persona]);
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
      if (!ersteSeite[persona]) ersteSeite[persona] = abschnitt;
      seiten.push({ seite: abschnitt, danach: akt === akte[akte.length - 1] ? 'gesamt' : null });
    }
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
  }

  personaFrage.setChoices(ROLLEN.map((p) => personaFrage.createChoice(p, ersteSeite[p])));

  const tabelle = SpreadsheetApp.create('MyTCO Probelauf – Antworten');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, tabelle.getId());

  Logger.log('Formular für die Testpersonen: ' + form.getPublishedUrl());
  Logger.log('Formular bearbeiten: ' + form.getEditUrl());
  Logger.log('Antwort-Tabelle (Link an Claude): ' + tabelle.getUrl());
}
