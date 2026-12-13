import type { ORBITAL_EN } from './orbital.en';

export const ORBITAL_FI = {
  'orbital.subtitle':
    'Lähetä satelliitti keltaisten renkaiden läpi numerojärjestyksessä vihreälle asemalle. Lähdön jälkeen painovoima määrää radan.',
  'orbital.mission': 'Tehtävä',
  'orbital.missions': 'Valitse tehtävä',
  'orbital.arc': 'Ensivalo',
  'orbital.dip': 'Alakautta',
  'orbital.twins': 'Kaksoset',
  'orbital.assist': 'Kuulinko',
  'orbital.orbit': 'Kotimatka',
  'orbital.relay': 'Suuri kierros',
  'orbital.arcTip':
    'Vedä sinistä kahvaa tai käytä liukusäätimiä. Tähtää planeetan yläpuolelle ja anna painovoiman kaartaa rataa alas.',
  'orbital.dipTip':
    'Valitse negatiivinen kulma. Ohita planeetta alapuolelta, niin rata kaartuu ylös kohti asemaa.',
  'orbital.twinsTip':
    'Lennä planeettojen välistä. Pienikin kulman muutos vaikuttaa siihen, missä toinen planeetta alkaa hallita rataa.',
  'orbital.assistTip':
    'Ohita liikkuva kuu takaa saadaksesi lisävauhtia. Kuu lähtee joka kerta samasta paikasta.',
  'orbital.orbitTip':
    'Lähde lähes suoraan ylöspäin. Liian kovalla vauhdilla karkaat avaruuteen, liian hitaalla putoat planeettaan.',
  'orbital.relayTip':
    'Ohita ensimmäinen planeetta alakautta ja nouse kuun ohi. Hitaampi lähtö antaa kuulle enemmän aikaa liikkua.',
  'orbital.gates': 'Renkaat',
  'orbital.time': 'Lentoaika',
  'orbital.velocity': 'Nopeus',
  'orbital.chart':
    '{name}. Satelliitti vasemmalla. Ennen vihreää asemaa läpäistäviä renkaita on {count}.',
  'orbital.forecast': 'Ennuste',
  'orbital.gate': 'Rengas',
  'orbital.station': 'Asema',
  'orbital.handle': 'Suunta',
  'orbital.last': 'Edellinen lento',
  'orbital.plan': 'Lentosuunnitelma',
  'orbital.angle': 'Kulma',
  'orbital.power': 'Lähtönopeus',
  'orbital.less': 'Pienennä arvoa {label}',
  'orbital.more': 'Suurenna arvoa {label}',
  'orbital.preview': 'Näytä koko rata',
  'orbital.par': 'Kolme tähteä, kun lähtönopeus on enintään {speed}.',
  'orbital.launch': 'Lähetä satelliitti',
  'orbital.show': 'Näytä toimiva ratkaisu',
  'orbital.hide': 'Piilota ratkaisu',
  'orbital.example': 'Kulma {angle}° · Nopeus {speed}',
  'orbital.impact': 'Törmäys',
  'orbital.escaped': 'Alueen ulkopuolella',
  'orbital.timeout': 'Aika loppui',
  'orbital.docked': 'Perillä asemalla!',
  'orbital.paused': 'Lento tauolla',
  'orbital.flying': 'Lennossa',
  'orbital.rating': '{count} tähteä kolmesta',
  'orbital.all': 'Kaikki kuusi tehtävää suoritettu!',
  'orbital.retryTip':
    'Edellinen lento näkyy kartalla violettina. Muuta kulmaa tai nopeutta ja vertaa ratoja.',
  'orbital.next': 'Seuraava tehtävä',
  'orbital.retry': 'Muuta lähtöä',
  'orbital.resume': 'Jatka',
  'orbital.pause': 'Tauko',
  'orbital.skip': 'Näytä tulos',
  'orbital.abort': 'Palaa suunnitteluun',
  'orbital.controls':
    'Pisteviiva näyttää kaksi ensimmäistä sekuntia. Vedä kauemmas satelliitista lisätäksesi vauhtia. Hienosäädä painikkeilla + ja − tai liukusäätimen nuolinäppäimillä.',
  'orbital.scoring':
    'Lentoaikaa on 14 sekuntia. Asemalle pääsy tuo yhden tähden. Saat kaksi tähteä, jos ylität tavoitenopeuden enintään 25 yksiköllä, ja kolme, jos et ylitä sitä. Parhaat tuloksesi säilyvät tässä selaimessa.',
} satisfies Record<keyof typeof ORBITAL_EN, string>;
