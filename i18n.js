/* Interface language: Hebrew (the source), English and Russian.
   The interface is written in Hebrew; this file swaps its words for the chosen
   language as the page draws them. Songs, artists, charts, recordings and
   anything the band typed stay exactly as they are. */
(function (root) {
  'use strict';
  const LANGS = { he: { name: 'עברית', dir: 'rtl' }, en: { name: 'English', dir: 'ltr' }, ru: { name: 'Русский', dir: 'ltr' } };

  /* Hebrew → [English, Russian]. Keys are whole pieces of text as they appear on screen. */
  const D = {
    'דא יאמן וחסרי הרגש': ['Da Yaman & the Heartless', 'Да Яман и Бесчувственные'],
    'חדר הג׳אם': ['The Jam Room', 'Джем-комната'],
    'מי אנחנו': ['About us', 'О нас'],
    'שיר בהפתעה': ['Surprise me', 'Случайная песня'],
    '＋ שיר חדש': ['＋ New song', '＋ Новая песня'],
    'בחירת ספרייה, סטליסט או הקלטות': ['Choose library, setlist or recordings', 'Выбор: библиотека, сет-лист или записи'],
    'כל השירים': ['All songs', 'Все песни'],
    'הסטליסט': ['Setlist', 'Сет-лист'],
    'הקלטות': ['Recordings', 'Записи'],
    'חיפוש שיר או אמן…': ['Search song or artist…', 'Поиск песни или исполнителя…'],
    'חיפוש שיר או אמן': ['Search song or artist', 'Поиск песни или исполнителя'],
    'חיפוש לפי תאריך או שם…': ['Search by date or name…', 'Поиск по дате или названию…'],
    'חיפוש הקלטה': ['Search recordings', 'Поиск записи'],
    'הכול': ['All', 'Все'],
    'ישראלי': ['Israeli', 'Израильские'],
    'לועזי': ['International', 'Зарубежные'],
    'עם דף נגינה': ['With chart', 'С аккордами'],
    'עם דף מקור': ['With source page', 'Со страницей-источником'],
    'הכי מנוגנים': ['Most played', 'Чаще всего'],
    'מיון': ['Sort', 'Сортировка'],
    'דפי נגינה קודם': ['Charts first', 'Сначала с аккордами'],
    'לפי שם': ['By title', 'По названию'],
    'לפי אמן': ['By artist', 'По исполнителю'],
    'נפתחו לאחרונה': ['Recently opened', 'Недавно открытые'],
    'ייבוא ספר שירים': ['Import songbook', 'Импорт сборника'],
    'דפי מקור': ['Source pages', 'Страницы-источники'],
    'אקורדים': ['Chords', 'Аккорды'],
    'מקור': ['Source', 'Источник'],
    'כבר בסטליסט': ['Already in the setlist', 'Уже в сет-листе'],
    'להוסיף לסטליסט של הערב': ['Add to tonight\'s setlist', 'Добавить в сет-лист вечера'],
    'להתחיל מהראשון': ['Start from the top', 'Начать с первой'],
    'שיתוף': ['Share', 'Поделиться'],
    'ערבוב': ['Shuffle', 'Перемешать'],
    'להוסיף 5 אקראיים': ['Add 5 random', 'Добавить 5 случайных'],
    'ניקוי': ['Clear', 'Очистить'],
    'התור ריק. מוסיפים שירים עם + ברשימה או בדף השיר, והם מופיעים כאן לפי הסדר.': ['The queue is empty. Add songs with + in the list or on a song page, and they appear here in order.', 'Очередь пуста. Добавляйте песни кнопкой + в списке или на странице песни — они появятся здесь по порядку.'],
    'לא נמצא. אפשר להוסיף אותו עם "שיר חדש" למעלה.': ['Not found. You can add it with "New song" above.', 'Не найдено. Можно добавить через «Новая песня» вверху.'],
    'אין עדיין הקלטות.': ['No recordings yet.', 'Записей пока нет.'],
    'לא נמצא ג׳אם כזה.': ['No such jam found.', 'Такой джем не найден.'],
    'כל ההקלטות בגוגל דרייב': ['All recordings on Google Drive', 'Все записи на Google Диске'],
    'בלי תאריך': ['No date', 'Без даты'],
    'בוחרים שיר ומתחילים לנגן': ['Pick a song and start playing', 'Выберите песню и играйте'],
    'ספריית שירים': ['Song library', 'Библиотека'],
    '+ לסטליסט': ['+ Setlist', '+ В сет-лист'],
    '✓ בסטליסט': ['✓ In setlist', '✓ В сет-листе'],
    'דף הנגינה של הלהקה': ['The band\'s chart', 'Аккорды группы'],
    'גרסה אישית': ['Personal version', 'Личная версия'],
    'שלד אקורדים': ['Chord outline', 'Схема аккордов'],
    'טרם נוסף דף נגינה': ['No chart yet', 'Аккордов пока нет'],
    'דף מקור בלבד': ['Source page only', 'Только страница-источник'],
    'מילים ואקורדים מדף המקור': ['Words and chords from the source page', 'Слова и аккорды со страницы-источника'],
    'מילים וליווי מקוריים לתרגול': ['Original practice words and chords', 'Оригинальный текст и аккорды для разминки'],
    'ליווי מוצע לג׳אם': ['Suggested jam chords', 'Предлагаемые аккорды для джема'],
    'האקורדים של לירון': ['Liron\'s chords', 'Аккорды Лирона'],
    'סולם': ['Key', 'Тональность'],
    'סולם דף האקורדים': ['Chart key', 'Тональность аккордов'],
    '(משוער)': ['(estimated)', '(примерно)'],
    '# בית': ['# Verse', '# Куплет'],
    '[Am]שורה של [G]שיר': ['[Am]a line of [G]a song', '[Am]строка [G]песни'],
    '{title: שם השיר}': ['{title: Song title}', '{title: Название}'],
    '{artist: שם האמן}': ['{artist: Artist name}', '{artist: Исполнитель}'],
    '# פזמון': ['# Chorus', '# Припев'],
    '[פזמון]': ['[Chorus]', '[Припев]'],
    'סולם מקורי': ['Original key', 'Исходная тональность'],
    'חצי טון למטה': ['Half step down', 'На полтона ниже'],
    'חצי טון למעלה': ['Half step up', 'На полтона выше'],
    'גלילה': ['Scroll', 'Прокрутка'],
    'עצירה': ['Stop', 'Стоп'],
    'גלילה איטית יותר': ['Scroll slower', 'Медленнее'],
    'גלילה מהירה יותר': ['Scroll faster', 'Быстрее'],
    'לפי אורך': ['By length', 'По длине'],
    'הקטנת הכתב': ['Smaller text', 'Мельче'],
    'הגדלת הכתב': ['Larger text', 'Крупнее'],
    'א−': ['A−', 'A−'],
    'א+': ['A+', 'A+'],
    'מסך מלא': ['Full screen', 'Полный экран'],
    'יציאה ממסך מלא': ['Exit full screen', 'Выйти из полного экрана'],
    'תיקון אקורדים': ['Fix chords', 'Правка аккордов'],
    'עריכה': ['Edit', 'Редактировать'],
    'הוספת מילים ואקורדים': ['Add words and chords', 'Добавить слова и аккорды'],
    'הוספת מילים': ['Add lyrics', 'Добавить текст'],
    'תצוגה': ['View', 'Вид'],
    'עוד': ['More', 'Ещё'],
    'אורך השיר': ['Song length', 'Длительность'],
    'הגלילה מותאמת לאורך השיר ומסתיימת איתו.': ['Scrolling follows the song\'s length and ends with it.', 'Прокрутка подстроена под длину песни и заканчивается вместе с ней.'],
    'עם אורך השיר הגלילה מסתיימת יחד איתו. בלי אורך, המהירות נקבעת בכפתורי + ו־− (גם במקלדת) ונשמרת לשיר הזה.': ['With a song length, scrolling ends with the song. Without one, set the speed with + and − (also on the keyboard); it is saved for this song.', 'Если указать длину, прокрутка закончится вместе с песней. Без длины скорость задаётся кнопками + и − (и с клавиатуры) и сохраняется для этой песни.'],
    'דוושה / מקש עמוד': ['Pedal / page key', 'Педаль / клавиша страницы'],
    'גלילת מסך': ['Scroll a screen', 'Прокрутить экран'],
    'שיר הבא': ['Next song', 'Следующая песня'],
    'התחלה ועצירה': ['Start / stop', 'Старт / стоп'],
    'תרשימי אקורדים': ['Chord diagrams', 'Схемы аккордов'],
    'שני טורים': ['Two columns', 'Две колонки'],
    'מעבר אוטומטי לשיר הבא': ['Auto-advance to next song', 'Автопереход к следующей'],
    'תצוגה כהה': ['Dark view', 'Тёмная тема'],
    'מה להציג': ['What to show', 'Что показывать'],
    'דף אקורדים': ['Chart', 'Аккорды'],
    'דף מקור': ['Source page', 'Страница-источник'],
    'זה לצד זה': ['Side by side', 'Рядом'],
    'אקורדים לשיר': ['Chords in this song', 'Аккорды песни'],
    'לחצו על אקורד להאזנה': ['Tap a chord to hear it', 'Нажмите на аккорд, чтобы послушать'],
    'אפשר להוסיף לשיר מילים ואקורדים משלכם בעריכה, או לייבא דף נגינה שיש לכם רשות להשתמש בו.': ['You can add your own words and chords with Edit, or import a chart you have permission to use.', 'Можно добавить свои слова и аккорды через «Редактировать» или импортировать аккорды, которыми вы вправе пользоваться.'],
    'הקודם': ['Previous', 'Предыдущая'],
    'סוף הג׳אם': ['End of the jam', 'Конец джема'],
    'עמוד קודם': ['Previous page', 'Предыдущая страница'],
    'עמוד הבא': ['Next page', 'Следующая страница'],
    'הקטנת הדף': ['Zoom out', 'Уменьшить'],
    'הגדלת הדף': ['Zoom in', 'Увеличить'],
    'דף המקור מוצג כמו שהוא, עם האקורדים במקומם מעל המילים. שינוי סולם ותרשימי אקורדים חלים רק על דף האקורדים.': ['The source page is shown as is, with chords in place above the words. Transposing and chord diagrams apply to the chart only.', 'Страница-источник показана как есть, с аккордами над словами. Транспонирование и схемы аккордов относятся только к аккордам.'],
    'טוען את דף המקור…': ['Loading the source page…', 'Загрузка страницы-источника…'],
    /* chord fixing */
    'הזזה ימינה': ['Move right', 'Сдвинуть вправо'],
    'הזזה שמאלה': ['Move left', 'Сдвинуть влево'],
    'שינוי אקורד': ['Change chord', 'Изменить аккорд'],
    'מחיקה': ['Delete', 'Удалить'],
    'היפוך השורה': ['Mirror line', 'Отразить строку'],
    'ביטול פעולה': ['Undo', 'Отменить'],
    'ייצוא תיקונים': ['Export fixes', 'Экспорт правок'],
    'סיום': ['Done', 'Готово'],
    '+ קטע אינסטרומנטלי': ['+ Instrumental part', '+ Инструментальная часть'],
    'עריכת הקטע': ['Edit part', 'Редактировать часть'],
    'לחצו על אקורד כדי לבחור אותו, או על מקום במילים כדי להוסיף אקורד. לחיצה על שורת תיבות עורכת אותה. האקורדים מוצגים בסולם המקורי.': ['Tap a chord to select it, or a spot in the words to add one. Tap a row of bars to edit it. Chords show in the original key.', 'Нажмите на аккорд, чтобы выбрать его, или на место в тексте, чтобы добавить аккорд. Нажатие на строку тактов открывает её. Аккорды показаны в исходной тональности.'],
    'גררו את האקורד, הזיזו בחצים, או לחצו על מקום בשורה כדי להעביר אותו לשם.': ['Drag the chord, move it with the arrows, or tap a spot in the line to move it there.', 'Перетащите аккорд, двигайте стрелками или нажмите на место в строке, чтобы перенести его туда.'],
    /* dialogs */
    'עריכת אקורדים': ['Edit chords', 'Редактирование аккордов'],
    'קאפו': ['Capo', 'Каподастр'],
    'למשל Am': ['e.g. Am', 'например Am'],
    'הערה לשיר': ['Song note', 'Заметка к песне'],
    'למשל: פתיחה בגיטרה לבד, פזמון אחרון פעמיים': ['e.g. guitar alone at the start, last chorus twice', 'например: вступление одна гитара, последний припев дважды'],
    'אקורדים ומילים': ['Chords and words', 'Аккорды и слова'],
    'אפשר להדביק דף שיר שיש לכם רשות להשתמש בו (שורת אקורדים מעל שורת מילים), או לכתוב בפורמט ChordPro:': ['Paste a song sheet you have permission to use (a chord line above a word line), or write ChordPro:', 'Вставьте лист песни, которым вы вправе пользоваться (строка аккордов над строкой слов), или пишите в формате ChordPro:'],
    '. שורה שמתחילה ב-': ['. A line starting with', '. Строка, начинающаяся с'],
    'היא כותרת קטע, למשל': ['is a part heading, for example', '— заголовок части, например'],
    '. תיבות:': ['. Bars:', '. Такты:'],
    'שחזור דף השיר ההתחלתי': ['Restore the original chart', 'Вернуть исходные аккорды'],
    'ביטול': ['Cancel', 'Отмена'],
    'שמירה': ['Save', 'Сохранить'],
    'קטע אינסטרומנטלי': ['Instrumental part', 'Инструментальная часть'],
    'קטע אינסטרומנטלי חדש': ['New instrumental part', 'Новая инструментальная часть'],
    'עריכת קטע אינסטרומנטלי': ['Edit instrumental part', 'Редактировать инструментальную часть'],
    'שם הקטע': ['Part name', 'Название части'],
    'פתיחה': ['Intro', 'Вступление'],
    'סולו': ['Solo', 'Соло'],
    'מעבר': ['Bridge', 'Переход'],
    'אקורדים בתיבות': ['Chords in bars', 'Аккорды по тактам'],
    'קו': ['A', 'Черта'],
    'מפריד בין תיבות, וכמה אקורדים בין שני קווים חולקים תיבה. בלי קווים, כל אקורד הוא תיבה.': ['bar line separates bars; chords between two lines share a bar. Without lines, each chord is a bar.', 'разделяет такты; аккорды между двумя чертами делят такт. Без черт каждый аккорд — такт.'],
    'בסוף שורה מסמן חזרה. כל שורה היא שורת תיבות.': ['at the end of a line repeats it. Each line is a row of bars.', 'в конце строки — повтор. Каждая строка — ряд тактов.'],
    'מחיקת הקטע': ['Delete part', 'Удалить часть'],
    'אקורד': ['Chord', 'Аккорд'],
    'שם האקורד': ['Chord name', 'Название аккорда'],
    'הוספת אקורד': ['Add chord', 'Добавить аккорд'],
    'אישור': ['OK', 'OK'],
    'שיר חדש לספרייה': ['New song for the library', 'Новая песня в библиотеку'],
    'שם השיר': ['Title', 'Название'],
    'אמן': ['Artist', 'Исполнитель'],
    'שפה': ['Language', 'Язык'],
    'הוספה': ['Add', 'Добавить'],
    'ייבוא דפי נגינה': ['Import charts', 'Импорт аккордов'],
    'בחרו קובצי ChordPro או טקסט שיש לכם רשות להשתמש בהם. הדפים נשמרים בדפדפן הזה ומותאמים לשירים בספרייה לפי שם השיר והאמן.': ['Choose ChordPro or text files you have permission to use. Charts are saved in this browser and matched to library songs by title and artist.', 'Выберите файлы ChordPro или текст, которыми вы вправе пользоваться. Они сохраняются в этом браузере и сопоставляются с песнями по названию и исполнителю.'],
    'בקובץ עם כמה שירים, התחילו כל שיר ב־': ['In a file with several songs, start each with', 'В файле с несколькими песнями начинайте каждую с'],
    '. לשירים עם שם זהה הוסיפו גם': ['. For songs with the same title, also add', '. Для песен с одинаковым названием добавьте'],
    '. הייבוא שומר על העריכות שכבר עשיתם.': ['. Importing keeps edits you have already made.', '. Импорт сохраняет уже сделанные правки.'],
    'להחליף עריכות שכבר יש בדפדפן (למשל כשטוענים קובץ תיקונים מעודכן)': ['Replace edits already in this browser (e.g. when loading an updated fixes file)', 'Заменить правки в этом браузере (например, при загрузке обновлённого файла правок)'],
    'בחירת קבצים': ['Choose files', 'Выбрать файлы'],
    'סגירה': ['Close', 'Закрыть'],
    'בחרו מהמחשב או מהטלפון את חבילת דפי המקור: קובץ העמודים (JSON) וקובץ השירים החדשים, ביחד. העמודים נשמרים רק בדפדפן הזה ומוצגים ליד דף האקורדים, כמו שהם, עם האקורדים במקומם מעל המילים.': ['Choose the source-page package from your computer or phone: the pages file (JSON) and the new-songs file, together. Pages are kept only in this browser and shown beside the chart, as they are.', 'Выберите пакет страниц-источников: файл страниц (JSON) и файл новых песен вместе. Страницы хранятся только в этом браузере и показываются рядом с аккордами как есть.'],
    'שום דבר לא נשלח לרשת. בחירה של חבילה חדשה מחליפה את דפי המקור הקודמים, ולא נוגעת בדפי האקורדים, בעריכות או בסטליסט.': ['Nothing is sent anywhere. A new package replaces the previous source pages and leaves charts, edits and the setlist alone.', 'Ничего не отправляется в сеть. Новый пакет заменяет прежние страницы и не трогает аккорды, правки и сет-лист.'],
    'מחיקת דפי המקור מהדפדפן': ['Delete source pages from this browser', 'Удалить страницы-источники из браузера'],
    'מילים': ['Lyrics', 'Текст'],
    'תצוגה מקדימה': ['Preview', 'Предпросмотр'],
    'הדביקו את מילות השיר (שיש לכם רשות להשתמש בהן). קטעים מופרדים בשורה ריקה, ואפשר לתת להם שם, למשל': ['Paste the song\'s lyrics (that you have permission to use). Separate parts with an empty line and name them if you like, for example', 'Вставьте текст песни (которым вы вправе пользоваться). Части разделяются пустой строкой, им можно дать название, например'],
    '. כל קטע מקבל את האקורדים של הקטע המתאים בדף, ואחר כך אפשר לכוונן ב״תיקון אקורדים״.': ['. Each part gets the chords of the matching part of the chart; fine-tune afterwards in "Fix chords".', '. Каждая часть получает аккорды соответствующей части; потом можно подправить в «Правке аккордов».'],
    'או': ['or', 'или'],
    'המילים יופיעו כאן עם האקורדים.': ['The words will appear here with the chords.', 'Здесь появится текст с аккордами.'],
    'האקורדים נלקחים מדף הנגינה של השיר.': ['Chords are taken from the song\'s chart.', 'Аккорды берутся из аккордов песни.'],
    'לשיר אין עדיין אקורדים: יישמרו המילים בלבד, ואת האקורדים מוסיפים ב״תיקון אקורדים״.': ['This song has no chords yet: only the words are saved; add chords in "Fix chords".', 'У песни пока нет аккордов: сохранится только текст, аккорды добавьте в «Правке аккордов».'],
    'שיתוף הסטליסט': ['Share the setlist', 'Поделиться сет-листом'],
    'מי שפותח את הקישור או סורק את הקוד מקבל את הסטליסט בסדר הזה, בלי הרשמה.': ['Whoever opens the link or scans the code gets the setlist in this order, no sign-up.', 'Открыв ссылку или отсканировав код, человек получит сет-лист в этом порядке, без регистрации.'],
    'קישור': ['Link', 'Ссылка'],
    'שיתוף…': ['Share…', 'Поделиться…'],
    'העתקת הקישור': ['Copy link', 'Копировать ссылку'],
    'קוד QR לקישור הסטליסט': ['QR code for the setlist link', 'QR-код ссылки на сет-лист'],
    'קיבלתם סטליסט': ['You received a setlist', 'Вам прислали сет-лист'],
    'לא עכשיו': ['Not now', 'Не сейчас'],
    'טעינת הסטליסט': ['Load the setlist', 'Загрузить сет-лист'],
    /* toasts */
    'נוסף לג׳אם של הערב': ['Added to tonight\'s jam', 'Добавлено в джем вечера'],
    'ירד מהג׳אם': ['Removed from the jam', 'Убрано из джема'],
    'הסטליסט נוקה': ['Setlist cleared', 'Сет-лист очищен'],
    'הסטליסט נטען': ['Setlist loaded', 'Сет-лист загружен'],
    'הקישור הועתק': ['Link copied', 'Ссылка скопирована'],
    'סמנו והעתיקו את הקישור': ['Select and copy the link', 'Выделите и скопируйте ссылку'],
    'דף הנגינה נשמר בדפדפן הזה': ['Chart saved in this browser', 'Аккорды сохранены в этом браузере'],
    'דף הנגינה חזר לגרסת הלהקה': ['Chart restored to the band\'s version', 'Аккорды возвращены к версии группы'],
    'המילים נשמרו עם האקורדים. אפשר לכוונן ב״תיקון אקורדים״.': ['Lyrics saved with the chords. Fine-tune in "Fix chords".', 'Текст сохранён с аккордами. Подправить можно в «Правке аккордов».'],
    'אין מה לבטל בשיר הזה': ['Nothing to undo in this song', 'В этой песне нечего отменять'],
    'אין עדיין תיקונים לייצא': ['No fixes to export yet', 'Пока нечего экспортировать'],
    'זה לא נראה כמו אקורד. למשל Am, G7 או F#m': ['That doesn\'t look like a chord. For example Am, G7 or F#m', 'Это не похоже на аккорд. Например Am, G7 или F#m'],
    'כתבו לפחות שורה אחת של אקורדים': ['Write at least one row of chords', 'Напишите хотя бы одну строку аккордов'],
    'אורך שיר בדקות ושניות, למשל 3:45': ['Song length in minutes and seconds, e.g. 3:45', 'Длительность в минутах и секундах, например 3:45'],
    'הגלילה חזרה למהירות הידנית': ['Scrolling is back to manual speed', 'Прокрутка снова с ручной скоростью'],
    'בסוף שיר בסטליסט עוברים לשיר הבא': ['At the end of a setlist song, the next one opens', 'В конце песни из сет-листа откроется следующая'],
    'מעבר אוטומטי כבוי': ['Auto-advance off', 'Автопереход выключен'],
    'הגלילה מתחילה בעוד 4 שניות': ['Scrolling starts in 4 seconds', 'Прокрутка начнётся через 4 секунды'],
    'הגלילה מותאמת לאורך השיר. מחקו את האורך ב"תצוגה" כדי לקבוע מהירות.': ['Scrolling follows the song length. Clear the length under "View" to set a speed.', 'Прокрутка подстроена под длину. Удалите длину во «Виде», чтобы задать скорость.'],
    'השמירה נכשלה. בדקו את שטח האחסון בדפדפן.': ['Saving failed. Check the browser\'s storage space.', 'Не удалось сохранить. Проверьте место в браузере.'],
    'הדפדפן לא הצליח להשמיע את האקורד': ['The browser could not play the chord', 'Браузер не смог проиграть аккорд'],
    'טעינת עמוד המקור נכשלה.': ['Loading the source page failed.', 'Не удалось загрузить страницу-источник.'],
    'מסך מלא לא זמין כאן': ['Full screen is not available here', 'Полный экран здесь недоступен'],
    'לסגור בלי לשמור את השינויים?': ['Close without saving the changes?', 'Закрыть без сохранения изменений?'],
    'קוד QR לכתובת theyaman.studio': ['QR code for theyaman.studio', 'QR-код для theyaman.studio'],
    'שפת הממשק': ['Interface language', 'Язык интерфейса'],
    'קלים': ['Easy', 'Простые'],
    'לפי סולם': ['By key', 'По тональности'],
    'לא נוגנו מזמן': ['Not played lately', 'Давно не играли'],
    'הדפסה': ['Print', 'Печать'],
    '＋ הפסקה': ['＋ Break', '＋ Перерыв'],
    'הסרת ההפסקה': ['Remove break', 'Убрать перерыв'],
    'הפסקה': ['Break', 'Перерыв'],
    'סוף סט': ['end of set', 'конец сета'],
    'בקשות': ['Requests', 'Заявки'],
    'אין בקשות. בדף של כל שיר יש כפתור "בקשה".': ['No requests. Every song page has a "Request" button.', 'Заявок нет. На странице каждой песни есть кнопка «Заявка».'],
    'יומן הג׳אמים': ['Jam log', 'Журнал джемов'],
    'הגרסה המשותפת של הלהקה': ["The band's shared version", 'Общая версия группы'],
    'ספירה': ['Count-in', 'Отсчёт'],
    'מטרונום': ['Metronome', 'Метроном'],
    'קובעים קצב (BPM) בתפריט': ['Set a tempo (BPM) in the menu', 'Задайте темп (BPM) в меню'],
    'מצב תרגול': ['Practice mode', 'Режим практики'],
    'מה מוצג': ['Show', 'Показывать'],
    'מילים ואקורדים': ['Words and chords', 'Слова и аккорды'],
    'רק אקורדים': ['Chords only', 'Только аккорды'],
    'רק מילים': ['Words only', 'Только слова'],
    'שמות האקורדים': ['Chord names', 'Названия аккордов'],
    'שמות (Am)': ['Names (Am)', 'Названия (Am)'],
    'מספרים (vi)': ['Numbers (vi)', 'Ступени (vi)'],
    'רק תו הבס': ['Bass note only', 'Только бас'],
    'כלי': ['Instrument', 'Инструмент'],
    'גיטרה': ['Guitar', 'Гитара'],
    'גיטרה לשמאליים': ['Left-handed guitar', 'Гитара для левши'],
    'יוקלילי': ['Ukulele', 'Укулеле'],
    'פסנתר': ['Piano', 'Фортепиано'],
    'ערכת צבעים': ['Colours', 'Цвета'],
    'רגילה': ['Normal', 'Обычные'],
    'כהה': ['Dark', 'Тёмные'],
    'ניגודיות גבוהה': ['High contrast', 'Высокий контраст'],
    'גופן קריא': ['Readable font', 'Удобный шрифт'],
    'קצב (BPM)': ['Tempo (BPM)', 'Темп (BPM)'],
    'הקשה': ['Tap', 'Тап'],
    'סולם לפי זמר': ['Key per singer', 'Тональность певца'],
    'אין עדיין': ['None yet', 'Пока нет'],
    'שם הזמר/ת': ["Singer's name", 'Имя певца'],
    'שמירת הסולם הנוכחי': ['Save current key', 'Сохранить тональность'],
    'בלי קאפו': ['No capo', 'Без каподастра'],
    'האקורדים כבר נוחים בלי קאפו.': ['The chords are already easy without a capo.', 'Аккорды и так удобны без каподастра.'],
    'בקשה: לנגן את השיר הזה': ['Request: play this song', 'Заявка: сыграть эту песню'],
    'הקלטות של השיר': ['Recordings of this song', 'Записи этой песни'],
    'הקלטה': ['Recording', 'Запись'],
    'מאיזו דקה': ['From which minute', 'С какой минуты'],
    'להקלטה': ['to the recording', 'к записи'],
    'קביעת הג׳אם הבא': ['Set the next jam', 'Назначить следующий джем'],
    'הג׳אם הבא': ['Next jam', 'Следующий джем'],
    'שינוי': ['Change', 'Изменить'],
    'מגיעים?': ['Coming?', 'Придёте?'],
    'מגיע/ה': ['Coming', 'Приду'],
    'אולי': ['Maybe', 'Может быть'],
    'לא הפעם': ['Not this time', 'В этот раз нет'],
    'ליומן': ['Add to calendar', 'В календарь'],
    'מתי': ['When', 'Когда'],
    'איפה': ['Where', 'Где'],
    'הערה': ['Note', 'Заметка'],
    'ביטול הג׳אם': ['Cancel the jam', 'Отменить джем'],
    'למשל: כפר רות, אצל מורן': ["e.g. Kfar Ruth, at Moran's", 'например: Кфар-Рут, у Моран'],
    'למשל: מביאים מגבר בס': ['e.g. bring a bass amp', 'например: принести басовый комбик'],
    'מי מנגן מה': ['Who plays what', 'Кто что играет'],
    'למשל: שירה מורן · סולו לירון': ['e.g. vocals Moran · solo Liron', 'например: вокал Моран · соло Лирон'],
    'דף הנגינה נשמר לכל הלהקה': ['Chart saved for the whole band', 'Аккорды сохранены для всей группы'],
    'הבקשה לא נשלחה. אין חיבור.': ['Request not sent. No connection.', 'Заявка не отправлена. Нет связи.'],
    'אין חיבור כרגע': ['No connection right now', 'Сейчас нет связи'],
    'בחרו תאריך ושעה': ['Choose a date and time', 'Выберите дату и время'],
    'המשיכו להקיש בקצב השיר': ['Keep tapping to the beat', 'Продолжайте стучать в такт'],
    'כתבו שם': ['Write a name', 'Напишите имя'],
    'ההקלטה קושרה לשיר': ['Recording linked to the song', 'Запись привязана к песне'],
    'מצב תרגול כבוי': ['Practice mode off', 'Режим практики выключен'],
    'מצב תרגול: לחיצה על שם קטע חוזרת עליו': ["Practice mode: tap a part's name to loop it", 'Режим практики: нажмите на название части, чтобы повторять её'],
    'בלי חזרה': ['No loop', 'Без повтора'],
    'כתבו את השם שלכם בחלון "שידור חי" ואז ענו': ['Write your name in the "Live" window, then answer', 'Укажите имя в окне «Эфир» и ответьте'],
    'שידור חי': ['Live', 'Эфир'],
    'מי שמוביל את הערב פותח שיר, והוא נפתח מיד אצל כל מי שעוקב, גם בטלוויזיה.': ['Whoever leads the evening opens a song, and it opens right away for everyone who follows, TV included.', 'Ведущий открывает песню, и она сразу открывается у всех, кто следит, и на телевизоре тоже.'],
    'מה אתם עושים הערב?': ['What are you doing tonight?', 'Что вы делаете сегодня?'],
    'לעקוב אחרי המוביל': ['Follow the leader', 'Следовать за ведущим'],
    'אני מוביל את הערב': ['I\'m leading tonight', 'Я веду вечер'],
    'כבוי': ['Off', 'Выкл.'],
    'השם שלך (העוקבים יראו אותו)': ['Your name (followers will see it)', 'Ваше имя (его увидят остальные)'],
    'למשל: מורן': ['e.g. Moran', 'например: Моран'],
    'אין מוביל כרגע': ['No one is leading right now', 'Сейчас никто не ведёт'],
    'ממתין למוביל': ['waiting for a leader', 'ждём ведущего'],
    'המוביל': ['the leader', 'ведущий'],
    'בלי שם': ['no name', 'без имени'],
    'לפתוח': ['Open', 'Открыть'],
    'תיקון לפי הקלטה': ['Fix from a recording', 'Исправить по записи'],
    'בודק את השרת…': ['Checking the server…', 'Проверяю сервер…'],
    'התיקון לפי הקלטה עוד לא מחובר. צריך להגדיר בשרת את MUSIC_AI_API_KEY (ההסבר ב-DEPLOY.md). עד אז אפשר להזיז אקורדים ביד: לחיצה ארוכה על אקורד.': ['Fixing from a recording isn\'t connected yet. Set MUSIC_AI_API_KEY on the server (see DEPLOY.md). Until then, move chords by hand: long-press a chord.', 'Исправление по записи ещё не подключено. Задайте на сервере MUSIC_AI_API_KEY (см. DEPLOY.md). А пока аккорды можно двигать вручную: долгое нажатие на аккорд.'],
    'בחירת קובץ שמע': ['Choose an audio file', 'Выбрать аудиофайл'],
    'כדאי להקליט את השיר מתחילתו, כשהשירה ברורה. הקלטה מהמיקסר עובדת הכי טוב.': ['Record the song from the start, with clear singing. A recording from the mixer works best.', 'Записывайте песню с начала, с чётким вокалом. Лучше всего — запись с микшера.'],
    'אין גישה למיקרופון. אפשר לאשר אותה בדפדפן, או לבחור קובץ.': ['No microphone access. Allow it in the browser, or choose a file.', 'Нет доступа к микрофону. Разрешите его в браузере или выберите файл.'],
    'עצירה ושליחה': ['Stop and send', 'Стоп и отправить'],
    'ההקלטה ארוכה מדי (עד 60MB).': ['The recording is too long (60 MB at most).', 'Запись слишком длинная (не больше 60 МБ).'],
    'מכין את ההקלטה…': ['Preparing the recording…', 'Готовлю запись…'],
    'שולח ל-Music AI…': ['Sending to Music AI…', 'Отправляю в Music AI…'],
    'Music AI מנתח את השיר. זה לוקח בערך דקה…': ['Music AI is analysing the song. This takes about a minute…', 'Music AI анализирует песню. Это занимает около минуты…'],
    'העיבוד לא הצליח.': ['The analysis failed.', 'Анализ не удался.'],
    'ההקלטה לא תאמה מספיק את המילים בדף': ['The recording didn\'t match the words on the sheet well enough', 'Запись недостаточно совпала со словами на листе'],
    'כל האקורדים כבר במקום. אין מה להזיז.': ['Every chord is already in place. Nothing to move.', 'Все аккорды уже на месте. Двигать нечего.'],
    'אקורדים יזוזו': ['chords will move', 'аккордов сдвинется'],
    'מילים שזוהו': ['words recognised', 'распознано слов'],
    'חלק מהמילים לא זוהו. כדאי לעבור על התוצאה לפני שמחילים.': ['Some words weren\'t recognised. Check the result before applying it.', 'Часть слов не распознана. Проверьте результат перед применением.'],
    'האקורדים הוזזו. אפשר לבטל ב״ביטול פעולה״.': ['Chords moved. Use Undo to take it back.', 'Аккорды сдвинуты. Отменить можно кнопкой «Отменить действие».'],
    'להחיל': ['Apply', 'Применить'],
    'סרט': ['Film', 'Фильм'],
    'הבא': ['Next', 'Далее'],
    'להתחלה': ['To the start', 'В начало'],
    'לאט יותר': ['Slower', 'Медленнее'],
    'מהר יותר': ['Faster', 'Быстрее'],
    'גע במקום הנכון, גם בשורה אחרת': ['Tap the right spot, on any line', 'Коснитесь нужного места, в любой строке'],
    'למחוק את כל דפי המקור מהדפדפן הזה? אי אפשר לבטל, אבל אפשר לייבא את החבילה שוב.': ['Delete all source pages from this browser? This can\'t be undone, but you can import the package again.', 'Удалить все страницы-источники из этого браузера? Отменить нельзя, но пакет можно импортировать снова.'],
  };
  /* Texts with names or numbers in them. $1, $2 keep the original parts. */
  const P = [
    [/^הוספה לסטליסט: (.+)$/, 'Add to setlist: $1', 'В сет-лист: $1'],
    [/^הפסקה · סוף סט (\d+)( · .+)?$/, 'Break · end of set $1$2', 'Перерыв · конец сета $1$2'],
    [/^(\d+) שירים בתור · (\d+:\d+)(.*)$/, '$1 songs in the queue · $2$3', 'Песен в очереди: $1 · $2$3'],
    [/^ \(\+(\d+) בלי אורך\)$/, ' (+$1 without length)', ' (+$1 без длины)'],
    [/^בקשות \((\d+)\)$/, 'Requests ($1)', 'Заявки ($1)'],
    [/^(.+) · (\d+) קולות$/, '$1 · $2 votes', '$1 · голосов: $2'],
    [/^(\d+) קולות$/, '$1 votes', 'голосов: $1'],
    [/^עוד קול: (.+)$/, 'One more vote: $1', 'Ещё голос: $1'],
    [/^לסטליסט: (.+)$/, 'To the setlist: $1', 'В сет-лист: $1'],
    [/^הסרת הבקשה: (.+)$/, 'Remove request: $1', 'Убрать заявку: $1'],
    [/^(.+) · (\d+) שירים$/, '$1 · $2 songs', '$1 · песен: $2'],
    [/^(\d+) מגיעים( · (\d+) אולי)?(: .+)?$/, '$1 coming$2$4', 'Придут: $1$2$4'],
    [/^ · (\d+) אולי$/, ' · $1 maybe', ' · может быть: $1'],
    [/^(\d+) BPM$/, '$1 BPM', '$1 BPM'],
    [/^עם קאפו (\d+): (\d+) מתוך (\d+) אקורדים בצורות פתוחות \((.+)\)\.$/, 'With capo $1: $2 of $3 chords in open shapes ($4).', 'С каподастром $1: $2 из $3 аккордов открытые ($4).'],
    [/^לנגן עם קאפו (\d+)$/, 'Play with capo $1', 'Играть с каподастром $1'],
    [/^מנגנים עם קאפו (\d+), והאקורדים מוצגים כצורות\.$/, 'Playing with capo $1; chords show as shapes.', 'Играем с каподастром $1, аккорды показаны аппликатурами.'],
    [/^נוגן ב־(.+?)( · )?$/, 'Played on $1$2', 'Играли $1$2'],
    [/^צורות עם קאפו (\d+)\. לחצו על אקורד להאזנה$/, 'Shapes with capo $1. Tap a chord to hear it', 'Аппликатуры с каподастром $1. Нажмите на аккорд, чтобы послушать'],
    [/^הבקשה נשלחה: (.+)$/, 'Request sent: $1', 'Заявка отправлена: $1'],
    [/^חוזרים על: (.+)$/, 'Looping: $1', 'Повтор: $1'],
    [/^(.+), השמעה$/, '$1, play', '$1, сыграть'],
    [/^מוביל · (\d+) מחוברים$/, 'Leading · $1 connected', 'Веду · подключено: $1'],
    [/^עוקב · (.+)$/, 'Following · $1', 'Слежу · $1'],
    [/^המוביל עבר ל: (.+)$/, 'The leader moved to: $1', 'Ведущий перешёл к: $1'],
    [/^מוביל עכשיו: (.+?) · (\d+) מחוברים(.*)$/, 'Leading now: $1 · $2 connected$3', 'Сейчас ведёт: $1 · подключено: $2$3'],
    [/^אין מוביל כרגע · (\d+) מחוברים(.*)$/, 'No one is leading right now · $1 connected$2', 'Сейчас никто не ведёт · подключено: $1$2'],
    [/^\. מישהו אחר מוביל עכשיו: אם תמשיכו, אתם תובילו\.$/, '. Someone else is leading: if you go on, you lead.', '. Сейчас ведёт другой: если продолжите, ведёте вы.'],
    [/^בסטליסט: (.+)$/, 'In setlist: $1', 'В сет-листе: $1'],
    [/^הסרה מהסטליסט: (.+)$/, 'Remove from setlist: $1', 'Убрать из сет-листа: $1'],
    [/^העברה למעלה: (.+)$/, 'Move up: $1', 'Выше: $1'],
    [/^העברה למטה: (.+)$/, 'Move down: $1', 'Ниже: $1'],
    [/^השמעת אקורד (.+)$/, 'Play chord $1', 'Сыграть аккорд $1'],
    [/^(.+), השמעה$/, '$1, play', '$1, сыграть'],
    [/^(.+) בס (.+), השמעה$/, '$1 bass $2, play', '$1, бас $2, сыграть'],
    [/^(\d+) שירים · (\d+) עם דף נגינה · (\d+) עם דף מקור$/, '$1 songs · $2 with charts · $3 with source pages', 'Песен: $1 · с аккордами: $2 · с источником: $3'],
    [/^(\d+) שירים · (\d+) עם דף נגינה$/, '$1 songs · $2 with charts', 'Песен: $1 · с аккордами: $2'],
    [/^(\d+) שירים בתור$/, '$1 songs in the queue', 'Песен в очереди: $1'],
    [/^(\d+) שירים בקישור\.(.*)$/, '$1 songs in the link.$2', 'Песен в ссылке: $1.$2'],
    [/^ (\d+) שירים שהוספתם רק בדפדפן הזה לא נכללים\.$/, ' $1 songs you added only in this browser are left out.', ' Песни, добавленные только в этом браузере ($1), не включены.'],
    [/^(\d+) ג׳אמים · (\d+) הקלטות$/, '$1 jams · $2 recordings', 'Джемов: $1 · записей: $2'],
    [/^ג׳אם אחד · הקלטה אחת$/, 'One jam · one recording', 'Один джем · одна запись'],
    [/^(\d+) קטעים$/, '$1 parts', 'Частей: $1'],
    [/^מהירות (\d+)$/, 'Speed $1', 'Скорость $1'],
    [/^סולם (.+)$/, 'Key $1', 'Тональность $1'],
    [/^קאפו (\d+)$/, 'Capo $1', 'Каподастр $1'],
    [/^צורות עם קאפו (\d+)\. לחצו על אקורד להאזנה$/, 'Shapes with capo $1. Tap a chord to hear it', 'Аппликатуры с каподастром $1. Нажмите на аккорд, чтобы послушать'],
    [/^בס (.+)$/, 'Bass $1', 'Бас $1'],
    [/^הבא בתור \((\d+)\/(\d+)\)$/, 'Next up ($1/$2)', 'Далее ($1/$2)'],
    [/^עמוד (\d+) מתוך (\d+)$/, 'Page $1 of $2', 'Страница $1 из $2'],
    [/^(\d+) שירים מהפלייליסט\. חיפוש מימין, או "שיר בהפתעה" למעלה\.$/, '$1 songs in the playlist. Search on the side, or "Surprise me" above.', 'Песен в плейлисте: $1. Поиск сбоку или «Случайная песня» вверху.'],
    [/^אקורדים: (.+)$/, 'Chords: $1', 'Аккорды: $1'],
    [/^הוספת מילים: (.+)$/, 'Add lyrics: $1', 'Добавить текст: $1'],
    [/^יאללה: (.+)$/, 'Let\'s go: $1', 'Поехали: $1'],
    [/^עוד 5 שניות: (.+)$/, 'In 5 seconds: $1', 'Через 5 секунд: $1'],
    [/^הגלילה תימשך (.+) דקות$/, 'Scrolling will last $1 minutes', 'Прокрутка продлится $1 мин'],
    [/^(\d+) קטעים · (\d+) קיבלו אקורדים(.*)\.$/, '$1 parts · $2 got chords$3.', 'Частей: $1 · с аккордами: $2$3.'],
    [/^ · (\d+) בלי אקורדים$/, ' · $1 without chords', ' · без аккордов: $1'],
    [/^ · לשיר כבר יש מילים, והשמירה תחליף אותן$/, ' · this song already has words; saving replaces them', ' · у песни уже есть текст, сохранение его заменит'],
    [/^יוצאו (\d+) דפים מתוקנים לקובץ chord-fixes\.cho$/, 'Exported $1 fixed charts to chord-fixes.cho', 'Экспортировано правок: $1 (chord-fixes.cho)'],
    [/^בדפדפן הזה שמורים דפי מקור ל־(\d+) שירים\.$/, 'This browser has source pages for $1 songs.', 'В этом браузере есть страницы-источники для $1 песен.'],
  ];
  /* Parts of the page that hold the band's own words, never translated. */
  const KEEP = '.txt, #film .ftrack, #film .ftitle, #film .fartist, #film .fpart, #film .fnext b, .alList, .ttl, .open bdi, .open > span, .recrow a, .trk, .srchead b, .srcpick select, .lyBox, .nav b, #setInfo, .diag svg, textarea, select#langSel, script, style, .songnote, .yr, .jnum, .chartkind ~ span b';

  const Store = { get() { try { return localStorage.getItem('jb-lang'); } catch { return null; } }, set(v) { try { localStorage.setItem('jb-lang', v); } catch { /* optional */ } } };
  let lang = Store.get();
  if (!LANGS[lang]) lang = 'he';

  function tr(text, l) {
    l = l || lang;
    if (l === 'he' || !text) return text;
    const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0], core = text.trim();
    if (!core) return text;
    const d = D[core];
    if (d) return lead + d[l === 'en' ? 0 : 1] + tail;
    for (const [re, en, ru] of P) if (re.test(core)) return lead + core.replace(re, l === 'en' ? en : ru) + tail;
    return text;
  }

  /* Each node remembers its Hebrew, so switching back and forth is exact. */
  const orig = new WeakMap();
  /* Is this the remembered Hebrew, or one of its translations? Otherwise the app drew new text. */
  const known = (cur, he) => cur === he || cur === tr(he, 'en') || cur === tr(he, 'ru');
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  let busy = false;
  function translateNode(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement; if (!p || p.closest(KEEP)) return;
      let he = orig.get(n);
      if (he == null || !known(n.nodeValue, he)) { he = n.nodeValue; orig.set(n, he); }
      const want = tr(he); if (n.nodeValue !== want) n.nodeValue = want;
      return;
    }
    if (n.nodeType !== 1 || n.closest(KEEP)) return;
    for (const a of ATTRS) {
      if (!n.hasAttribute(a)) continue;
      const key = 'data-he-' + a, cur = n.getAttribute(a);
      let he = n.getAttribute(key);
      if (he == null || !known(cur, he)) { he = cur; n.setAttribute(key, he); }
      const want = tr(he); if (cur !== want) n.setAttribute(a, want);
    }
    if (n.tagName === 'OPTION' && !n.closest(KEEP)) { const t = n.firstChild; if (t) translateNode(t); }
    for (const c of n.childNodes) translateNode(c);
  }
  function apply(rootNode) {
    if (busy) return; busy = true;
    try { translateNode(rootNode || document.body); } finally { busy = false; }
  }
  function setLang(next) {
    if (!LANGS[next]) return;
    lang = next; Store.set(next);
    if (typeof document === 'undefined') return;
    document.documentElement.lang = next;
    document.documentElement.dir = LANGS[next].dir;
    document.title = lang === 'he' ? 'חדר הג׳אם · דא יאמן וחסרי הרגש' : tr('חדר הג׳אם') + ' · ' + tr('דא יאמן וחסרי הרגש');
    apply(document.body);
    const sel = document.getElementById('langSel'); if (sel && sel.value !== next) sel.value = next;
  }
  function start() {
    const sel = document.getElementById('langSel');
    if (sel) {
      sel.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}" lang="${k}">${v.name}</option>`).join('');
      sel.value = lang;
      sel.addEventListener('change', () => setLang(sel.value));
    }
    new MutationObserver(list => {
      if (busy) return;
      for (const m of list) {
        if (m.type === 'characterData') translateNode(m.target);
        else if (m.type === 'attributes') translateNode(m.target);
        else m.addedNodes.forEach(n => apply(n));
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    setLang(lang);
  }
  root.I18N = { tr, setLang, get lang() { return lang; }, get dir() { return LANGS[lang].dir; }, LANGS, D, P };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = root.I18N;
})(typeof window !== 'undefined' ? window : globalThis);
