/* ===== Английский: статические данные ===== */

/* Неправильные глаголы: инфинитив | Past Simple | Past Participle | перевод.
   Варианты форм разделены « / ». */
const VERBS_RAW = `
arise|arose|arisen|возникать
awake|awoke|awoken|просыпаться, будить
be|was / were|been|быть
bear|bore|borne / born|нести, терпеть; рождать
beat|beat|beaten|бить, побеждать
become|became|become|становиться
begin|began|begun|начинать
bend|bent|bent|гнуть, сгибать
bet|bet|bet|держать пари
bind|bound|bound|связывать
bite|bit|bitten|кусать
bleed|bled|bled|кровоточить
blow|blew|blown|дуть
break|broke|broken|ломать
breed|bred|bred|разводить, воспитывать
bring|brought|brought|приносить
broadcast|broadcast|broadcast|транслировать
build|built|built|строить
burn|burnt / burned|burnt / burned|гореть, жечь
burst|burst|burst|взрываться, лопаться
buy|bought|bought|покупать
cast|cast|cast|бросать; отливать
catch|caught|caught|ловить
choose|chose|chosen|выбирать
cling|clung|clung|цепляться
come|came|come|приходить
cost|cost|cost|стоить
creep|crept|crept|ползти, красться
cut|cut|cut|резать
deal|dealt|dealt|иметь дело, раздавать
dig|dug|dug|копать
dive|dove / dived|dived|нырять
do|did|done|делать
draw|drew|drawn|рисовать, тянуть
dream|dreamt / dreamed|dreamt / dreamed|мечтать, видеть сны
drink|drank|drunk|пить
drive|drove|driven|водить машину
dwell|dwelt|dwelt|обитать
eat|ate|eaten|есть, кушать
fall|fell|fallen|падать
feed|fed|fed|кормить
feel|felt|felt|чувствовать
fight|fought|fought|сражаться, драться
find|found|found|находить
fit|fit / fitted|fit / fitted|подходить по размеру
flee|fled|fled|убегать, спасаться бегством
fling|flung|flung|швырять
fly|flew|flown|летать
forbid|forbade|forbidden|запрещать
forecast|forecast|forecast|прогнозировать
foresee|foresaw|foreseen|предвидеть
forget|forgot|forgotten|забывать
forgive|forgave|forgiven|прощать
freeze|froze|frozen|замерзать, замораживать
get|got|got / gotten|получать, становиться
give|gave|given|давать
go|went|gone|идти, ехать
grind|ground|ground|молоть
grow|grew|grown|расти, выращивать
hang|hung|hung|вешать, висеть
have|had|had|иметь
hear|heard|heard|слышать
hide|hid|hidden|прятать(ся)
hit|hit|hit|ударять, попадать
hold|held|held|держать, проводить
hurt|hurt|hurt|причинять боль, болеть
keep|kept|kept|хранить, держать
kneel|knelt|knelt|стоять на коленях
knit|knit|knit|вязать
know|knew|known|знать
lay|laid|laid|класть, накрывать
lead|led|led|вести, руководить
lean|leant / leaned|leant / leaned|опираться, наклоняться
leap|leapt / leaped|leapt / leaped|прыгать
learn|learnt / learned|learnt / learned|учить, узнавать
leave|left|left|покидать, оставлять
lend|lent|lent|одалживать (кому-то)
let|let|let|позволять
lie|lay|lain|лежать
light|lit|lit|зажигать, освещать
lose|lost|lost|терять, проигрывать
make|made|made|делать, создавать
mean|meant|meant|значить, иметь в виду
meet|met|met|встречать(ся)
mislead|misled|misled|вводить в заблуждение
mistake|mistook|mistaken|ошибаться
overcome|overcame|overcome|преодолевать
overtake|overtook|overtaken|обгонять
pay|paid|paid|платить
prove|proved|proven / proved|доказывать
put|put|put|класть, ставить
quit|quit|quit|бросать, увольняться
read|read|read|читать
rebuild|rebuilt|rebuilt|перестраивать
repay|repaid|repaid|возвращать (долг)
rid|rid|rid|избавлять
ride|rode|ridden|ехать верхом, кататься
ring|rang|rung|звонить
rise|rose|risen|подниматься
run|ran|run|бежать
saw|sawed|sawn / sawed|пилить
say|said|said|говорить, сказать
see|saw|seen|видеть
seek|sought|sought|искать
sell|sold|sold|продавать
send|sent|sent|отправлять
set|set|set|ставить, устанавливать
sew|sewed|sewn / sewed|шить
shake|shook|shaken|трясти
shear|sheared|shorn / sheared|стричь (овец)
shed|shed|shed|проливать, сбрасывать
shine|shone|shone|светить, сиять
shoot|shot|shot|стрелять
show|showed|shown|показывать
shrink|shrank|shrunk|сжиматься, садиться
shut|shut|shut|закрывать
sing|sang|sung|петь
sink|sank|sunk|тонуть
sit|sat|sat|сидеть
sleep|slept|slept|спать
slide|slid|slid|скользить
sling|slung|slung|швырять
slit|slit|slit|разрезать
smell|smelt / smelled|smelt / smelled|пахнуть, нюхать
sow|sowed|sown / sowed|сеять
speak|spoke|spoken|говорить
speed|sped|sped|мчаться
spell|spelt / spelled|spelt / spelled|писать по буквам
spend|spent|spent|тратить, проводить (время)
spill|spilt / spilled|spilt / spilled|проливать
spin|spun|spun|прясть, вращать
spit|spat|spat|плевать
split|split|split|раскалывать
spoil|spoilt / spoiled|spoilt / spoiled|портить
spread|spread|spread|распространять(ся)
spring|sprang|sprung|прыгать, возникать
stand|stood|stood|стоять
steal|stole|stolen|красть
stick|stuck|stuck|приклеивать, застревать
sting|stung|stung|жалить
stink|stank|stunk|вонять
stride|strode|stridden|шагать
strike|struck|struck|ударять, поражать
string|strung|strung|нанизывать
strive|strove|striven|стремиться
swear|swore|sworn|клясться, ругаться
sweep|swept|swept|подметать
swell|swelled|swollen|опухать
swim|swam|swum|плавать
swing|swung|swung|качаться
take|took|taken|брать
teach|taught|taught|учить, преподавать
tear|tore|torn|рвать
tell|told|told|рассказывать, сообщать
think|thought|thought|думать
throw|threw|thrown|бросать
thrust|thrust|thrust|толкать, вонзать
tread|trod|trodden|ступать
undergo|underwent|undergone|переносить, подвергаться
understand|understood|understood|понимать
undertake|undertook|undertaken|предпринимать
undo|undid|undone|расстёгивать, отменять
upset|upset|upset|расстраивать
wake|woke|woken|будить, просыпаться
wear|wore|worn|носить (одежду)
weave|wove|woven|ткать
weep|wept|wept|плакать
wet|wet|wet|мочить
win|won|won|выигрывать
wind|wound|wound|наматывать, заводить
withdraw|withdrew|withdrawn|снимать (деньги), отзывать
withstand|withstood|withstood|выдерживать
wring|wrung|wrung|выжимать
write|wrote|written|писать
`;

export const VERBS = VERBS_RAW.trim().split('\n').map(l => {
  const [v1, v2, v3, tr] = l.split('|').map(s => s.trim());

  return { v1, v2, v3, tr };
});

/* Стартовые темы грамматики. Текст поддерживает мини-разметку:
   # заголовок, - список, > пример, **жирный**, *курсив*, | таблица | */
export const GRAMMAR_SEED = [
  {
    key: 'be',
    title: 'Глагол to be',
    level: 'A1',
    text: `# Формы
| Лицо | Настоящее | Прошедшее |
| I | am | was |
| he / she / it | is | was |
| you / we / they | are | were |

# Использование
- Назвать себя, профессию, возраст, состояние: *I am a student.*
- Вопрос: поменять местами подлежащее и глагол. *Are you tired?*
- Отрицание: be + not. *She isn't at home.*

> I am happy. / He is 25. / We were late yesterday.`
  },
  {
    key: 'present-simple',
    title: 'Present Simple',
    level: 'A1',
    text: `# Когда использовать
- Привычки и регулярные действия: *I drink tea every morning.*
- Факты и расписания: *The shop opens at 9.*

# Как строится
- Утверждение: подлежащее + глагол (he/she/it + **-s**)
- Вопрос: **Do / Does** + подлежащее + глагол
- Отрицание: **don't / doesn't** + глагол

# Слова-маркеры
- always, usually, often, sometimes, never, every day

> She works in a café. / Do you like coffee? / He doesn't smoke.`
  },
  {
    key: 'present-continuous',
    title: 'Present Continuous',
    level: 'A1',
    text: `# Когда использовать
- Действие происходит прямо сейчас: *I am reading.*
- Временная ситуация: *She is staying with friends this week.*
- Договорённость на ближайшее будущее: *We are meeting at 6.*

# Как строится
- **am / is / are** + глагол с **-ing**

# Маркеры
- now, at the moment, today, this week

> They are watching a film. / Is he sleeping? / I'm not working today.`
  },
  {
    key: 'past-simple',
    title: 'Past Simple',
    level: 'A2',
    text: `# Когда использовать
- Законченное действие в прошлом: *I visited Rome last year.*

# Как строится
- Правильные глаголы: + **-ed** (work → worked)
- Неправильные глаголы: вторая форма (go → went) — смотри вкладку «Глаголы»
- Вопрос: **Did** + подлежащее + глагол
- Отрицание: **didn't** + глагол

# Маркеры
- yesterday, last week, in 2020, two days ago

> We watched a film yesterday. / Did you see her? / He didn't call me.`
  },
  {
    key: 'future',
    title: 'Будущее: will и going to',
    level: 'A2',
    text: `# will
- Спонтанное решение: *I'll help you.*
- Предсказание, обещание: *It will be fun.*

# be going to
- Заранее принятый план: *I'm going to learn Spanish.*
- Предсказание по признакам: *Look at the clouds! It's going to rain.*

> I think it will snow tomorrow. / We are going to move in May.`
  },
  {
    key: 'present-perfect',
    title: 'Present Perfect',
    level: 'B1',
    text: `# Когда использовать
- Опыт: *I have been to Japan.*
- Результат в настоящем: *I have lost my keys.* (их нет сейчас)
- Действие началось в прошлом и длится до сих пор: *I have lived here for 5 years.*

# Как строится
- **have / has** + третья форма глагола (V3)

# Маркеры
- already, yet, just, ever, never, for, since

> Have you ever tried sushi? / She has just left. / We haven't finished yet.`
  },
  {
    key: 'articles',
    title: 'Артикли a / an / the',
    level: 'A2',
    text: `# a / an
- Первое упоминание, «один из многих»
- **a** перед согласным звуком, **an** перед гласным: *a book, an apple*

# the
- Уже известный предмет: *I bought a car. The car is red.*
- Единственный в своём роде: *the sun, the moon*

# Нулевой артикль
- Множественное число в общем смысле: *Cats are cute.*
- Имена, города, языки: *I speak English.*

> She is a teacher. / Close the door, please. / I love music.`
  },
  {
    key: 'modals',
    title: 'Модальные глаголы',
    level: 'B1',
    text: `# Основные
| can | уметь, мочь |
| could | мог бы, вежливая просьба |
| must | должен (обязанность, вывод) |
| should | следует, лучше бы |
| may / might | возможно |
| have to | вынужден (внешняя необходимость) |

# Правила
- После модального глагола — инфинитив без **to**: *She can swim.*
- Нет окончания **-s** в 3-м лице.
- Вопрос и отрицание без do/does.

> You should rest. / Could you help me? / It might rain.`
  },
  {
    key: 'comparison',
    title: 'Степени сравнения',
    level: 'A2',
    text: `# Короткие прилагательные
- + **-er** / **-est**: *tall → taller → the tallest*

# Длинные прилагательные
- **more** / **the most**: *beautiful → more beautiful → the most beautiful*

# Исключения
| good | better | the best |
| bad | worse | the worst |
| far | farther / further | the farthest |

> This book is more interesting than that one. / She is the youngest in the team.`
  },
  {
    key: 'conditionals',
    title: 'Условные предложения',
    level: 'B1',
    text: `# Типы
- **Zero**: If + Present, Present — общие истины. *If you heat ice, it melts.*
- **First**: If + Present, will + V — реальная ситуация. *If it rains, I'll stay home.*
- **Second**: If + Past, would + V — маловероятное. *If I won, I would travel.*
- **Third**: If + Past Perfect, would have + V3 — нереальное прошлое. *If I had known, I would have come.*

> If I were you, I would call her.`
  },
  {
    key: 'passive',
    title: 'Пассивный залог',
    level: 'B1',
    text: `# Как строится
- **be** + V3

# Время определяется формой be
| Present Simple | is / are + V3 |
| Past Simple | was / were + V3 |
| Present Perfect | has / have been + V3 |
| Future Simple | will be + V3 |

# Когда использовать
- Важно действие или результат, а не кто сделал.
- Исполнитель неизвестен или не важен.

> The room is cleaned every day. / The letter was sent yesterday.`
  },
  {
    key: 'questions',
    title: 'Вопросы и порядок слов',
    level: 'A1',
    text: `# Порядок слов в утверждении
- Подлежащее + сказуемое + дополнение + обстоятельство

# Общий вопрос
- Вспомогательный глагол + подлежащее + глагол: *Do you like tea?*

# Специальный вопрос
- Вопросительное слово + вспомогательный + подлежащее + глагол: *Where do you live?*

# Вопросительные слова
- what, where, when, why, who, how, which, whose

> What are you doing? / How often does she travel?`
  }
];

/* Полезные ресурсы */
export const RESOURCES_SEED = [
  ['Словари', 'Cambridge Dictionary', 'https://dictionary.cambridge.org', 'Определения, примеры, произношение (UK/US)'],
  ['Словари', 'Oxford Learner’s Dictionaries', 'https://www.oxfordlearnersdictionaries.com', 'Словарь для изучающих с уровнями слов'],
  ['Словари', 'Longman Dictionary', 'https://www.ldoceonline.com', 'Простые определения и много примеров'],
  ['Словари', 'Reverso Context', 'https://context.reverso.net', 'Слова в живых примерах и переводах'],
  ['Произношение', 'YouGlish', 'https://youglish.com', 'Как слово звучит в реальных видео'],
  ['Произношение', 'Forvo', 'https://forvo.com', 'Произношение носителями разных языков'],
  ['Грамматика', 'British Council LearnEnglish', 'https://learnenglish.britishcouncil.org', 'Уроки, упражнения, тесты по уровням'],
  ['Грамматика', 'Perfect English Grammar', 'https://www.perfect-english-grammar.com', 'Понятные объяснения и упражнения'],
  ['Аудирование', 'BBC Learning English', 'https://www.bbc.co.uk/learningenglish', 'Подкасты, видео и уроки от BBC'],
  ['Аудирование', 'VOA Learning English', 'https://learningenglish.voanews.com', 'Новости в упрощённом английском с аудио'],
  ['Аудирование', 'ELLLO', 'https://www.elllo.org', 'Интервью с разными акцентами'],
  ['Аудирование', 'TED Talks', 'https://www.ted.com/talks', 'Выступления с субтитрами'],
  ['Видеоуроки', 'engVid', 'https://www.engvid.com', 'Бесплатные видеоуроки от преподавателей'],
  ['Чтение', 'Project Gutenberg', 'https://www.gutenberg.org', 'Бесплатные книги, можно вставить в «Чтение»'],
  ['Практика', 'Tatoeba', 'https://tatoeba.org', 'Миллионы предложений с переводами'],
  ['Практика', 'LingQ', 'https://www.lingq.com', 'Чтение и аудио с изучением слов'],
  ['Практика', 'Anki', 'https://ankiweb.net', 'Карточки с интервальным повторением']
];

/* Короткие тексты для чтения (авторские, для тренировки) */
export const TEXTS_SEED = [
  {
    key: 'cafe',
    title: 'A Morning at the Café',
    author: 'My Space · A1',
    body: `Anna wakes up early on Saturday. The sun is bright and the street is quiet. She puts on her blue coat and goes to her favourite café.

The café is small and warm. It smells of fresh bread and coffee. A friendly waiter says, "Good morning! What would you like?"

"A cup of tea and a croissant, please," says Anna.

She sits near the window and takes out a book. Outside, people walk to work and children run to school. Anna smiles. She likes quiet mornings like this one.

After an hour, she finishes her tea and pays the bill. "See you next week!" says the waiter. "Of course," says Anna. She walks home slowly, happy and calm.`
  },
  {
    key: 'umbrella',
    title: 'The Lost Umbrella',
    author: 'My Space · A2',
    body: `Last Tuesday, Tom left his office in a hurry. It was raining heavily, and he did not have an umbrella. He decided to wait under a small roof near the bus stop.

A young woman was standing next to him. She held a big yellow umbrella. "Are you going to the station?" she asked. "We can share it."

Tom was surprised, but he said yes. They walked together through the wet streets and talked about their jobs, their favourite films and the terrible weather.

At the station, the woman gave him the umbrella. "I have another one at home," she said with a smile. "Keep it. Maybe one day you will help someone, too."

Tom still has the yellow umbrella. Now, when it rains, he always looks around for someone who needs it.`
  },
  {
    key: 'letter',
    title: 'A Letter to My Future Self',
    author: 'My Space · B1',
    body: `Dear me,

By the time you read this letter, a whole year will have passed. I wonder how much has changed. Have you finally learned to cook something other than pasta? Did you manage to travel somewhere you had never been before?

Right now, I feel a little nervous about the future. There are so many things I want to do, and sometimes I worry that I will not have enough time. But I have also realised that big goals become easier when you divide them into small steps.

So here is my advice, in case you have forgotten it: be patient with yourself, keep learning every day, and do not be afraid of making mistakes. Mistakes are simply proof that you are trying.

Whatever happened this year, I hope you are proud of the person you have become.

With love,
Me`
  }
];

/* Языки, которые можно добавить: код, название, флаг, голос для озвучки */
export const LANG_PRESETS = [
  { id: 'en', name: 'Английский', flag: '🇬🇧', tts: 'en-GB' },
  { id: 'de', name: 'Немецкий', flag: '🇩🇪', tts: 'de-DE' },
  { id: 'fr', name: 'Французский', flag: '🇫🇷', tts: 'fr-FR' },
  { id: 'es', name: 'Испанский', flag: '🇪🇸', tts: 'es-ES' },
  { id: 'it', name: 'Итальянский', flag: '🇮🇹', tts: 'it-IT' },
  { id: 'pt', name: 'Португальский', flag: '🇵🇹', tts: 'pt-PT' },
  { id: 'ja', name: 'Японский', flag: '🇯🇵', tts: 'ja-JP' },
  { id: 'ko', name: 'Корейский', flag: '🇰🇷', tts: 'ko-KR' },
  { id: 'zh', name: 'Китайский', flag: '🇨🇳', tts: 'zh-CN' },
  { id: 'tr', name: 'Турецкий', flag: '🇹🇷', tts: 'tr-TR' },
  { id: 'pl', name: 'Польский', flag: '🇵🇱', tts: 'pl-PL' }
];
