/* German texts of the interface, by page. Names of foods, places and so on: german-names.js. */

const GERMAN = {
  /* ---------- Used on several pages ---------- */

  Today: 'Heute',
  Save: 'Speichern',
  Add: 'Hinzufügen',
  Edit: 'Bearbeiten',
  Log: 'Eintragen',
  Undo: 'Rückgängig',
  Hide: 'Ausblenden',
  Goal: 'Ziel',
  Water: 'Wasser',
  Minutes: 'Minuten',
  Progress: 'Fortschritt',
  History: 'Verlauf',
  Week: 'Woche',
  'This week': 'Diese Woche',
  'Week of {date}': 'Woche ab {date}',
  'Previous day': 'Vorheriger Tag',
  'Next day': 'Nächster Tag',
  'Previous month': 'Vorheriger Monat',
  'Next month': 'Nächster Monat',
  Period: 'Zeitraum',
  day: 'Tag',
  days: 'Tage',
  set: 'Satz',
  sets: 'Sätze',
  entry: 'Eintrag',
  entries: 'Einträge',
  break: 'Pause',
  breaks: 'Pausen',
  hours: 'Stunden',
  '{amount} of {total}': '{amount} von {total}',
  '{count} of {total} days': '{count} von {total} Tagen',
  'Delete {name}': '{name} löschen',
  'Remove {name}': '{name} entfernen',
  'Remove 250 ml': '250 ml abziehen',

  /* ---------- Sidebar and notices ---------- */

  Dashboard: 'Dashboard',
  Nutrition: 'Ernährung',
  Study: 'Lernen',
  Training: 'Training',
  Habits: 'Gewohnheiten',
  'Profile and goals': 'Profil und Ziele',
  Settings: 'Einstellungen',
  Sections: 'Bereiche',
  Sidebar: 'Seitenleiste',
  'Open sidebar': 'Seitenleiste öffnen',
  'Close sidebar': 'Seitenleiste schließen',
  'Log a meal': 'Mahlzeit eintragen',
  'Back to my data': 'Zurück zu meinen Daten',
  'Start with your own data': 'Mit eigenen Daten starten',
  'You are viewing sample data. Try anything you like, nothing is saved here.':
    'Du siehst Beispieldaten. Probiere alles aus, hier wird nichts gespeichert.',
  'Entries are saved in this browser only.': 'Einträge werden nur in diesem Browser gespeichert.',
  'Your saved data cannot be reached yet.': 'Deine gespeicherten Daten sind noch nicht erreichbar.',
  'Connection to storage lost. Please reload the page.':
    'Verbindung zum Speicher verloren. Bitte lade die Seite neu.',
  'Saving is not possible in this browser.': 'In diesem Browser kann nicht gespeichert werden.',
  'Not saved. Please check your connection and enter it again.':
    'Nicht gespeichert. Bitte prüfe deine Verbindung und trage es noch einmal ein.',

  /* ---------- Dashboard ---------- */

  'of {goal} kcal, {rest} left': 'von {goal} kcal, noch {rest}',
  'of {goal} kcal, {rest} over': 'von {goal} kcal, {rest} darüber',
  '{percent}% done': '{percent}% erledigt',
  'Calculated automatically from your entries': 'Wird automatisch aus deinen Einträgen berechnet',
  'Choose charts': 'Diagramme auswählen',
  'Outlined charts are shown on the dashboard.':
    'Umrandete Diagramme sind auf dem Dashboard zu sehen.',
  'All charts are hidden. Use “Choose charts” to bring them back.':
    'Alle Diagramme sind ausgeblendet. Über „Diagramme auswählen“ holst du sie zurück.',
  '{name} hidden.': '{name} ausgeblendet.',

  /* ---------- Charts ---------- */

  'Training and body': 'Training und Körper',
  'Macro split': 'Makroverteilung',
  'Calories by meal': 'Kalorien nach Mahlzeit',
  'Vitamins and minerals': 'Vitamine und Mineralstoffe',
  'Habit progress': 'Fortschritt der Gewohnheiten',
  'Rate per habit': 'Quote je Gewohnheit',
  'Training volume': 'Trainingsvolumen',
  'Sets per muscle group': 'Sätze je Muskelgruppe',
  'Strength progress': 'Kraftentwicklung',
  'Body weight': 'Körpergewicht',
  'Study time': 'Lernzeit',
  'Study categories': 'Lernkategorien',
  'Show chart': 'Diagramm anzeigen',
  'Show table': 'Tabelle anzeigen',
  'Hide {name}': '{name} ausblenden',
  '{name}. Use the arrow keys to read single values.':
    '{name}. Mit den Pfeiltasten liest du einzelne Werte ab.',
  'No entries in this period yet.': 'In diesem Zeitraum gibt es noch keine Einträge.',
  'no entry': 'kein Eintrag',
  Date: 'Datum',
  Macro: 'Makro',
  Amount: 'Menge',
  Share: 'Anteil',
  Meal: 'Mahlzeit',
  Nutrient: 'Nährstoff',
  Coverage: 'Abdeckung',
  Habit: 'Gewohnheit',
  Rate: 'Quote',
  Time: 'Zeit',
  'Per day': 'Pro Tag',
  'Average {mean} per day': 'Im Schnitt {mean} pro Tag',
  'By macro.': 'Nach Makros.',
  'Share of calories, daily average': 'Anteil der Kalorien, Tagesdurchschnitt',
  'Share per meal, daily average': 'Anteil je Mahlzeit, Tagesdurchschnitt',
  'kcal per day': 'kcal pro Tag',
  'Average share of daily needs covered, lowest first':
    'Durchschnittlich gedeckter Tagesbedarf, niedrigster zuerst',
  'Average {percent}% done': 'Im Schnitt {percent}% erledigt',
  'Share of days on which you did it': 'Anteil der Tage, an denen du es geschafft hast',
  'Weight moved per week, last {count} weeks': 'Bewegtes Gewicht pro Woche, letzte {count} Wochen',
  'Weekly average. Full bar = {count} sets': 'Wochendurchschnitt. Voller Balken = {count} Sätze',
  '{count} sets per week': '{count} Sätze pro Woche',
  'Sets per week': 'Sätze pro Woche',
  'estimated one-rep max': 'geschätztes Maximum für eine Wiederholung',
  'Days weighed': 'Tage mit Gewicht',
  '{change} kg in this period': '{change} kg in diesem Zeitraum',
  'By category, {time} in this period': 'Nach Kategorie, {time} in diesem Zeitraum',
  'Share of study time': 'Anteil der Lernzeit',
  'share of study time': 'Anteil der Lernzeit',

  /* ---------- Nutrition ---------- */

  Macros: 'Makros',
  'Share of calories on the selected day': 'Anteil der Kalorien am ausgewählten Tag',
  'On the selected day': 'Am ausgewählten Tag',
  'Coverage on the selected day, lowest first': 'Abdeckung am ausgewählten Tag, niedrigste zuerst',
  'Log a meal to see your macros.': 'Trage eine Mahlzeit ein, um deine Makros zu sehen.',
  'Log a meal to see your coverage.': 'Trage eine Mahlzeit ein, um deine Abdeckung zu sehen.',
  'Log a meal to see how your calories are spread.':
    'Trage eine Mahlzeit ein, um die Verteilung deiner Kalorien zu sehen.',
  'Sodium: {amount} mg, at most {limit} mg': 'Natrium: {amount} mg, höchstens {limit} mg',
  '(exceeded)': '(überschritten)',
  'Nothing logged yet': 'Noch nichts eingetragen',
  'Grams of {name}': '{name} in Gramm',
  Search: 'Suchen',
  'Search foods': 'Lebensmittel suchen',
  '{calories} kcal per 100 g': '{calories} kcal pro 100 g',
  grams: 'Gramm',
  'Create your own food': 'Eigenes Lebensmittel anlegen',
  Name: 'Name',
  'Values per 100 g, as on the package': 'Werte pro 100 g, wie auf der Packung',
  'Vitamins and minerals (optional)': 'Vitamine und Mineralstoffe (optional)',
  'Copy meal': 'Mahlzeit kopieren',
  'Paste {meal}': '{meal} einfügen',
  'Copied. Open any meal on any day to paste it.':
    'Kopiert. Öffne eine beliebige Mahlzeit an einem beliebigen Tag, um sie einzufügen.',
  '{meal} pasted.': '{meal} eingefügt.',
  'How does this work?': 'Wie funktioniert das?',
  'This card only looks at the meals of the selected day.':
    'Hier zählen nur die Mahlzeiten des ausgewählten Tages.',
  'It lists fibre, vitamins and minerals that are below {percent}% of your daily goal: at most {count}, fibre first and then the lowest value.':
    'Aufgeführt sind Ballaststoffe, Vitamine und Mineralstoffe unter {percent}% deines Tagesziels: höchstens {count}, zuerst Ballaststoffe, dann der niedrigste Wert.',
  'Next to each one are the three built-in foods with the most of it in a usual serving.':
    'Daneben stehen die drei Standard-Lebensmittel, die davon in einer üblichen Portion am meisten enthalten.',
  'Below that is the protein that is still missing, if any.':
    'Darunter steht, wie viel Protein gegebenenfalls noch fehlt.',
  'Your goals come from your profile and general reference values for adults.':
    'Deine Ziele ergeben sich aus deinem Profil und allgemeinen Referenzwerten für Erwachsene.',
  'Balance over weeks and months': 'Ausgewogenheit über Wochen und Monate',
  'What to eat in the next days': 'Was du in den nächsten Tagen essen kannst',
  'Based on your last {count} logged days, without today':
    'Anhand deiner letzten {count} eingetragenen Tage, ohne heute',
  'Recommendations appear after {count} days with meals.':
    'Empfehlungen erscheinen nach {count} Tagen mit Mahlzeiten.',
  'Your last days were balanced. Keep it up.': 'Deine letzten Tage waren ausgewogen. Weiter so.',
  'The average of these days shows what is missing: protein, fibre, vitamins or minerals.':
    'Der Durchschnitt dieser Tage zeigt, was fehlt: Protein, Ballaststoffe, Vitamine oder Mineralstoffe.',
  'The foods are chosen so that together they fill these gaps. The percentages are the share of your daily goal in one serving.':
    'Die Lebensmittel sind so ausgewählt, dass sie zusammen diese Lücken füllen. Die Prozente geben an, wie viel deines Tagesziels in einer Portion steckt.',
  'Foods that you already eat are preferred.': 'Lebensmittel, die du schon isst, werden bevorzugt.',
  '“Less” appears when calories, fat or sodium were too high on average.':
    '„Weniger“ erscheint, wenn Kalorien, Fett oder Natrium im Schnitt zu hoch waren.',
  'Products from a barcode often come without vitamins and minerals. These can then look lower than they are.':
    'Bei Produkten per Barcode fehlen Vitamine und Mineralstoffe oft. Sie können dann niedriger aussehen, als sie sind.',
  'Less {name}': 'Weniger {name}',
  '{percent}% of your goal, mostly from {foods}':
    '{percent}% deines Ziels, vor allem durch {foods}',
  Trends: 'Trends',
  'Average of': 'Durchschnitt über',
  'Trends appear after {count} days with meals.':
    'Trends erscheinen nach {count} Tagen mit Mahlzeiten.',
  'Over the last 7 days, {count} of {total} values are on target.':
    'In den letzten 7 Tagen liegen {count} von {total} Werten im Ziel.',
  'Over 30 days it is {count}.': 'Über 30 Tage sind es {count}.',
  'Over 90 days it is {count}.': 'Über 90 Tage sind es {count}.',
  steady: 'gleichbleibend',
  'Each arrow compares an average with the next longer one: the week with the month, and the month with three months.':
    'Jeder Pfeil vergleicht einen Durchschnitt mit dem nächstlängeren: die Woche mit dem Monat und den Monat mit drei Monaten.',
  'Calories, carbohydrates and fat should be close to 100%. Sodium should stay below 100%. Everything else should reach 100%.':
    'Kalorien, Kohlenhydrate und Fett sollten nahe 100% liegen. Natrium sollte unter 100% bleiben. Alles andere sollte 100% erreichen.',
  'What still helps today': 'Was heute noch hilft',
  'Suggestions appear as soon as something is logged.':
    'Vorschläge erscheinen, sobald etwas eingetragen ist.',
  'All values are at {percent}% or more.': 'Alle Werte liegen bei mindestens {percent}%.',
  '{amount} g protein to go': 'Noch {amount} g Protein',
  'For muscle growth, best spread over several meals of about {amount} g each.':
    'Für den Muskelaufbau am besten auf mehrere Mahlzeiten mit je etwa {amount} g verteilt.',
  'Edit meal': 'Mahlzeit bearbeiten',
  'Add a meal': 'Mahlzeit hinzufügen',
  Close: 'Schließen',
  Total: 'Gesamt',
  Photo: 'Foto',
  Barcode: 'Barcode',
  Describe: 'Beschreiben',
  food: 'Lebensmittel',
  foods: 'Lebensmittel',
  'Add foods': 'Lebensmittel hinzufügen',
  'Nothing here yet. Add foods in one of these ways:':
    'Noch nichts eingetragen. So kannst du Lebensmittel hinzufügen:',
  'Not found. You can create it yourself.': 'Nicht gefunden. Du kannst es selbst anlegen.',
  '{meal} saved.': '{meal} gespeichert.',
  '{food} added. Please check the amount.': '{food} hinzugefügt. Bitte prüfe die Menge.',
  '{entries} added. Please check the amounts.': '{entries} hinzugefügt. Bitte prüfe die Mengen.',
  'Estimates by AI need an account.': 'Für Schätzungen durch die KI brauchst du ein Konto.',
  'The AI from Anthropic only estimates. Please check foods and amounts before you save.':
    'Die KI von Anthropic schätzt nur. Bitte prüfe Lebensmittel und Mengen vor dem Speichern.',
  'The photo is being examined …': 'Das Foto wird ausgewertet …',
  'Take or choose a photo': 'Foto aufnehmen oder auswählen',
  'What did you eat?': 'Was hast du gegessen?',
  'For example: two slices of wholegrain bread with cheese and a glass of orange juice':
    'Zum Beispiel: zwei Scheiben Vollkornbrot mit Käse und ein Glas Orangensaft',
  'The meal is being estimated …': 'Die Mahlzeit wird geschätzt …',
  Estimate: 'Schätzen',
  'Describe what you ate.': 'Beschreibe, was du gegessen hast.',
  'No food was recognised.': 'Es wurde kein Lebensmittel erkannt.',
  'Please sign in again to use this.': 'Bitte melde dich dafür neu an.',
  'Estimates by AI are not set up yet.': 'Schätzungen durch die KI sind noch nicht eingerichtet.',
  'You have used all estimates for today. Tomorrow there are new ones.':
    'Du hast alle Schätzungen für heute verbraucht. Morgen gibt es neue.',
  'All estimates for today are used up. Tomorrow there are new ones.':
    'Alle Schätzungen für heute sind verbraucht. Morgen gibt es neue.',
  'The estimates cannot be reached. Is there a connection, and are they set up?':
    'Die Schätzung ist nicht erreichbar. Besteht eine Verbindung, und ist sie schon eingerichtet?',
  'The meal could not be estimated. Please try again.':
    'Die Mahlzeit konnte nicht geschätzt werden. Bitte versuche es noch einmal.',
  'That did not work. Please check your connection.':
    'Das hat nicht geklappt. Bitte prüfe deine Verbindung.',
  'Hold the barcode in front of the camera.': 'Halte den Barcode vor die Kamera.',
  'Scan with the camera': 'Mit der Kamera scannen',
  'Or type the number under the barcode': 'Oder tippe die Nummer unter dem Barcode ein',
  'Find product': 'Produkt suchen',
  'Product data from': 'Produktdaten von',
  'This is not a valid barcode number.': 'Das ist keine gültige Barcode-Nummer.',
  'This product is not known completely. You can add it yourself.':
    'Dieses Produkt ist nicht vollständig bekannt. Du kannst es selbst anlegen.',
  'This browser gives no access to the camera. Please type the number.':
    'Dieser Browser gibt keinen Zugriff auf die Kamera. Bitte tippe die Nummer ein.',
  'The camera is blocked. Please allow it in the browser or type the number.':
    'Die Kamera ist gesperrt. Bitte erlaube sie im Browser oder tippe die Nummer ein.',
  'The camera could not be started. Please type the number.':
    'Die Kamera konnte nicht gestartet werden. Bitte tippe die Nummer ein.',
  'You can use the food at once. Everybody can as soon as an admin has approved it.':
    'Du kannst das Lebensmittel sofort verwenden. Alle anderen, sobald ein Admin es freigegeben hat.',
  'Without an account only you can use the food, in this browser.':
    'Ohne Konto kannst nur du das Lebensmittel verwenden, in diesem Browser.',
  'There is already something similar': 'Es gibt schon etwas Ähnliches',
  'Choose one of these foods, or add yours anyway.':
    'Wähle eines dieser Lebensmittel oder füge deines trotzdem hinzu.',
  'Add anyway': 'Trotzdem hinzufügen',
  'Saved and handed in for approval.': 'Gespeichert und zur Freigabe eingereicht.',
  'Saved as your own food.': 'Als eigenes Lebensmittel gespeichert.',
  'Foods to approve': 'Lebensmittel freigeben',
  'Approved foods': 'Freigegebene Lebensmittel',
  'No food is waiting.': 'Kein Lebensmittel wartet auf Freigabe.',
  'Similar: {foods}': 'Ähnlich: {foods}',
  Approve: 'Freigeben',
  Reject: 'Ablehnen',
  'Enter an amount in grams.': 'Gib eine Menge in Gramm ein.',
  'Give the food a name.': 'Gib dem Lebensmittel einen Namen.',
  'Enter the calories per 100 g.': 'Gib die Kalorien pro 100 g ein.',

  /* ---------- Study ---------- */

  'Study time over the day': 'Lernzeit über den Tag',
  'Usual study time over the day': 'Übliche Lernzeit über den Tag',
  'No study time with start and end on this day yet.':
    'An diesem Tag gibt es noch keine Lernzeit mit Beginn und Ende.',
  '{time} without a start time are not shown.': '{time} ohne Uhrzeit sind nicht enthalten.',
  Average: 'Durchschnitt',
  'Average of {days}': 'Durchschnitt über {days}',
  'Appears as soon as the timer has recorded study time.':
    'Erscheint, sobald der Timer Lernzeit aufgezeichnet hat.',
  'Edit {name}': '{name} bearbeiten',
  'Edit study time': 'Lernzeit bearbeiten',
  'Started at': 'Beginn',
  'Ended at': 'Ende',
  'Breaks count as study time. Time in which the timer was paused does not.':
    'Pausen zählen als Lernzeit. Zeit, in der der Timer angehalten war, zählt nicht.',
  'Enter both start and end, or neither.': 'Gib Beginn und Ende an oder keines von beiden.',
  'The study time is longer than the time between start and end.':
    'Die Lernzeit ist länger als die Zeit zwischen Beginn und Ende.',
  'This round is not over yet. You can edit it afterwards.':
    'Diese Runde läuft noch. Danach kannst du sie bearbeiten.',
  'Study time changed.': 'Lernzeit geändert.',
  'higher than before': 'höher als zuvor',
  'lower than before': 'niedriger als zuvor',
  unchanged: 'unverändert',
  'Increased most': 'Am stärksten gestiegen',
  'Decreased most': 'Am stärksten gesunken',
  'The numbers are the average share of your daily goal. Today is left out.':
    'Die Zahlen sind der durchschnittliche Anteil deines Tagesziels. Heute zählt nicht mit.',
  'Green means that the value has increased, red that it has decreased. Whether that is good depends on the value.':
    'Grün heißt, der Wert ist gestiegen, rot, er ist gesunken. Ob das gut ist, hängt vom Wert ab.',
  'Study time this week': 'Lernzeit diese Woche',
  'No study time logged this week yet.': 'Diese Woche ist noch keine Lernzeit eingetragen.',
  '{time} studied': '{time} gelernt',
  'Nothing logged yet. The timer adds your study time here automatically.':
    'Noch nichts eingetragen. Der Timer trägt deine Lernzeit hier automatisch ein.',
  Category: 'Kategorie',
  'Edit categories': 'Kategorien bearbeiten',
  'New category': 'Neue Kategorie',
  'Enter the study time in minutes.': 'Gib die Lernzeit in Minuten ein.',
  'Study time deleted.': 'Lernzeit gelöscht.',
  'Give the category a name.': 'Gib der Kategorie einen Namen.',
  'This category already exists.': 'Diese Kategorie gibt es schon.',
  'At least one category must remain.': 'Mindestens eine Kategorie muss bleiben.',
  'Category removed. Logged study time is kept.':
    'Kategorie entfernt. Eingetragene Lernzeit bleibt erhalten.',

  /* ---------- Study timer ---------- */

  'Study timer': 'Lerntimer',
  'Timer settings': 'Timer-Einstellungen',
  'Open timer': 'Timer öffnen',
  'Minimise timer': 'Timer verkleinern',
  Minimise: 'Verkleinern',
  'Hide panel': 'Bedienfeld ausblenden',
  'Show or hide panel': 'Bedienfeld ein- oder ausblenden',
  'Drag to turn': 'Zum Drehen ziehen',
  Break: 'Pause',
  Rounds: 'Runden',
  'in minutes': 'in Minuten',
  'Decrease {name}': '{name} verringern',
  'Increase {name}': '{name} erhöhen',
  Subject: 'Fach',
  'Choose picture': 'Bild auswählen',
  Ready: 'Bereit',
  Done: 'Fertig',
  Start: 'Starten',
  Pause: 'Pausieren',
  Resume: 'Fortsetzen',
  End: 'Beenden',
  'New session': 'Neue Sitzung',
  paused: 'angehalten',
  '{place} reached': 'Ziel erreicht: {place}',
  'Session complete': 'Lernzeit geschafft',
  'End session': 'Lernzeit beenden',
  'Study time {round} of {rounds}': 'Lernzeit {round} von {rounds}',
  '{time} of study': '{time} Lernzeit',
  '{time} of study, including {breaks}': '{time} Lernzeit, inklusive {breaks}',
  '{time} of study left': 'Noch {time} Lernzeit',
  'Session ended, {time} of study time logged.': 'Sitzung beendet, {time} Lernzeit eingetragen.',
  'Session ended, less than a minute is not logged.':
    'Sitzung beendet. Weniger als eine Minute wird nicht eingetragen.',

  /* ---------- Sound ---------- */

  'Background sound': 'Hintergrundklang',
  'Turn background sound on': 'Hintergrundklang einschalten',
  'Turn background sound off': 'Hintergrundklang ausschalten',
  Volume: 'Lautstärke',
  'Matches the picture': 'Passend zum Bild',
  'Calm music': 'Ruhige Musik',
  Rain: 'Regen',
  Waves: 'Wellen',
  Brook: 'Bach',
  Forest: 'Wald',
  Campfire: 'Lagerfeuer',
  Wind: 'Wind',
  'Summer night': 'Sommernacht',
  'Night train': 'Nachtzug',
  Off: 'Aus',

  /* ---------- Training ---------- */

  'Log a set': 'Satz eintragen',
  Exercise: 'Übung',
  'Muscle group': 'Muskelgruppe',
  'Weight (kg)': 'Gewicht (kg)',
  Reps: 'Wiederholungen',
  'Last time on {date}: {weight} kg × {reps}': 'Zuletzt am {date}: {weight} kg × {reps}',
  'No earlier set for this exercise': 'Noch kein früherer Satz dieser Übung',
  'Save set': 'Satz speichern',
  'Other sport': 'Anderer Sport',
  Sport: 'Sportart',
  'Kilometres (optional)': 'Kilometer (optional)',
  'Save sport': 'Sport speichern',
  'Nothing logged yet. Choose an exercise and save your first set.':
    'Noch nichts eingetragen. Wähle eine Übung und speichere deinen ersten Satz.',
  '{sets}, {volume} kg moved': '{sets}, {volume} kg bewegt',
  'Body weight (kg)': 'Körpergewicht (kg)',
  'Exercise for strength progress': 'Übung für die Kraftentwicklung',
  'Recent sessions': 'Letzte Einheiten',
  'Your saved sessions will appear here.': 'Hier erscheinen deine gespeicherten Einheiten.',
  'training day': 'Trainingstag',
  'training days': 'Trainingstage',
  'Choose an exercise.': 'Wähle eine Übung.',
  'Enter the reps.': 'Gib die Wiederholungen ein.',
  'Set deleted.': 'Satz gelöscht.',
  'Enter a sport.': 'Gib eine Sportart ein.',
  'Enter the duration in minutes.': 'Gib die Dauer in Minuten ein.',
  'Session deleted.': 'Einheit gelöscht.',
  'Enter your weight in kg.': 'Gib dein Gewicht in kg ein.',
  'Weight saved.': 'Gewicht gespeichert.',

  /* ---------- Habits ---------- */

  '{percent}% done on the selected day': '{percent}% am ausgewählten Tag erledigt',
  automatic: 'automatisch',
  'New habit': 'Neue Gewohnheit',
  'For example, stretch for 10 minutes': 'Zum Beispiel 10 Minuten dehnen',
  'Give the habit a name.': 'Gib der Gewohnheit einen Namen.',
  'Habit deleted.': 'Gewohnheit gelöscht.',

  /* ---------- Profile ---------- */

  'These details are used to calculate your daily needs. You then start with an empty diary.':
    'Aus diesen Angaben wird dein Tagesbedarf berechnet. Danach startest du mit einem leeren Tagebuch.',
  'Your daily goals are based on these details.': 'Deine Tagesziele beruhen auf diesen Angaben.',
  'Reference values for': 'Referenzwerte für',
  'Please choose': 'Bitte wählen',
  Men: 'Männer',
  Women: 'Frauen',
  Age: 'Alter',
  'Height (cm)': 'Größe (cm)',
  'Daily life and exercise': 'Alltag und Sport',
  'Mostly sitting, little exercise': 'Überwiegend sitzend, wenig Sport',
  'Training 3 to 4 times a week': 'Training 3- bis 4-mal pro Woche',
  'Training 5 to 6 times a week': 'Training 5- bis 6-mal pro Woche',
  'Physical work and training': 'Körperliche Arbeit und Training',
  'Build muscle (+300 kcal)': 'Muskeln aufbauen (+300 kcal)',
  'Maintain weight': 'Gewicht halten',
  'Lose fat (−400 kcal)': 'Fett verlieren (−400 kcal)',
  'Set individual goals yourself': 'Einzelne Ziele selbst festlegen',
  'Empty fields are calculated. The grey value currently applies.':
    'Leere Felder werden berechnet. Es gilt der graue Wert.',
  'Water (ml)': 'Wasser (ml)',
  'Start your own diary': 'Eigenes Tagebuch starten',
  'View sample data': 'Beispieldaten ansehen',
  'Basal metabolic rate after Mifflin-St Jeor. Protein 1.8 g per kg body weight (2 g when losing fat).':
    'Grundumsatz nach Mifflin-St Jeor. Protein 1,8 g pro kg Körpergewicht (2 g beim Fettverlust).',
  'Vitamins and minerals are guide values for adults, based on DGE (German Nutrition Society) and EFSA.':
    'Vitamine und Mineralstoffe sind Richtwerte für Erwachsene, angelehnt an DGE und EFSA.',
  'Choose the reference values.': 'Wähle die Referenzwerte.',
  'The formula applies to adults aged 18 to 100.':
    'Die Formel gilt für Erwachsene von 18 bis 100 Jahren.',
  'Enter your height in cm.': 'Gib deine Größe in cm ein.',
  'Your data is still loading. Please try again in a moment.':
    'Deine Daten werden noch geladen. Bitte versuche es gleich noch einmal.',
  'Your diary is ready.': 'Dein Tagebuch ist bereit.',
  'Goals saved.': 'Ziele gespeichert.',

  /* ---------- Settings ---------- */

  'They apply to this device.': 'Sie gelten für dieses Gerät.',
  Appearance: 'Aussehen',
  Brightness: 'Helligkeit',
  'Like the browser': 'Wie im Browser',
  Light: 'Hell',
  Dark: 'Dunkel',
  Theme: 'Theme',
  Ocean: 'Ozean',
  'Seasonal themes': 'Saisonale Themes',
  'Colours of the season': 'Farben der Saison',
  'Effects such as falling snow': 'Effekte wie fallender Schnee',
  'By date: {season}': 'Nach Datum: {season}',
  'New Year': 'Neujahr',
  'Christmas time': 'Weihnachtszeit',
  'Valentine’s Day': 'Valentinstag',
  Easter: 'Ostern',
  Winter: 'Winter',
  Spring: 'Frühling',
  Summer: 'Sommer',
  Autumn: 'Herbst',
  Lavender: 'Lavendel',
  Rose: 'Rosé',
  Graphite: 'Graphit',
  'Accent colour': 'Akzentfarbe',
  'Accent colour {colour}': 'Akzentfarbe {colour}',
  'Own accent colour': 'Eigene Akzentfarbe',
  'From the theme': 'Vom Theme',
  Font: 'Schrift',
  Classic: 'Klassisch',
  Modern: 'Modern',
  Rounded: 'Rund',
  Elegant: 'Elegant',
  'Easy to read': 'Gut lesbar',
  System: 'System',
  Language: 'Sprache',
  'Your own entries stay as you typed them.':
    'Eigene Einträge bleiben so, wie du sie geschrieben hast.',
  'Sound of the timer': 'Klang des Timers',
  Listen: 'Anhören',
  'Signals at start, breaks and end': 'Signaltöne bei Start, Pausen und Ende',

  App: 'App',
  'Install app': 'App installieren',
  'You are using the installed app.': 'Du benutzt die installierte App.',
  'Installed. Open the app from your home screen or your programs.':
    'Installiert. Öffne die App über deinen Startbildschirm oder deine Programme.',
  'On the iPhone and iPad: open this page in Safari, tap Share and then “Add to Home Screen”.':
    'Auf iPhone und iPad: Öffne diese Seite in Safari, tippe auf Teilen und dann auf „Zum Home-Bildschirm“.',
  'In Chrome and Edge: use the install icon in the address bar. In Safari on the Mac: File, then “Add to Dock”.':
    'In Chrome und Edge: Nutze das Installieren-Symbol in der Adressleiste. In Safari am Mac: Ablage, dann „Zum Dock hinzufügen“.',
  'Your entries stay on this device. With an account they are the same on every device.':
    'Deine Einträge bleiben auf diesem Gerät. Mit einem Konto sind sie auf jedem Gerät gleich.',
  'Sign in with the same account on every device to see the same entries.':
    'Melde dich auf jedem Gerät mit demselben Konto an, dann siehst du überall dieselben Einträge.',
  'Without internet': 'Ohne Internet',
  'The app also starts without internet. Pictures of the timer are available once you have seen them, or all of them after a download of about 30 MB.':
    'Die App startet auch ohne Internet. Bilder des Timers sind verfügbar, sobald du sie einmal gesehen hast, oder alle nach einem Download von etwa 30 MB.',
  'Save all pictures': 'Alle Bilder speichern',
  'Save pictures again': 'Bilder erneut speichern',
  'Saving … {percent} %': 'Speichert … {percent} %',
  'All pictures are saved on this device.': 'Alle Bilder sind auf diesem Gerät gespeichert.',
  'The pictures could not be saved. Is there a connection to the internet?':
    'Die Bilder konnten nicht gespeichert werden. Besteht eine Verbindung zum Internet?',

  Account: 'Konto',
  'Sign in': 'Anmelden',
  'Signed in': 'Angemeldet',
  'Sign out': 'Abmelden',
  'Create account': 'Konto erstellen',
  'I already have an account': 'Ich habe schon ein Konto',
  'Forgot password?': 'Passwort vergessen?',
  'Send link': 'Link senden',
  Back: 'Zurück',
  Cancel: 'Abbrechen',
  'E-mail address': 'E-Mail-Adresse',
  Password: 'Passwort',
  'New password (at least {count} characters)': 'Neues Passwort (mindestens {count} Zeichen)',
  'Choose a new password': 'Neues Passwort wählen',
  'Save password': 'Passwort speichern',
  'Change password': 'Passwort ändern',
  'Your entries belong to your account and are the same on every device.':
    'Deine Einträge gehören zu deinem Konto und sind auf jedem Gerät gleich.',
  'With an account your entries are the same on every device. Without one they stay in this browser.':
    'Mit einem Konto sind deine Einträge auf jedem Gerät gleich. Ohne Konto bleiben sie in diesem Browser.',
  'Accounts only work on the web address of the app.':
    'Konten funktionieren nur an der Internetadresse der App.',
  'Please sign in again, so that your changes reach your account.':
    'Bitte melde dich erneut an, damit deine Änderungen in dein Konto kommen.',
  'Everything is saved in your account.': 'Alles ist in deinem Konto gespeichert.',
  'Saving …': 'Speichert …',
  'No connection. Your changes are on this device and follow later.':
    'Keine Verbindung. Deine Änderungen sind auf diesem Gerät und werden später übertragen.',
  'The server does not accept the changes at the moment. They stay on this device.':
    'Der Server nimmt die Änderungen gerade nicht an. Sie bleiben auf diesem Gerät.',
  'Some changes are not in your account yet. If you sign out now, they are lost.':
    'Einige Änderungen sind noch nicht in deinem Konto. Wenn du dich jetzt abmeldest, gehen sie verloren.',
  'Stay signed in': 'Angemeldet bleiben',
  'Sign out anyway': 'Trotzdem abmelden',
  'When you sign out, your entries are removed from this device. They stay in your account.':
    'Beim Abmelden werden deine Einträge von diesem Gerät entfernt. In deinem Konto bleiben sie.',
  'Entries on this device': 'Einträge auf diesem Gerät',
  'This browser still has entries that were made without an account. Do you want to add them to your account?':
    'In diesem Browser gibt es noch Einträge, die ohne Konto entstanden sind. Möchtest du sie in dein Konto übernehmen?',
  'Add to my account': 'In mein Konto übernehmen',
  'The entries of this device are now in your account.':
    'Die Einträge dieses Geräts sind jetzt in deinem Konto.',
  'Delete account': 'Konto löschen',
  'Keep account': 'Konto behalten',
  'Delete for good': 'Endgültig löschen',
  'Your account and all its entries are deleted at once and for good. Save a backup before, if you want to keep them.':
    'Dein Konto und alle Einträge werden sofort und endgültig gelöscht. Speichere vorher eine Sicherung, wenn du sie behalten möchtest.',
  'Your account and all its entries are deleted.': 'Dein Konto und alle Einträge sind gelöscht.',
  'You are signed out.': 'Du bist abgemeldet.',
  'Your new password is saved.': 'Dein neues Passwort ist gespeichert.',
  'Your entries are loading …': 'Deine Einträge werden geladen …',
  'Your entries could not be loaded. The app keeps trying.':
    'Deine Einträge konnten nicht geladen werden. Die App versucht es weiter.',
  'This device has no space left. Changes are only saved with internet.':
    'Auf diesem Gerät ist kein Platz mehr. Änderungen werden nur mit Internet gespeichert.',
  'The password needs at least {count} characters.':
    'Das Passwort braucht mindestens {count} Zeichen.',
  'Almost done: we have sent an e-mail to {email}. Open the link in it, then you can sign in. If you already have an account, sign in right away.':
    'Fast fertig: Wir haben eine E-Mail an {email} geschickt. Öffne den Link darin, dann kannst du dich anmelden. Falls du schon ein Konto hast, melde dich direkt an.',
  'If there is an account for {email}, an e-mail with a link for a new password is on its way.':
    'Falls es für {email} ein Konto gibt, ist eine E-Mail mit einem Link für ein neues Passwort unterwegs.',
  'The e-mail address or the password is wrong.':
    'Die E-Mail-Adresse oder das Passwort ist falsch.',
  'Please confirm your e-mail address first. The link is in your inbox.':
    'Bitte bestätige zuerst deine E-Mail-Adresse. Der Link ist in deinem Postfach.',
  'There is already an account with this address. Please sign in.':
    'Mit dieser Adresse gibt es schon ein Konto. Bitte melde dich an.',
  'This e-mail address is not accepted.': 'Diese E-Mail-Adresse wird nicht angenommen.',
  'The app cannot send e-mails to this address yet.':
    'Die App kann an diese Adresse noch keine E-Mails senden.',
  'This password is too easy to guess. Please choose another one.':
    'Dieses Passwort ist zu leicht zu erraten. Bitte wähle ein anderes.',
  'This is already your password.': 'Das ist schon dein Passwort.',
  'New accounts cannot be created at the moment.':
    'Im Moment können keine neuen Konten erstellt werden.',
  'Too many e-mails were sent. Please try again in an hour.':
    'Es wurden zu viele E-Mails verschickt. Bitte versuche es in einer Stunde noch einmal.',
  'Too many attempts. Please wait a few minutes.':
    'Zu viele Versuche. Bitte warte ein paar Minuten.',
  'This link is no longer valid. Please ask for a new one.':
    'Dieser Link gilt nicht mehr. Bitte fordere einen neuen an.',
  'There is no connection to the server.': 'Es gibt keine Verbindung zum Server.',
  'That did not work. Please try again later.':
    'Das hat nicht geklappt. Bitte versuche es später noch einmal.',

  Backup: 'Sicherung',
  'A file with all your entries. Restoring adds what is missing, entries that you already have stay as they are.':
    'Eine Datei mit allen deinen Einträgen. Beim Einspielen wird ergänzt, was fehlt. Vorhandene Einträge bleiben, wie sie sind.',
  'Save backup': 'Sicherung speichern',
  'Restore backup': 'Sicherung einspielen',
  'This file is not a backup of the tracker.': 'Diese Datei ist keine Sicherung des Trackers.',
  'The backup is restored.': 'Die Sicherung ist eingespielt.',
  'Everything from the backup is already in your diary.':
    'Alles aus der Sicherung ist schon in deinem Tagebuch.',

  'Without an account': 'Ohne Konto',
  'With an account': 'Mit Konto',
};
