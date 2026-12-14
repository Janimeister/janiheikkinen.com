import type { CoreTranslationKey } from './translations';

// Loaded on demand by LanguageService, so English-only visits never download it.
export const FI_TRANSLATIONS = {
  'explore.navigation': 'Päänavigaatio',
  'explore.open': 'Tutustu',
  'explore.title': 'Mitä haluat tutkia?',
  'explore.close': 'Sulje',
  'explore.search': 'Etsi sivu',
  'explore.placeholder': 'Kokeile lajittelua, säätä tai pelejä…',
  'explore.surprise': 'Yllätä minut',
  'explore.suggestions': 'Ehdotetut sivut',
  'explore.results': '{count} hakua vastaavaa sivua',
  'explore.noResults': 'Sivuja ei löytynyt. Kokeile toista hakua.',
  'explore.everyday': 'Arki',
  'explore.experiments': 'Kokeilut',
  'explore.play': 'Pelit',
  'explore.about': 'Tietoa',
  'explore.homeDescription': 'Tutustu Janiin',
  'explore.homeKeywords': 'profiili henkilö esittely',
  'explore.weatherDescription': 'Katso sääennuste',
  'explore.weatherKeywords': 'sää ennuste lämpötila sade',
  'explore.electricityDescription': 'Tutki sähkön hintoja',
  'explore.electricityKeywords': 'energia sähkö pörssisähkö hinta',
  'explore.githubDescription': 'Tutki koodausprojektejani',
  'explore.githubKeywords': 'koodi projektit repositoriot',
  'explore.asciiDescription': 'Luo taidetta merkeistä',
  'explore.chatDescription': 'Keskustele laitteellasi toimivan tekoälymallin kanssa',
  'explore.chatKeywords': 'tekoäly keskustelu chat kielimalli gemma paikallinen malli webgpu',
  'explore.asciiKeywords': 'generatiivinen taide fraktaalit grafiikka',
  'explore.snakeDescription': 'Klassinen matopeli',
  'explore.snakeKeywords': 'pelit arcade retro mato',
  'explore.sporaDescription': 'Aja yöraitiovaunua yhdessä aiempien vuorojesi kanssa',
  'explore.sporaKeywords': 'pelit strategia Helsinki aikasilmukka raitiovaunu ratikka',
  'explore.evolutionDescription': 'Auta kolmea otussukua selviämään kahdeksan sukupolven ajan',
  'explore.evolutionKeywords': 'pelit evoluutio selviytyminen pikselit luonnonvalinta simulaatio',
  'explore.orbitalDescription': 'Ohjaa satelliittia painovoiman avulla',
  'explore.orbitalKeywords': 'pelit avaruus fysiikka satelliitti planeetat painovoima kiertorata',
  'explore.packetDescription': 'Reititä paketit ruuhkien ja vikojen ohi',
  'explore.packetKeywords': 'pelit verkko reititys palvelin viive',
  'explore.abyssDescription': 'Tutki merkeistä rakentuvaa luolastoa',
  'explore.abyssKeywords': 'pelit luolasto seikkailu roguelike labyrintti',
  'explore.petDescription': 'Tapaa digitaalinen lemmikkisi',
  'explore.petKeywords': 'pelit eläin lemmikki',
  'explore.sortingDescription': 'Katso algoritmeja toiminnassa',
  'explore.sortingKeywords': 'algoritmit kupla lisäys lomitus pika lajittelu visualisointi',
  'explore.searchingDescription': 'Katso, miten hakualgoritmit löytävät arvon',
  'explore.searchingKeywords': 'algoritmit haku lineaarinen binääriarvo etsi',
  'explore.pathfindingDescription': 'Tutki reittejä painotetulla ruudukolla',
  'explore.pathfindingKeywords': 'algoritmit reitinhaku verkko leveys dijkstra a tähti reitti',
  'explore.tramsDescription': 'Helsingin ratikat reaaliajassa merkkikartalla',
  'explore.tramsKeywords': 'ratikka raitiovaunu hsl reaaliaikainen joukkoliikenne kartta helsinki',

  'language.label': 'Kieli',

  'algorithms.navigation': 'Algoritmien visualisoinnit',
  'algorithms.sorting': 'Lajittelu',
  'algorithms.searching': 'Haku',
  'algorithms.pathfinding': 'Reitinhaku',

  'nav.home': 'Etusivu',
  'nav.weather': 'Sää',

  'common.backToHome': 'Takaisin etusivulle',
  'common.now': 'Nyt',
  'common.today': 'Tänään',
  'common.unknown': 'Tuntematon',
  'common.updated': 'Päivitetty {time}',
  'common.refresh': 'Päivitä',
  'common.refreshFailed': 'Päivitys epäonnistui. Näytetään tiedot ajalta {time}.',
  'common.retry': 'Yritä uudelleen',

  'footer.thirdPartyNotices': 'Kolmansien osapuolten ilmoitukset',
  'footer.builtWith': 'Rakennettu <3 GitHub Copilotin ja Angularin avulla',

  'cookie.title': 'Tietosuoja',
  'cookie.summary':
    'Ei evästeitä eikä analytiikkaa. Asetuksesi pysyvät tässä selaimessa, ja ajantasaista tietoa näyttävät sivut hakevat sen suoraan lähteestä.',
  'cookie.details': 'Lisätietoja',
  'cookie.storage':
    'Sivusto ei käytä evästeitä eikä analytiikkaa. Selaimesi localStorage säilyttää vain asetuksesi: kielen, raitiovaunukartan näkymän, viimeksi katsotut pysäkit, laitteiden käyttöasetukset, virtuaalilemmikin, matopelin ennätyksen, SPORAn reitit ja päivän parhaan tuloksen, Evolution.exe-pelin ennätyksen, Orbital-pelin tähdet, Packet Panicin ennätykset sekä tiedon, että olet lukenut tämän ilmoituksen. Tekoälychatin malli, jos lataat sen, pysyy selaimesi välimuistissa, kunnes poistat sen chatin sivulla.',
  'cookie.services':
    'Sivut, joilla on ajantasaista tietoa, hakevat sen suoraan lähteestä, joka näkee IP-osoitteesi: Open-Meteo (sää ja sijaintihaku), Pörssisähkön edessä oleva Cloudflare Worker (sähkön hinnat), Digitransitin edessä oleva Cloudflare Worker (lähdöt), GitHub, catfact.ninja, HSL (raitiovaunut livenä) ja Hugging Face (tekoälychatin malli, vain kun lataat sen). Fontit tulevat tältä sivustolta.',
  'cookie.accept': 'Selvä',

  'hero.sticker': 'Moikka!',
  'hero.role1': 'Voi pojat',
  'hero.role2': 'Parasta ikinä',
  'hero.catFactFallback':
    'Kissat nukkuvat noin 13-16 tuntia päivässä. (Faktapalvelukin taitaa olla päiväunilla - yritä myöhemmin uudelleen!)',

  'thirdParty.title': 'Kolmansien osapuolten ilmoitukset',
  'thirdParty.loadError': 'Kolmansien osapuolten ilmoituksia ei voitu ladata.',

  'meta.home':
    'Jani Heikkisen kotisivu: ajantasainen sää, Suomen pörssisähkön hinnat, Helsingin raitiovaunut, HSL-lähdöt, GitHub-aktiivisuus, algoritmien visualisoinnit, ASCII-taidetta ja pieniä selainpelejä.',
  'meta.weather':
    'Mikä tahansa paikka: sää nyt, 24 tunnin ennuste ja tuleva viikko Open-Meteon tiedoilla.',
  'meta.electricity':
    'Suomen pörssisähkön hinnat tänään ja huomenna vartin välein, sis. ALV, sekä halvimmat ja kalleimmat ajat.',
  'meta.trams':
    'Helsingin raitiovaunuverkko ASCII-merkein, ja jokainen ratikka liikkuu livenä HSL:n reaaliaikaisen syötteen mukaan.',
  'meta.github': 'Jani Heikkisen GitHub-profiili: repositoriot, kielet ja viimeaikainen toiminta.',
  'meta.chat':
    'Keskustele Gemma 3 270M:n kanssa. Pieni tekoälymalli toimii kokonaan selaimessasi WebGPU:lla, eikä kirjoittamasi lähde laitteeltasi.',
  'meta.ascii':
    'Proseduraalista ASCII-taidetta: plasmaa, fraktaaleja, galakseja, maastoa ja muuta, joka kerta uutena.',
  'meta.snake':
    'Klassinen matopeli selaimessa näppäimistöllä, pyyhkäisyillä tai näytön painikkeilla.',
  'meta.spora':
    'Pelaa SPORAA ja vie matkustajat kotiin Helsingissä. Saat kymmenen minuutin mittaista kierrosta, joilla aiemmat vuorosi toistuvat.',
  'meta.evolution':
    'Pelaa Evolution.exe-peliä. Auta pieniä otuksia etsimään ruokaa ja selviytymään kahdeksan sukupolven ajan pikseliniityllä.',
  'meta.orbital':
    'Pelaa Orbital-avaruuspeliä. Lähetä satelliitti numeroitujen renkaiden läpi asemalle planeettojen ja kuiden painovoiman avulla kuudessa tehtävässä.',
  'meta.packet':
    'Pelaa Packet Panicia. Rakenna verkko ja ohjaa paketit palvelimelle ruuhkista ja reititinviasta huolimatta.',
  'meta.abyss':
    'Pelaa ASCII Abyssia. Tutki satunnaisesti luotua luolastoa, kerää avaimet ja pakene varjoja kolmessa kerroksessa.',
  'meta.pet': 'Kuoriuta virtuaalilemmikki ja pidä siitä huolta selaimessasi.',
  'meta.sorting':
    'Katso kupla-, lisäys-, lomitus- ja pikalajittelu vaihe vaiheelta vaativuustietojen kera.',
  'meta.searching':
    'Vertaa peräkkäishakua ja binäärihakua vaihe vaiheelta samoilla järjestetyillä arvoilla.',
  'meta.pathfinding':
    'Vertaa BFS-, Dijkstra- ja A*-algoritmeja ruudukossa, jossa on seiniä ja maastokustannuksia.',
  'meta.thirdParty':
    'Sivuston käyttämien avoimen lähdekoodin ohjelmistojen, aineistojen ja fonttien lisenssit ja lähdetiedot.',
  'notFound.title': 'Sivua ei löytynyt',
  'notFound.body':
    'Tästä osoitteesta ei löydy mitään. Sivu on ehkä siirtynyt, tai linkissä on kirjoitusvirhe.',
  'notFound.home': 'Siirry etusivulle',

  'explore.departuresDescription': 'Seuraavat lähdöt miltä tahansa HSL-pysäkiltä',
  'explore.departuresKeywords':
    'lähdöt aikataulu bussi ratikka raitiovaunu metro juna pysäkki hsl joukkoliikenne reaaliaikainen',
  'meta.departures':
    'Ajantasaiset lähdöt miltä tahansa HSL-alueen pysäkiltä tai asemalta: bussit, raitiovaunut, metro, junat ja lautat.',

  // Page headings, also used by the launcher and the browser tab; the rest of each page's copy
  // lives in ./pages.
  'weather.title': 'Sääolosuhteet',
  'electricity.title': 'Sähkön hinnat',
  'trams.title': 'Ratikkakartta',
  'departures.title': 'Lähdöt',
  'github.title': 'GitHub-profiili',
  'ascii.title': 'ASCII-taide',
  'chat.title': 'Paikallinen tekoälychat',
  'snake.title': 'Matopeli',
  'spora.title': 'SPORA',
  'evolution.title': 'Evolution.exe',
  'orbital.title': 'Orbital',
  'packet-panic.title': 'Packet Panic',
  'ascii-abyss.title': 'ASCII Abyss',
  'pet.title': 'Virtuaalilemmikki',
  'sorting.title': 'Lajittelualgoritmit',
  'searching.title': 'Hakualgoritmit',
  'pathfinding.title': 'Reitinhakualgoritmit',
} satisfies Record<CoreTranslationKey, string>;
