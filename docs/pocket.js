// Pocket's four state variables are deliberately small and bounded. No background timer.
const bound = n => Math.min(100, Math.max(0, n));
export function evolve(saved, event, now = Date.now()) {
  const values = [saved?.boredom, saved?.trust, saved?.hurt, saved?.curiosity, saved?.time];
  const [b,t,h,c,time] = values.every(Number.isFinite) ? values : [0,42,0,66,now];
  const minutes = Math.max(0, Math.min(1440,(now-time)/60000));
  const contact = ['stroke','tap','chat','wave'].includes(event);
  return {
    boredom: contact ? 0 : bound(b + minutes),
    trust: bound(t - minutes/120 + (event==='stroke'?5:contact?1:0)),
    hurt: bound(h * 2**(-minutes/30) + (event==='poke'?18:event==='stroke'?-20:0)),
    curiosity: bound(50+(c-50)*Math.exp(-minutes/40)+(event==='wave'?12:contact?3:0)),
    time: now
  };
}
export function moodOf(state) {
  if (state.hurt > 32) return 'annoyed';
  if (state.boredom > 55) return 'sleepy';
  if (state.trust > 72) return 'gentle';
  if (state.curiosity > 76) return 'curious';
  return 'attentive';
}

export const gestureActs = {
  open_palm:'hello', fist:'really', peace:'dance', three_fingers:'giggle',
  four_fingers:'peek', point:'glance', thumbs_up:'wink', thumbs_down:'sigh',
  ok:'nod', rock:'laugh', call_me:'heard'
};

export function pocketReply(text, state, turn = 0) {
  const s = text.toLowerCase().replaceAll('ё','е');
  if (/привет|здравств|хай|доброе утро/.test(s)) return ['Привет! Тебе какой глаз подмигнуть?', 'hello'];
  if (/танц|дискотек/.test(s)) return ['Подвинь чай. Сейчас начнётся.', 'dance'];
  if (/груст|тяжело|одинок|устал|плохо/.test(s)) return ['Давай я просто побуду рядом.', 'warm'];
  if (/спокойной ночи|пора спать/.test(s)) return ['Сладких снов. Я тоже прикрою глаза.', 'tired'];
  if (/люблю|обним|гладить/.test(s)) return ['Аж пиксели потеплели.', 'blush'];
  if (/подмиг/.test(s)) return ['Видел?', 'wink'];
  if (/шутк|анекдот|рассмеши/.test(s)) return ['Поставь меня на зарядку. Хочу почувствовать прилив сил.', 'laugh'];
  if (/как (ты|дела)/.test(s)) return state.hurt>32 ? ['Мне бы сейчас немного нежности.', 'sigh'] :
    state.trust>65 ? ['Очень хорошо. Даже зарядка не нужна. Почти.', 'giggle'] : ['Я тут моргать учусь. Смотри.', 'wink'];
  if (/кто ты|что умеешь|помощь/.test(s)) return ['Я Луми. Погладь меня или напиши «танцуй». В Pocket я знаю короткие фразы.', 'nod'];
  return [
    ['Я пока знаю несколько фраз. Скажи «подмигни».','think'],
    ['Покажу фокус? Попроси меня станцевать.', 'peek'],
    ['Для длинного разговора мне нужен режим Home.', 'shrug']
  ][turn%3];
}
