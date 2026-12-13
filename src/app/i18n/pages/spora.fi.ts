import type { SPORA_EN } from './spora.en';

export const SPORA_FI = {
  'spora.subtitle':
    'Vie kaikki kotiin öisessä Helsingissä. Saat 10 kierrosta, kukin 60 sekuntia. Aiemmat ratikat toistavat reittinsä.',
  'spora.hold': 'Käynnistä kello',
  'spora.connections': 'Aiemmat ratikat',
  'spora.moving': 'Matkalla',
  'spora.first':
    'Ensimmäinen reittisi näkyy tässä seuraavalla kierroksella. Suunnittele vaihto tai päästä toinen ratikka ensin.',
  'spora.noMore': 'Kaikki aiemmat vuorot ovat päättyneet.',
  'spora.daily': 'Päivän haaste',
  'spora.best': 'Ennätys',
  'spora.loop': 'Kierros',
  'spora.left': 'Aikaa',
  'spora.home': 'Kotona',
  'spora.seats': 'Kyydissä',
  'spora.start':
    'Aloita napauttamalla vihreää pysäkkiä tai painamalla nuolinäppäintä. Ajat keltaista ratikkaa.',
  'spora.queue': 'Valitse seuraava suunta ennen pysäkkiä.',
  'spora.dispatch': 'Valitse vihreä pysäkki. Kello käy!',
  'spora.board': '{count} kyytiin · {direct} kotiin',
  'spora.wait': 'Odota {seconds} s',
  'spora.late': 'Liian myöhäistä',
  'spora.concert': 'Keikka päättyy Pasilassa. 24 uutta matkustajaa.',
  'spora.hockey': 'Peli päättyy Töölössä. 24 fania odottaa kyytiä.',
  'spora.snow':
    'Asemalla sataa lunta. 24 uutta matkustajaa ja matka-aika pitenee neljästä viiteen sekuntiin.',
  'spora.pause': 'Tauko',
  'spora.resume': 'Jatka',
  'spora.paused': 'Tauolla',
  'spora.retry': 'Yritä uudelleen',
  'spora.cancel': 'Peru valinta',
  'spora.finish': 'Siirry loppuun',
  'spora.replay': 'Uusinta',
  'spora.watch': 'Katso uusinta',
  'spora.recorded': 'Tallennettuja reittejä on {count}. Uusinnan katselu ei vaikuta omaan peliisi.',
  'spora.soundOn': 'Kello päällä',
  'spora.soundOff': 'Kello pois',
  'spora.complete': 'Kierros ohi',
  'spora.dawn': 'Helsinki herää',
  'spora.result':
    '{loops} ratikan verkosto vei kotiin {count} matkustajaa. Matkustajia oli yhteensä {total}.',
  'spora.next': 'Seuraava kierros',
  'spora.share': 'Kopioi tulos ja uusinta',
  'spora.copied': 'Kopioitu!',
  'spora.today': 'Pelaa päivän haaste',
  'spora.rewind': 'Aja kierros uudelleen',
  'spora.warning': 'Kierros {loop} ja sitä seuraavat kierrokset poistetaan. Ennätyksesi säilyy.',
  'spora.confirm': 'Kelaa takaisin',
  'spora.tip1': '01 · Valitse reitti',
  'spora.how1':
    'Ympyrä kertoo odottajien määrän. Painike arvioi kyytiin nousevien ja seuraavalla pysäkillä kotiin pääsevien määrän. Kyytiin mahtuu kahdeksan.',
  'spora.tip2': '02 · Järjestä vaihdot',
  'spora.how2':
    'Matkustajat nousevat kyytiin, kun suunta vie lähemmäs kotia. He vaihtavat joka pysäkillä. Aiemmilla ratikoilla on etuajo-oikeus.',
  'spora.tip3': '03 · Voita kello',
  'spora.how3':
    'P keskeyttää pelin. Siirry loppuun ajaa valitut reitit loppuun. Matkustajat ja pisteet palautuvat joka kierroksella alkuun. Valmiit reitit säilyvät selaimessa Helsingin vuorokauden vaihteeseen asti.',
} satisfies Record<keyof typeof SPORA_EN, string>;
