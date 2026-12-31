// Everything the loom can suggest. Plain data, no logic beyond unpacking.

const AREAS = [
  // id, label, dye, icon, one line
  ['move', 'Working out', '#d7342c', 'barbell', 'Strength, cardio, steps, stretching'],
  ['food', 'Food & water', '#f0901e', 'carrot', 'Meals, cooking, veg, hydration'],
  ['sleep', 'Sleep', '#3b45b5', 'moon-stars', 'Bedtime, waking, winding down'],
  ['mind', 'Mind', '#9a86e6', 'brain', 'Calm, journaling, therapy, breath'],
  ['faith', 'Faith', '#0f8f86', 'hands-praying', 'Prayer, scripture, reflection'],
  ['study', 'Studies', '#2f7be0', 'graduation-cap', 'Revision, homework, deep focus'],
  ['work', 'Work', '#7b4b36', 'briefcase', 'Career, projects, inbox'],
  ['money', 'Money', '#7c9a1c', 'piggy-bank', 'Saving, spending, budgeting'],
  ['home', 'Home', '#c98b5a', 'house-line', 'Tidying, laundry, resets'],
  ['people', 'People', '#ea4f86', 'users-three', 'Friends, partner, community'],
  ['family', 'Family & pets', '#f47f63', 'paw-print', 'Parents, kids, animals'],
  ['create', 'Making things', '#b32a83', 'palette', 'Art, music, writing, code'],
  ['learn', 'Reading & skills', '#1b5f8c', 'book-open', 'Books, languages, new skills'],
  ['screen', 'Screen time', '#5d6472', 'device-mobile-slash', 'Phone, feeds, games'],
  ['quit', 'Breaking free', '#16181f', 'link-break', 'Things you are done with'],
  ['care', 'Health & care', '#4fb5c9', 'heartbeat', 'Skin, teeth, meds, check-ups'],
  ['play', 'Play & outdoors', '#e8bd12', 'mountains', 'Fresh air, hobbies, adventure'],
  ['give', 'Giving & planet', '#3f7d3a', 'hand-heart', 'Volunteering, kindness, waste less'],
].map(([id, label, dye, icon, line]) => ({ id, label, dye, icon, line }));
const AREA = Object.fromEntries(AREAS.map(a => [a.id, a]));

// name | type | goal unit step | when | rhythm | keywords | tiny version
// type: c = tick, n = amount, p = parts (goal column holds the parts), a = stay clear of it
// rhythm: d = daily, w3 = 3 times a week, wd = weekdays, sun / sat / fri = that day
const LIB_SRC = {
  move: `
Move for 30 minutes|n|30 min 5|day|d|fit gym exercise weight active shape workout health|Put your shoes on and walk 5 minutes
Strength session|c||day|w3|fit gym muscle strong lift strength bulk tone|10 push-ups
Walk 8,000 steps|n|8000 steps 1000|any|d|fit walk steps active weight|One lap of the block
Go for a run|n|3 km 1|morning|w3|fit run marathon 5k cardio race|Jog to the corner and back
Stretch or mobility|n|10 min 5|evening|d|stretch flexible yoga back posture|One stretch, 30 seconds
Yoga or pilates|c||morning|w2|yoga pilates flexible calm|One sun salutation
Play a sport|c||day|w1|fit sport football basketball tennis swim team|Five minutes with a ball
Push-ups|n|30 reps 10|morning|d|fit pushups strength muscle|5 push-ups
Take the stairs|c||any|wd|active stairs|One flight`,
  food: `
Drink water|n|8 glasses 1|any|d|water hydrate drink skin health|One glass now
Eat my meals on time|p|Breakfast, Lunch, Dinner|any|d|eat meals food breakfast diet health|Eat one proper meal
Fruit and veg|n|5 portions 1|any|d|healthy diet vegetables fruit nutrition eat|One piece of fruit
Cook at home|c||evening|w4|cook save food healthy takeaway|Assemble something, no recipe
Pack lunch for tomorrow|c||evening|wd|lunch save school meal prep|Pack a snack
Protein with every meal|n|3 meals 1|any|d|protein muscle gym nutrition|Add it to one meal
Meal prep for the week|c||day|sun|prep plan cook week|Wash and chop one thing
Eat without a screen|c||any|d|mindful eat slow|First five bites`,
  sleep: `
In bed on time|c||evening|d|sleep bed early night rest tired|Lie down 10 minutes earlier
Up at the first alarm|c||morning|d|wake early morning snooze alarm|Sit up straight away
Sleep 8 hours|n|8 hours 0.5|morning|d|sleep rest tired energy|Seven will do
No caffeine after 2pm|a||day|d|coffee caffeine sleep energy|Half a cup
Wind down without a phone|n|30 min 10|evening|d|sleep phone night calm|Ten minutes
Make the bed|c||morning|d|bed tidy morning routine|Pull the cover up`,
  mind: `
Meditate|n|10 min 5|morning|d|meditate calm mindful stress anxiety peace|Three slow breaths
Write in my journal|c||evening|d|journal write diary reflect feelings|One sentence
Three good things|n|3 things 1|evening|d|gratitude grateful happy positive|One good thing
Breathing break|n|3 rounds 1|day|d|breathe stress calm anxiety|One long exhale
Therapy or counselling|c||day|w1|therapy mental health help talk|Write down one thing to bring
Say one kind thing to myself|c||morning|d|confidence self love esteem|Just think it
Time alone, on purpose|n|20 min 5|any|d|alone quiet peace recharge|Two minutes at a window`,
  faith: ``,
  study: `
Focused study|n|60 min 15|day|d|study exam grades school university ib revision marks a-level|One 10-minute block
Review today's notes|c||evening|wd|notes class school revise lecture|Read one page
Past paper or practice questions|c||day|w2|exam practice paper test grades|One question
Flashcards|n|20 cards 10|any|d|memory flashcards vocab exam|5 cards
Homework done before dinner|c||day|wd|homework school procrastinate assignments|Open it and do line one
Plan tomorrow's study|c||evening|sun-thu|plan organise procrastinate study|Pick the first task
Ask one question in class|c||day|wd|class confidence participate|Write the question down
Weekly review of every subject|c||day|sun|review subjects week|One subject`,
  work: `
Deep work block|n|90 min 30|morning|wd|focus productive work project career|One 15-minute block
Top three for the day|n|3 tasks 1|morning|wd|plan productive tasks organise priorities|Just the first one
Inbox to zero|c||day|wd|email inbox organise|Clear five
Work on my side project|n|30 min 15|evening|w3|business startup side project build|Open the file
Apply or reach out|n|1 message 1|day|wd|job career apply internship network promotion|Save one listing
Finish work on time|c||evening|wd|balance burnout boundaries|Close the laptop once
Weekly review|c||day|fri|review plan week|List three wins`,
  money: `
Log what I spent|c||evening|d|budget money spend track save|Log the biggest one
No-spend day|a||any|w3|spend save shopping debt|Wait 24 hours on one thing
Move money to savings|c||any|w1|save savings invest money fund|Move the smallest note
Weekly money check|c||day|sun|budget money finance debt|Look at the balance
Pay down debt|c||any|w1|debt loan credit pay|Pay a little extra
Learn about money|n|10 min 5|any|w2|invest finance learn|One article`,
  home: `
Ten-minute tidy|n|10 min 5|evening|d|tidy clean organise room mess|Clear one surface
Dishes done before bed|c||evening|d|dishes kitchen clean|Rinse and stack
Laundry, start to finish|c||day|w1|laundry clothes clean|Put a load in
Sunday reset|c||day|sun|clean reset week organise|One room
Let go of one thing|n|1 item 1|any|w3|declutter minimal organise|One old receipt
Water the plants|c||morning|w2|plants garden|The thirstiest one`,
  people: `
Message someone I miss|c||day|w3|friends connect social lonely relationship|Send a photo
See a friend in person|c||any|w1|friends social lonely connect|Suggest a date
Date night|c||evening|w1|partner relationship love marriage date|Twenty minutes, phones away
Really listen, once today|c||any|d|listen kind relationship partner|One question, no advice
Say thank you out loud|c||any|d|gratitude kind thanks|One person
Meet someone new|c||any|w1|social shy confidence friends dating|Say hello first`,
  family: `
Call home|c||evening|w2|family parents mum dad call grandparents|Send a voice note
Eat together|c||evening|w4|family dinner together|One meal
Play with the kids|n|20 min 10|evening|d|kids children parent dad mum|Five minutes on the floor
Walk the dog|n|2 walks 1|morning|d|dog pet walk|Round the block
Pet fed and brushed|c||morning|d|pet cat dog care|Fresh water
Help out without being asked|c||any|d|help family chores kind|One small job`,
  create: `
Make something|n|20 min 10|any|d|art creative draw paint craft|One bad sketch
Practise my instrument|n|20 min 10|evening|w5|music guitar piano instrument sing practise|One scale
Write|n|300 words 100|morning|w5|write book novel blog author|One sentence
Draw|c||any|d|draw art sketch|One line
Take one photo|c||any|d|photo photography memory|Whatever is nearest
Code something of my own|n|30 min 15|evening|w3|code program app build|Fix one line
Share my work|c||any|w1|post share youtube creator content|Show one person`,
  learn: `
Read|n|20 pages 5|evening|d|read book reading books|One page
Language practice|n|15 min 5|day|d|language spanish french arabic learn speak japanese|Five words
Learn one new thing|c||any|d|learn curious knowledge skill|One paragraph
Listen to a podcast or lecture|c||any|w3|podcast learn|Ten minutes
Practise a new skill|n|20 min 10|any|w4|skill learn practice|Two minutes
News from a real source|c||morning|d|news informed world|One headline, read fully`,
  screen: `
Under 2 hours of social media|a||any|d|phone social media scroll instagram tiktok screen addiction|Delete one app for today
No phone for the first 30 minutes|a||morning|d|phone morning scroll|Ten minutes
Phone out of the bedroom|a||evening|d|phone sleep night|Across the room
One hour fully offline|n|60 min 15|any|d|offline phone screen detox|15 minutes
Unfollow what drains me|c||any|w1|social media comparison|One account
Games only after the work is done|a||any|d|gaming games procrastinate|One task first`,
  quit: `
No smoking or vaping|a||any|d|smoke smoking vape vaping nicotine quit cigarettes|Delay the next one 10 minutes
No alcohol|a||any|d|alcohol drink sober drinking|Every other glass is water
No junk food|a||any|d|junk sugar snacks fast food diet|Swap one snack
No added sugar|a||any|d|sugar sweets skin health|Skip it in one drink
No nail biting|a||any|d|nails biting|Keep one hand safe
No gambling|a||any|d|gambling betting|Block one site
No complaining|a||any|d|complain negative positive|Catch it once
No adult content|a||any|d|porn addiction|Leave the room for five minutes
Something I'm quitting|a||any|d|quit stop addiction habit|Delay it 10 minutes`,
  care: `
Skincare|p|Morning, Night|any|d|skin skincare acne glow face|Just wash
Teeth|p|Morning, Night, Floss|any|d|teeth dentist floss|Morning and night
Take my medication or vitamins|c||morning|d|medicine vitamins medication supplements|Put them by the kettle
Sunscreen|c||morning|d|skin sun|Face only
Sit up straight|n|3 checks 1|day|d|posture back pain|Once, now
Shower and get properly dressed|c||morning|d|hygiene morning routine depression|Fresh shirt
Monthly check-in with my body|c||any|w1|health doctor checkup body|Notice one thing
Book the appointment I'm avoiding|c||day|w1|doctor dentist appointment health|Find the number`,
  play: `
Get outside|n|20 min 10|day|d|outside nature sun walk fresh air|Stand outside for two minutes
Do something just for fun|c||any|d|fun joy hobby play|One song, loud
Try something new|c||any|w1|new adventure bucket comfort zone|A new route home
See the sunrise or sunset|c||any|w1|nature sun morning|Look up once
Plan the next adventure|c||any|sun|travel trip adventure|Pick a place
Dance|c||any|w3|dance fun move|One chorus`,
  give: `
One kind act|c||any|d|kind kindness help better person|Hold a door
Volunteer|c||day|w1|volunteer charity community|Find one place
Give to someone in need|c||any|w1|charity give donate generous|Whatever is spare
Walk, cycle or bus instead of driving|c||any|wd|climate planet environment green|One trip
Meat-free day|a||any|w2|vegetarian vegan planet climate|One meal
Waste nothing today|a||any|w3|waste recycle planet|Finish the leftovers`,
};

const FAITHS = {
  islam: ['Islam', `
Five daily prayers|p|Fajr, Dhuhr, Asr, Maghrib, Isha|any|d|pray prayer salah namaz islam muslim god|The next prayer, on time
Read Qur'an|n|2 pages 1|morning|d|quran read islam scripture|One ayah
Morning and evening adhkar|p|Morning, Evening|any|d|dhikr adhkar remembrance|SubhanAllah, ten times
Sunnah fast|c||any|w2|fast fasting monday thursday|Make the intention
Give sadaqah|c||any|w1|charity sadaqah give|A smile counts
Jumu'ah|c||day|fri|friday mosque jumuah|Listen to a khutbah
Night prayer|c||evening|w2|tahajjud qiyam night|Two rak'ahs`],
  christian: ['Christianity', `
Pray|p|Morning, Night|any|d|pray prayer god jesus|One honest sentence
Read the Bible|n|1 chapter 1|morning|d|bible scripture read christian|One verse
Church or Mass|c||day|sun|church mass sunday worship|Watch the service
Prayer journal|c||evening|w3|journal prayer|One line
Pray for someone else|c||any|d|pray others|One name
Serve at church or nearby|c||any|w1|serve volunteer|Offer once
Rosary or devotional|c||evening|w3|rosary devotional catholic|One decade`],
  jewish: ['Judaism', `
Daily prayers|p|Shacharit, Mincha, Maariv|any|d|pray prayer davening jewish|Shema
Torah study|n|15 min 5|day|d|torah study parsha talmud|One verse
Keep Shabbat|c||evening|fri|shabbat sabbath|Light the candles
Tzedakah|c||any|w1|charity give|One coin
Modeh Ani on waking|c||morning|d|gratitude morning|Say it in bed
Brachot with food|c||any|d|blessing eat|Once today`],
  hindu: ['Hinduism', `
Daily puja|c||morning|d|puja pray prayer hindu|Light the lamp
Mantra or japa|n|1 mala 1|morning|d|mantra japa chant|Eleven repetitions
Read the Gita|n|1 page 1|evening|d|gita scripture read|One shloka
Temple visit|c||any|w1|temple mandir|Stand at your home shrine
Vrat|c||any|w1|fast vrat|One simple meal
Seva|c||any|w1|seva serve|One small service`],
  buddhist: ['Buddhism', `
Sitting practice|n|20 min 5|morning|d|meditate sit zen buddhist|Three breaths
Loving-kindness|c||evening|d|metta kindness|One person
Read the Dharma|n|10 min 5|evening|d|dharma read sutra|One line
Mindful walking|n|10 min 5|day|d|walk mindful|Ten steps
Sangha|c||any|w1|sangha community|Send a message
Keep the precepts today|a||any|d|precepts|One precept, closely`],
  sikh: ['Sikhism', `
Nitnem|p|Morning, Evening, Night|any|d|nitnem pray prayer sikh|Mool Mantar
Simran|n|15 min 5|morning|d|simran meditate waheguru|One minute
Gurdwara|c||day|sun|gurdwara|Listen to kirtan
Seva|c||any|w1|seva serve langar|One small service
Read Gurbani|n|10 min 5|evening|d|gurbani read|One shabad`],
  spiritual: ['My own way', `
Quiet time|n|10 min 5|morning|d|pray spiritual quiet reflect god|One minute
Pray or set an intention|c||morning|d|pray prayer intention spiritual|One sentence
Read something sacred or wise|n|10 min 5|evening|d|read wisdom scripture|One line
Gather with my community|c||any|w1|community worship|Message one person
Sabbath from work|c||any|sun|rest sabbath|One hour
Name what I'm grateful for|c||evening|d|gratitude|One thing`],
};

// Threads with their own dates. Moon-dated ones say so.
const SEASONS = [
  { name: 'Dry January', area: 'quit', type: 'a', from: '2027-01-01', to: '2027-01-31', note: '1 to 31 January' },
  { name: 'Fast for Ramadan', area: 'faith', type: 'c', from: '2027-02-08', to: '2027-03-09', note: 'About 8 Feb to 9 Mar. Set the dates to your moon sighting', faith: 'islam' },
  { name: 'My Lent promise', area: 'faith', type: 'a', from: '2027-02-10', to: '2027-03-27', note: '10 February to 27 March', faith: 'christian' },
  { name: 'Exam countdown revision', area: 'study', type: 'n', goal: 90, unit: 'min', step: 15, from: '2027-04-01', to: '2027-05-31', note: '1 April to 31 May. Change to your exam dates' },
  { name: 'Summer outside, every day', area: 'play', type: 'c', from: '2027-06-01', to: '2027-08-31', note: '1 June to 31 August' },
  { name: 'A drawing a day', area: 'create', type: 'c', from: '2027-10-01', to: '2027-10-31', note: 'All of October' },
  { name: 'Write a book in November', area: 'create', type: 'n', goal: 1667, unit: 'words', step: 250, from: '2027-11-01', to: '2027-11-30', note: '1,667 words a day makes 50,000' },
  { name: 'Advent reading', area: 'faith', type: 'c', from: '2027-11-28', to: '2027-12-24', note: '28 November to 24 December', faith: 'christian' },
];

function unpack(area, src) {
  return src.trim().split('\n').filter(Boolean).map(line => {
    const [name, t, goal, when, rhythm, words, tiny] = line.split('|');
    const h = { area, name, when, tiny, tags: words.split(' '), words: words + ' ' + name.toLowerCase() };
    if (t === 'n') { const [g, u, s] = goal.split(' '); Object.assign(h, { type: 'count', goal: +g, unit: u, step: +s }); }
    else if (t === 'p') Object.assign(h, { type: 'parts', parts: goal.split(',').map(s => s.trim()) });
    else h.type = t === 'a' ? 'avoid' : 'check';
    const D = { wd: [1, 2, 3, 4, 5], sun: [0], sat: [6], fri: [5], 'sun-thu': [0, 1, 2, 3, 4] };
    if (D[rhythm]) h.days = D[rhythm];
    else if (/^w\d/.test(rhythm)) h.per = +rhythm[1];
    return h;
  });
}
const LIB = {};
for (const a of AREAS) LIB[a.id] = unpack(a.id, LIB_SRC[a.id]);
const FAITH_LIB = {};
for (const k in FAITHS) FAITH_LIB[k] = unpack('faith', FAITHS[k][1]);
const libFor = (area, faith) => area === 'faith' ? FAITH_LIB[faith || 'spiritual'] : LIB[area];

// What gets in the way, and what the loom does about it.
const KNOTS = [
  ['forget', 'I forget', 'Every thread gets a cue, and today opens on what is due now.'],
  ['allornothing', 'One miss and I quit', 'You get 4 mends a month instead of 2, so one gap never ends a run.'],
  ['tired', "I'm too tired by evening", 'Threads that can happen any time move to your morning.'],
  ['bored', 'I get bored', 'A wild thread turns up daily: one odd little dare.'],
  ['toomuch', 'I take on too much', 'Today shows your top three first and folds the rest away.'],
  ['time', "There's no time", 'The two-minute version sits on every thread, one tap away.'],
];

const WILD = ['Brush your teeth with the other hand', 'Eat something green you did not plan to', 'Send a compliment to someone who will not expect it', 'Walk somewhere without headphones', 'Write down the best thing you heard today', 'Take the long way home', 'Learn to say hello in a language you do not speak', 'Do ten squats while something loads', 'Put your phone in another room for one meal', 'Draw the view from where you sit, in one minute', 'Ask an older person what they were like at your age', 'Listen to one song with your eyes shut', 'Throw away three things from one drawer', 'Drink a full glass of water before you read on', 'Write next month\'s you a one-line note', 'Stand on one leg while you brush your teeth', 'Look up at the sky for a full minute', 'Tell someone exactly why you like them', 'Eat the first bite of every meal slowly', 'Rename a boring task to something heroic, then do it', 'Read one page of a book you gave up on', 'Fix the smallest broken thing you own', 'Memorise a two-line poem', 'Go to bed ten minutes early, for no reason', 'Give someone your full attention for five minutes', 'Cook with a spice you never use', 'Delete ten photos you do not need', 'Find out what one word you use really means', 'Take a photo of something ugly and make it look good', 'Say no to one thing today', 'Say yes to one thing today', 'Sit somewhere you have never sat', 'Stretch like a cat, properly', 'Do one chore at double speed, with music', 'Write your name as beautifully as you can', 'Leave a place tidier than you found it', 'Ask a question you are embarrassed not to know', 'Do nothing for three minutes. Nothing at all'];

const MOODS = [['Heavy', '#4b4f8f'], ['Low', '#6d8fc9'], ['Even', '#c9b8a8'], ['Good', '#f2a63c'], ['Bright', '#ff5d73']];
