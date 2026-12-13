import type { PACKET_PANIC_EN } from './packet-panic.en';
export const PACKET_PANIC_FI = {
  'packet-panic.subtitle':
    'Yhdistä jokainen lähde reitittimeen. Toimita 95 % paketeista palvelimelle ennen kuin ne vanhenevat.',
  'packet-panic.stage': 'Taso',
  'packet-panic.burst': 'Erä',
  'packet-panic.best': 'Ennätys',
  'packet-panic.delivered': 'Perillä',
  'packet-panic.lost': 'Hävikki',
  'packet-panic.points': 'Pisteet',
  'packet-panic.delay': 'Keskiviive',
  'packet-panic.route': 'Kytke verkko',
  'packet-panic.connect': 'Lähde {i} reitittimeen {r}',
  'packet-panic.router': 'Reititin',
  'packet-panic.forecast': 'Tästä erästä perille pääsee {ok} ja katoaa {lost}.',
  'packet-panic.goal': 'Toimita vähintään {n} pakettia.',
  'packet-panic.next': 'Seuraava erä',
  'packet-panic.down': 'Poissa',
  'packet-panic.load': 'Kuorma',
  'packet-panic.queue': 'Jono',
  'packet-panic.latency': 'Viive',
  'packet-panic.send': 'Lähetä erä',
  'packet-panic.auto': 'Automaattilähetys',
  'packet-panic.pause': 'Tauko',
  'packet-panic.win': 'Verkko toimii!',
  'packet-panic.fail': 'Liikaa hävikkiä',
  'packet-panic.summary': 'Perille saapui {n} pakettia {total} paketista.',
  'packet-panic.advance': 'Seuraava taso',
  'packet-panic.retry': 'Yritä uudelleen',
  'packet-panic.rules':
    'Valitse jokaiselle lähteelle A, B tai C. Kuormaan sisältyy jono. Oranssi kertoo ruuhkasta tai viasta. A ja B säilyttävät ylimääräiset paketit seuraavaan erään. C hukkaa ne heti. Viallinen reititin ei välitä paketteja.',
  'packet-panic.scoring':
    'Jonossa olevat paketit lähtevät ensin. Jonotus lisää viivettä kahdella. Paketti vanhenee, jos viive ylittää neljä. Viimeisen erän jälkeen kaikki reitittimet toimivat vielä kerran. Jokainen toimitus tuo 10 pistettä vähennettynä viiveellä. Parhaat voittotulokset tallentuvat selaimeen.',
} satisfies Record<keyof typeof PACKET_PANIC_EN, string>;
