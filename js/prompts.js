// Prompt deck for Grab the Mic.
//
// Two prompt types:
//   'pass'      — the mic holder reads the prompt aloud and hands the mic to
//                 the player the group agrees on. That player scores.
//   'challenge' — the mic holder must perform. The group judges pass/fail.
//                 Some challenges are timed (seconds).
//
// Ids are stable so saved games survive deck edits.

export const CATEGORIES = [
  { id: 'mostLikely', name: 'Most Likely To', emoji: '👀', blurb: 'Hand the mic to whoever fits best.' },
  { id: 'sing', name: 'Sing It!', emoji: '🎶', blurb: 'Karaoke chaos for the mic holder.' },
  { id: 'act', name: 'Showtime', emoji: '🎭', blurb: 'Impressions, acting and improv bits.' },
  { id: 'speech', name: 'Hot Takes', emoji: '🔥', blurb: 'Timed speeches on ridiculous topics.' },
  { id: 'confess', name: 'Confessions', emoji: '🤫', blurb: 'The mic holder spills the tea.' },
  { id: 'wildcard', name: 'Wildcard', emoji: '🃏', blurb: 'Anything can happen.' },
];

const ml = (n, text) => ({ id: `ml-${n}`, category: 'mostLikely', type: 'pass', points: 1, text });
const ch = (id, category, text, opts = {}) => ({ id, category, type: 'challenge', points: opts.points ?? 2, seconds: opts.seconds ?? null, text });

export const PROMPTS = [
  // ── Most Likely To (pass) ────────────────────────────────────────────────
  ml('01', 'Give the mic to whoever is most likely to become famous.'),
  ml('02', 'Give the mic to whoever is most likely to survive a zombie apocalypse.'),
  ml('03', 'Give the mic to whoever is most likely to cry at a movie tonight.'),
  ml('04', 'Give the mic to whoever is most likely to text their ex this weekend.'),
  ml('05', 'Give the mic to whoever is most likely to become a millionaire.'),
  ml('06', 'Give the mic to whoever is most likely to get lost in their own neighborhood.'),
  ml('07', 'Give the mic to whoever is most likely to laugh at the worst possible moment.'),
  ml('08', 'Give the mic to whoever is most likely to sleep through ten alarms.'),
  ml('09', 'Give the mic to whoever is most likely to start a food fight.'),
  ml('10', 'Give the mic to whoever is most likely to adopt five dogs on impulse.'),
  ml('11', 'Give the mic to whoever is most likely to win a reality TV show.'),
  ml('12', 'Give the mic to whoever is most likely to forget their own birthday.'),
  ml('13', 'Give the mic to whoever is most likely to talk their way out of a speeding ticket.'),
  ml('14', 'Give the mic to whoever is most likely to eat dessert before dinner.'),
  ml('15', 'Give the mic to whoever is most likely to become the president.'),
  ml('16', 'Give the mic to whoever is most likely to trip on a flat surface.'),
  ml('17', 'Give the mic to whoever is most likely to spend a whole paycheck in one day.'),
  ml('18', 'Give the mic to whoever is most likely to accidentally like a photo from 2014 while stalking someone online.'),
  ml('19', 'Give the mic to whoever is most likely to move to another country on a whim.'),
  ml('20', 'Give the mic to whoever is most likely to become a supervillain.'),
  ml('21', 'Give the mic to whoever is most likely to show up an hour late to their own wedding.'),
  ml('22', 'Give the mic to whoever is most likely to befriend a total stranger on the bus.'),
  ml('23', 'Give the mic to whoever is most likely to go viral for something embarrassing.'),
  ml('24', 'Give the mic to whoever is most likely to still be partying at sunrise.'),

  // ── Sing It! (challenge) ─────────────────────────────────────────────────
  ch('si-01', 'sing', 'Sing the chorus of the last song you listened to.'),
  ch('si-02', 'sing', 'Make up a love song about the person on your left.', { seconds: 30 }),
  ch('si-03', 'sing', 'Sing "Happy Birthday" like an opera star.'),
  ch('si-04', 'sing', 'Sing everything you say until your next turn — starting with a sung apology.', { points: 3 }),
  ch('si-05', 'sing', 'Beatbox for 20 seconds. No excuses.', { seconds: 20 }),
  ch('si-06', 'sing', 'Sing a commercial jingle from memory. The group must recognize it.'),
  ch('si-07', 'sing', 'Pick a nursery rhyme and perform it like a heavy-metal singer.'),
  ch('si-08', 'sing', 'Sing about what you ate today, to the tune of any famous song.', { seconds: 30 }),
  ch('si-09', 'sing', 'Hum a song. If anyone guesses it within three tries, you both feel great — but only you score.'),
  ch('si-10', 'sing', 'Sing the alphabet backwards from Z. You may not stop to think.', { points: 3 }),
  ch('si-11', 'sing', 'Duet time: pick a partner and sing 20 seconds of any song together. Only you score.', { seconds: 20 }),
  ch('si-12', 'sing', 'Give your best whistle solo of a song everyone knows.'),
  ch('si-13', 'sing', 'Sing the most dramatic version of "Twinkle Twinkle Little Star" the world has ever heard.'),
  ch('si-14', 'sing', 'Improvise a rap about the room you are in right now.', { seconds: 30, points: 3 }),
  ch('si-15', 'sing', 'Sing your morning routine like it is a Broadway musical number.', { seconds: 30 }),
  ch('si-16', 'sing', 'Serenade an object in the room like it just broke your heart.'),
  ch('si-17', 'sing', 'Sing one verse of a song in a made-up language, with total confidence.'),
  ch('si-18', 'sing', 'Turn the last text message you sent into a power ballad.'),

  // ── Showtime (challenge) ─────────────────────────────────────────────────
  ch('ac-01', 'act', 'Do your best impression of another player until someone guesses who it is.'),
  ch('ac-02', 'act', 'Act out your typical Monday morning in complete silence.', { seconds: 30 }),
  ch('ac-03', 'act', 'Give an acceptance speech for an award you absolutely did not deserve.', { seconds: 30 }),
  ch('ac-04', 'act', 'Impersonate a celebrity until the group guesses who. Three guesses max.'),
  ch('ac-05', 'act', 'Act like a tour guide showing aliens around planet Earth.', { seconds: 30 }),
  ch('ac-06', 'act', 'Reenact the most dramatic moment of your week — as a soap opera scene.'),
  ch('ac-07', 'act', 'Pretend to be a news anchor reporting on what is happening in this room right now.', { seconds: 30 }),
  ch('ac-08', 'act', 'Do your best slow-motion action-movie fight scene against an invisible enemy.', { seconds: 20 }),
  ch('ac-09', 'act', 'Demonstrate how you dance when you are home alone.', { seconds: 20 }),
  ch('ac-10', 'act', 'Act like a robot slowly running out of battery.', { seconds: 20 }),
  ch('ac-11', 'act', 'Sell the group the nearest object to you like an infomercial host.', { seconds: 30, points: 3 }),
  ch('ac-12', 'act', 'Impersonate your favorite teacher — the group has to feel the vibe.'),
  ch('ac-13', 'act', 'Walk the "runway" across the room in three different fashion styles.'),
  ch('ac-14', 'act', 'Act out a movie title of the group’s choosing. No words allowed.'),
  ch('ac-15', 'act', 'Pretend you are stuck inside an invisible box and genuinely try to escape.', { seconds: 20 }),
  ch('ac-16', 'act', 'Give a dramatic reading of the most boring thing you can find on your phone.'),
  ch('ac-17', 'act', 'Become a wildlife documentary narrator describing another player in their natural habitat.', { seconds: 30 }),
  ch('ac-18', 'act', 'Show the group your best fake cry. Commit to it.'),

  // ── Hot Takes (challenge, timed speeches) ────────────────────────────────
  ch('sp-01', 'speech', 'Deliver a passionate 30-second speech about why pineapple belongs (or does not belong) on pizza.', { seconds: 30 }),
  ch('sp-02', 'speech', 'You are running for president of this friend group. Give your campaign speech.', { seconds: 30 }),
  ch('sp-03', 'speech', 'Convince the group that socks with sandals is the fashion of the future.', { seconds: 30 }),
  ch('sp-04', 'speech', 'Give a TED talk on the art of procrastination. You have clearly done the research.', { seconds: 30 }),
  ch('sp-05', 'speech', 'Argue that breakfast food should be legally required at every meal.', { seconds: 30 }),
  ch('sp-06', 'speech', 'Explain why your phone is your best friend. Make it emotional.', { seconds: 30 }),
  ch('sp-07', 'speech', 'Defend the opinion: cereal is a soup.', { seconds: 30 }),
  ch('sp-08', 'speech', 'Convince everyone that Mondays are actually the best day of the week.', { seconds: 30 }),
  ch('sp-09', 'speech', 'Give a eulogy for your phone battery, who gave its life for you today.', { seconds: 30 }),
  ch('sp-10', 'speech', 'Persuade the group to invest in your terrible startup idea: a restaurant that only serves ice cubes.', { seconds: 30, points: 3 }),
  ch('sp-11', 'speech', 'Rant about the most annoying tiny inconvenience in your life.', { seconds: 30 }),
  ch('sp-12', 'speech', 'Explain the plot of the last movie you watched — badly, but with total confidence.', { seconds: 30 }),
  ch('sp-13', 'speech', 'Convince the group that you would absolutely survive a horror movie.', { seconds: 30 }),
  ch('sp-14', 'speech', 'Pitch a reality show starring everyone in this room.', { seconds: 30, points: 3 }),
  ch('sp-15', 'speech', 'Argue that naps should count as a hobby on résumés.', { seconds: 30 }),
  ch('sp-16', 'speech', 'Give an inspirational locker-room speech to hype the group up for doing the dishes.', { seconds: 30 }),
  ch('sp-17', 'speech', 'Defend the position: a hot dog is a sandwich. Or destroy it. Pick a side.', { seconds: 30 }),
  ch('sp-18', 'speech', 'Deliver breaking news: gravity will be turned off for one hour tomorrow. Inform the public.', { seconds: 30 }),

  // ── Confessions (challenge, untimed) ─────────────────────────────────────
  ch('cf-01', 'confess', 'Confess the last thing you searched for on your phone. Word for word.'),
  ch('cf-02', 'confess', 'Reveal your most embarrassing childhood nickname and how you got it.'),
  ch('cf-03', 'confess', 'Confess a food combination you love that others find disgusting.'),
  ch('cf-04', 'confess', 'Tell the group about a time you laughed when you really should not have.'),
  ch('cf-05', 'confess', 'Reveal the most useless talent you have. Demonstrate if possible.'),
  ch('cf-06', 'confess', 'Confess the longest you have ever gone without showering. Honesty counts.'),
  ch('cf-07', 'confess', 'Share the worst excuse you have ever used to cancel plans.'),
  ch('cf-08', 'confess', 'Reveal a song you secretly love but would never admit to. Well… until now.'),
  ch('cf-09', 'confess', 'Confess the most embarrassing thing in your camera roll — describe it, or show it for a bonus round of applause.'),
  ch('cf-10', 'confess', 'Tell the group about your weirdest habit when nobody is watching.'),
  ch('cf-11', 'confess', 'Confess a time you pretended to know something you had no clue about.'),
  ch('cf-12', 'confess', 'Reveal the pettiest thing you have ever done. The group decides if it was justified.'),
  ch('cf-13', 'confess', 'Share your most irrational fear and the story behind it.'),
  ch('cf-14', 'confess', 'Confess the last white lie you told and who you told it to.'),
  ch('cf-15', 'confess', 'Reveal your guilty-pleasure TV show and defend one full season of it.'),
  ch('cf-16', 'confess', 'Tell the group the most embarrassing thing that happened to you at school or work.'),
  ch('cf-17', 'confess', 'Confess how many unread notifications are on your phone right now. Show the screen.'),
  ch('cf-18', 'confess', 'Reveal something you believed for way too long before learning the truth.'),

  // ── Wildcard (mixed) ─────────────────────────────────────────────────────
  { id: 'wc-01', category: 'wildcard', type: 'pass', points: 1, text: 'Give the mic to whoever has the best laugh. They must demonstrate it to accept the point.' },
  { id: 'wc-02', category: 'wildcard', type: 'pass', points: 1, text: 'Give the mic to whoever would win a staring contest against a cat.' },
  ch('wc-03', 'wildcard', 'Speak in an accent of your choice until your next turn. Breaking it means the group boos.', { points: 3 }),
  { id: 'wc-04', category: 'wildcard', type: 'pass', points: 2, text: 'DOUBLE POINTS: give the mic to tonight’s MVP so far. Choose wisely.' },
  ch('wc-05', 'wildcard', 'Compliment every player in the room, one by one, without repeating a single word of praise.'),
  ch('wc-06', 'wildcard', 'Let the player on your right post... just kidding. Let them pick any earlier challenge for you to do right now.', { points: 3 }),
  { id: 'wc-07', category: 'wildcard', type: 'pass', points: 1, text: 'Give the mic to whoever is dressed the best tonight. Runway walk optional but encouraged.' },
  ch('wc-08', 'wildcard', 'Say the alphabet while doing squats. One letter per squat, minimum ten letters.', { seconds: 30 }),
  ch('wc-09', 'wildcard', 'Tell a joke. If at least one person genuinely laughs, you score.'),
  { id: 'wc-10', category: 'wildcard', type: 'pass', points: 1, text: 'Give the mic to whoever sent the funniest thing to the group chat recently.' },
  ch('wc-11', 'wildcard', 'Make eye contact with each player for three full seconds without laughing.', { points: 3 }),
  ch('wc-12', 'wildcard', 'Describe your dream vacation using only sound effects and gestures.', { seconds: 30 }),
  { id: 'wc-13', category: 'wildcard', type: 'pass', points: 2, text: 'DOUBLE POINTS: give the mic to whoever committed hardest to a challenge so far.' },
  ch('wc-14', 'wildcard', 'Invent a secret handshake with the player across from you. Perform it twice, flawlessly.'),
  ch('wc-15', 'wildcard', 'Balance something on your head for the rest of your turn while giving a weather forecast.', { seconds: 20 }),
  { id: 'wc-16', category: 'wildcard', type: 'pass', points: 1, text: 'Give the mic to whoever you would call first if you won the lottery.' },
  ch('wc-17', 'wildcard', 'Name ten animals in ten seconds. Go!', { seconds: 10 }),
  ch('wc-18', 'wildcard', 'Swap seats with any player and imitate how they have been sitting all game.'),
];

export function promptsForCategories(categoryIds) {
  const wanted = new Set(categoryIds);
  return PROMPTS.filter((p) => wanted.has(p.category));
}

export function getPrompt(id) {
  return PROMPTS.find((p) => p.id === id) ?? null;
}
