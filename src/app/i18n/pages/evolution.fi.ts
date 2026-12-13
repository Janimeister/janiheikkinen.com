import type { EVOLUTION_EN } from './evolution.en';

export const EVOLUTION_FI = {
  'evolution.subtitle':
    'Auta kolmea sukua selviytymään kahdeksan sukupolven ajan. Tavoitteena on vähintään 20 jälkeläistä ainakin kahdesta suvusta.',
  'evolution.world': 'Maailma',
  'evolution.best': 'Ennätys',
  'evolution.generation': 'Sukupolvi',
  'evolution.alive': 'Elossa',
  'evolution.time': 'Aikaa',
  'evolution.field': 'Niityllä on {alive} elävää otusta ja {food} marjaa.',
  'evolution.meadow': 'Niitty · Runsaasti ruokaa',
  'evolution.mist': 'Sumu · Lyhyempi näköetäisyys',
  'evolution.frost': 'Halla · Energia kuluu nopeammin',
  'evolution.bloom': 'Kukinta · Runsas marjasato',
  'evolution.drought': 'Kuivuus · Vähemmän marjoja',
  'evolution.winter': 'Talvi · Kylmää ja niukasti ruokaa',
  'evolution.berries': 'Marjoja',
  'evolution.family': '1. Valitse suku',
  'evolution.trait': '2. Paranna ominaisuutta',
  'evolution.speed': 'Nopeus',
  'evolution.sight': 'Näkö',
  'evolution.stamina': 'Kestävyys',
  'evolution.fast': 'Nopeampi otus ehtii marjoille ensin, mutta kuluttaa enemmän energiaa.',
  'evolution.far': 'Tarkempi näkö auttaa löytämään marjoja kauempaa, mutta kuluttaa energiaa.',
  'evolution.slow': 'Otukset kuluttavat vähemmän energiaa. Erityisen hyödyllistä kylmässä.',
  'evolution.start': 'Aloita sukupolvi',
  'evolution.new': 'Uusi maailma',
  'evolution.pause': 'Tauko',
  'evolution.paused': 'Tauolla',
  'evolution.resume': 'Jatka',
  'evolution.rate': 'Vauhti',
  'evolution.skip': 'Simuloi loppuun',
  'evolution.forecast': 'Arvio jälkeläisistä',
  'evolution.estimate':
    'Eloonjäänyt otus saa kaksi marjaa kohti yhden jälkeläisen, enintään kaksi.',
  'evolution.harvest': 'Uusia marjoja {seconds} s kuluttua',
  'evolution.food': 'Lisämarjoja jäljellä · {n}',
  'evolution.help':
    'Aseta marja napauttamalla niittyä tai ruoki suvun heikointa jäsentä valitsemalla suku. Voit ruokkia myös tauolla.',
  'evolution.won': 'Yhdyskunta kukoistaa!',
  'evolution.lost': 'Talvi vaati veronsa',
  'evolution.extinct': 'Yhdyskunta kuoli sukupuuttoon',
  'evolution.report': 'Sukupolvi päättyi',
  'evolution.born':
    'Jälkeläisiä {count}, sukuja {families}. Riveillä näkyvät vanhemmat → jälkeläiset.',
  'evolution.retry': 'Yritä uudelleen',
  'evolution.next': 'Seuraava sukupolvi',
  'evolution.history': 'Sukujen koko',
  'evolution.guide': 'Näin selviydyt',
  'evolution.rules':
    'Otukset suuntaavat lähimmälle näkemälleen marjalle. Keltainen palkki näyttää energian. Eloonjäänyt otus saa kahdella marjalla yhden jälkeläisen ja neljällä kaksi.',
  'evolution.inherit':
    'Jälkeläiset perivät myös parannetut ominaisuudet. Jokaisella on 50 prosentin mahdollisuus pieneen satunnaiseen muutokseen. Palkit näyttävät suvun keskiarvot asteikolla 1–6.',
  'evolution.target':
    'Talven jälkeen tavoitteena on {goal} jälkeläistä vähintään kahdesta suvusta. Niitylle mahtuu 36 otusta.',
} satisfies Record<keyof typeof EVOLUTION_EN, string>;
