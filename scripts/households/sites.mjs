// Link each scene to its own period. Arms can belong to a house or office
// even when we cannot place a particular person in the castle.
const royal = ['Heraldica · Royal arms, 1198–1340 and 1340–1603',
  'https://heraldica.org/topics/britain/royalarm.htm']
const gwynedd = ['Llandudno Museum · Gwynedd and Llywelyn’s four lions, p. 5',
  'https://llandudnomuseum.co.uk/wp-content/uploads/2022/09/Roawn-Hughes-Heraldry-Worksheet-2020.pdf#page=5']
const llywelyn = ['Dictionary of Welsh Biography · Llywelyn ap Gruffydd, the struggle for Gwynedd and the peace of 1267',
  'https://biography.wales/article/s-LLYW-APG-1200.html']

export default {
  abergavenny: {
    name: 'Joan Beauchamp', role: 'Lady of Abergavenny · c. 1420',
    arms: 'beauchamp', portrait: 'joan-beauchamp',
    story: 'Joan, daughter of the Earl of Arundel, held Abergavenny with her husband William Beauchamp. She kept the castle after he died in 1411, but seems to have spent little time here. Her main home was at Harvington in Worcestershire.',
    sources: [
      ['Oxford Dictionary of National Biography · Joan Beauchamp, estates and residences', 'https://academic.oup.com/oxford-dictionary-of-national-biography/reference/63486/reference-article-abstract/579338349'],
      ['Inquisitions after death · Abergavenny, records 19-854 and 24-509', 'https://ipm-os.kdl.kcl.ac.uk/view/place/1389491.html'],
      ['William de Beauchamp · Inquisition of 1411, joint tenure', 'https://inquisitionspostmortem.ac.uk/view/inquisition/19-844/'],
      ['Clemmensen · Beauchamp of Abergavenny, 1f1', 'https://armorial.dk/ordinary/families20.pdf#page=651'],
    ],
  },
  aberystwyth: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward I used castles to tighten his hold on Wales. His younger brother Edmund of Lancaster began this one in 1277. Welsh forces took it five years later, while the builders were still at work.',
    sources: [
      ['Cadw · Aberystwyth, listing 10313, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=10313'],
      ['Cadw · Aberystwyth, CD008, capture in 1282', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=764&lang=en'],
      ['Westminster Abbey · Edmund of Lancaster', 'https://www.westminster-abbey.org/abbey-commemorations/royals/edmund-earl-of-lancaster-and-aveline-de-forz'],
      royal,
    ],
  },
  beaumaris: {
    name: 'Edward III', role: 'King of England · c. 1330',
    arms: 'england', portrait: 'edward-iii',
    story: 'Edward III was fourteen when he became king in 1327. He inherited a building project his grandfather Edward I had begun in 1295. Work stopped in 1330, leaving both gatehouses unfinished.',
    sources: [
      ['Cadw · Beaumaris, AN001, building work from 1295 to 1330', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3319&lang=en'],
      ['Westminster Abbey · Edward III, birth and coronation', 'https://www.westminster-abbey.org/abbey-commemorations/royals/edward-iii-and-philippa-of-hainault'],
      royal,
    ],
  },
  caernarfon: {
    name: 'Edward II', role: 'King of England · c. 1325',
    arms: 'england', portrait: 'edward-ii',
    story: 'Edward was born at Caernarfon in 1284 while his father’s castle was still going up. He became king in 1307. In 1321 the builders set his stone likeness above the King’s Gate, looking out towards the town.',
    sources: [
      ['Cadw · Caernarfon, listing 3814, History and Exterior', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=3814&lang=en'],
      royal,
    ],
  },
  caerphilly: {
    name: 'Hugh Despenser the Younger', role: 'Lord of Glamorgan · 1326',
    arms: 'despenser', portrait: 'hugh-despenser-the-younger',
    story: 'Hugh was a favourite of Edward II. He put two of the king’s craftsmen to work on a great hall fit for feasts at Caerphilly. In 1326 Hugh and Edward took refuge here as they fled Queen Isabella’s forces.',
    sources: [
      ['Cadw · Caerphilly, listing 13539, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13539&lang=en'],
      ['Cadw · Caerphilly and the king’s favourite', 'https://cadw.gov.wales/visit/places-to-visit/caerphilly-castle'],
    ],
  },
  carew: {
    name: 'Sir John Perrot', role: 'Patron of the north range · 1592',
    arms: 'perrot', portrait: 'sir-john-perrot',
    story: 'Sir John served Elizabeth I as Lord Deputy of Ireland. In his native Pembrokeshire he gave Carew a new wing with vast windows facing the water. He died in the Tower of London in 1592 before the builders had finished.',
    sources: [
      ['Pembrokeshire Coast National Park · Castle and Mill History, north range', 'https://www.pembrokeshirecoast.wales/carew-castle/carew-castle-history/'],
      ['Pembrokeshire Coast National Park · Sir John Perrot, career and imprisonment', 'https://www.pembrokeshirecoast.wales/carew-castle/carew-castle-history/sir-john-perrot/'],
      ['Burke · General Armory, Perrott of Carew, pp. 793–94, arms only', 'https://p-rr-tt.org.uk/3Pears/PDFs/BurkeArmory.pdf#page=3'],
    ],
  },
  conwy: {
    name: 'Edward the Black Prince', role: 'Prince of Wales · c. 1350',
    arms: 'black-prince', portrait: 'edward-the-black-prince',
    story: 'Edward III’s eldest son took charge of Conwy in 1343. His mason, Henry de Snelleston, added the great stone arches that carried the roofs. The prince died before his father and never became king.',
    sources: [
      ['Medieval Heritage · Conwy, transfer in 1343', 'https://medievalheritage.eu/en/main-page/heritage/wales/conwy-castle/'],
      ['Cadw · Conwy, listing 3250, work of 1346–47', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=3250'],
      ['Westminster Abbey · Edward of Woodstock, parentage and death', 'https://www.westminster-abbey.org/abbey-commemorations/royals/edward-of-woodstock-the-black-prince/'],
      ['Boutell · Handbook to English Heraldry, fig. 337', 'https://www.gutenberg.org/files/23186/23186-h/23186-h.htm'],
      royal,
    ],
  },
  'dinas-bran': {
    name: 'The lords of Powys Fadog', role: 'Ruling family · 1270',
    arms: 'powys-fadog', portrait: null,
    story: 'This family ruled the northern part of the old kingdom of Powys. In 1270 the sons of Gruffudd ap Madog met here at Dinas Brân to set aside land to support their mother, Emma Audley.',
    sources: [
      ['Nigel Jones · CPAT report 1739, §4, family meeting', 'https://coflein.gov.uk/media/366/634/cpatp_144_001.pdf#page=7'],
      ['Dictionary of Welsh Biography · Madog ap Gruffydd and the lands of Powys Fadog', 'https://biography.wales/article/s-MADO-APG-1236.html'],
      ['Archaeologia Cambrensis · The arms attributed to Madog ab Meredydd', 'https://upload.wikimedia.org/wikipedia/commons/6/6d/Archaeologia_cambrensis_%28IA_archaeologiacamb1873unse%29.pdf#page=71'],
    ],
  },
  dolbadarn: {
    name: 'Llywelyn ap Gruffudd', role: 'Ruler of Gwynedd · c. 1260',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Llywelyn shared power in Gwynedd with his elder brother Owain until he defeated him at Bryn Derwin in 1255. Owain spent the next twenty-two years in captivity. Dolbadarn’s round tower may have been his prison.',
    sources: [
      ['Cadw · Castles of the Lords and Princes of Wales, Dolbadarn, p. 7', 'https://cadw.gov.wales/sites/default/files/2019-04/97194_CastlesLordsPrincesWales.pdf#page=7'],
      ['RCAHMW · Dolbadarn, NPRN 93541', 'https://coflein.gov.uk/en/sites/93541'],
      llywelyn,
      gwynedd,
    ],
  },
  dryslwyn: {
    name: 'Rhys ap Maredudd', role: 'Lord of Dryslwyn · 1287',
    arms: 'deheubarth', portrait: 'rhys-ap-maredudd',
    story: 'When Rhys submitted to Edward I in 1277, he gave up Dinefwr but kept Dryslwyn. Ten years later he rose against the king. A royal army took his hilltop stronghold in September 1287, but Rhys escaped capture.',
    sources: [
      ['Cadw · Castles of the Lords and Princes of Wales, Dryslwyn, p. 10', 'https://cadw.gov.wales/sites/default/files/2019-04/97194_CastlesLordsPrincesWales.pdf#page=10'],
      ['Dictionary of Welsh Biography · Rhys ap Maredudd, submission and revolt', 'https://biography.wales/article/s1-RHYS-APM-1291.html'],
      ['Llandudno Museum · Deheubarth, p. 2', 'https://llandudnomuseum.co.uk/wp-content/uploads/2022/09/Roawn-Hughes-Heraldry-Worksheet-2020.pdf#page=2'],
    ],
  },
  ewloe: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1270',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Henry III recognised Llywelyn as Prince of Wales in 1267. A report written in 1311 credits the prince with the castle in these woods. His grandfather may already have built the great tower.',
    sources: [
      ['W. J. Hemp · The Castle of Ewloe, pp. 9–10 and 18–19', 'https://upload.wikimedia.org/wikipedia/commons/8/80/Y_Cymmrodor_%28IA_ycymmrodor39cymmuoft%29.pdf#page=54'],
      ['Cadw · Ewloe, FL002', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2827&lang=en'],
      llywelyn,
      gwynedd,
    ],
  },
  holt: {
    name: 'Sir William Stanley', role: 'Lord of Bromfield and Yale · 1495',
    arms: 'stanley', portrait: 'sir-william-stanley',
    story: 'Sir William made Holt his main home after acquiring the castle in 1484. A year later he helped Henry Tudor win the crown at Bosworth. In 1495 that same king had him executed for treason.',
    sources: [
      ['North East Wales Trails · Sir William Stanley at Holt', 'https://www.northeastwalestrails.com/en/holt/explore-holt/holt-castle/sir-william-stanley/'],
      ['Archaeologia Cambrensis · Stanley of Holt, first quarter', 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Archaeologia_cambrensis_%28IA_archaeologiacamb1883unse%29.pdf#page=86'],
    ],
  },
  llandovery: {
    name: 'Katherine de Audley', role: 'Lady of Llandovery · c. 1300',
    arms: 'audley', portrait: 'katherine-de-audley',
    story: 'Katherine inherited Llandovery through her mother’s family in 1299. Later that year she was widowed with three children. A charter drawn up at Ledbury records her gift of the castle and town to her daughter Ela and son-in-law James.',
    sources: [
      ['Cadw · Llandovery, listing 10965, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=10965'],
      ['Atlas of a Medieval Life · Katherine of Ledbury, inheritance and charter', 'https://atlasofamedievallife.org/reflections-on-the-life-and-legacy-of-saint-katherine-of-ledbury/'],
      ['The Red Book of the Exchequer · Katherine’s grant to Ela and James', 'https://upload.wikimedia.org/wikipedia/commons/f/f4/The_Red_book_of_the_Exchequer_%28IA_redbookofexchequ9911grea%29.pdf#page=92'],
      ['Audley Family History · Nicholas de Audley at Falkirk, 1298', 'https://audley.one-name.net/fret-fretty-heater/'],
    ],
  },
  llansteffan: {
    name: 'Geoffrey de Camville', role: 'Lord of Llansteffan · c. 1300',
    arms: 'camville', portrait: 'geoffrey-de-camville',
    story: 'Geoffrey followed his father William as lord of Llansteffan. In 1287 the king ordered him to stay on his own lands until the rebellion of Rhys ap Maredudd was over. His son, another William, succeeded him in 1308.',
    sources: [
      ['Archaeologia Cambrensis · Lords of Llanstephan, pp. 111–12 and 116–17', 'https://upload.wikimedia.org/wikipedia/commons/5/51/Archaeologia_cambrensis_%28IA_archaeologiacamb1907camb%29.pdf#page=128'],
      ['Cadw · Llansteffan, listing 9405, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=9405&lang=en'],
      ['Clemmensen · Camville of Llanstephan, 1a1', 'https://armorial.dk/ordinary/families20.pdf#page=1488'],
    ],
  },
  llawhaden: {
    name: 'Guy Mone', role: 'Bishop of St Davids · c. 1405',
    arms: 'st-davids', portrait: 'guy-mone',
    story: 'Guy, a former keeper of the king’s privy seal, led the diocese of St Davids from 1397 to 1407. In 1402 a garrison came to Llawhaden to defend the bishops’ fortified home against Owain Glyndŵr’s forces.',
    sources: [
      ['Connecting Cornwall · Guy Mone’s two offices, pp. 303–10', 'https://doi.org/10.1017/9781787446984.017'],
      ['Pontifical Institute of Mediaeval Studies · St Davids bishops’ registers, p. 3', 'https://pims.ca/wp-content/uploads/2019/11/3-checklist-manuscripts-microfilm-2023.pdf#page=3'],
      ['Cadw · Llawhaden, listing 6065, History and Exterior', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=6065&lang=en'],
      ['Chester Cathedral · St David’s window, p. 81', 'https://storage.googleapis.com/chester-cathedral-media/Documents/Cloister-Windows.pdf#page=81'],
    ],
  },
  loughor: {
    name: 'William de Braose', role: 'Lord of Gower · c. 1300',
    arms: 'braose', portrait: 'william-de-braose',
    story: 'William succeeded his father, also William, as lord of Gower. In 1302 he gave his steward John Yweyn the Loughor estate for life. The annual rent was a greyhound’s collar.',
    sources: [
      ['Castellogy · Loughor, grant of 1302', 'https://castellogy.com/sites/sites-wales/loughor-castle'],
      ['Dictionary of Welsh Biography · Braose family, succession in Gower', 'https://www.biography.wales/article/s-BRAO-SE0-1066.html'],
      ['S. Colcough · Loughor, pp. 77–79, uncertain dates of occupation', 'https://pure.bangor.ac.uk/ws/portalfiles/portal/22766847/IColcough_SJ.pdf#page=87'],
      ['William de Braose · Seal on the barons’ letter, 1301', 'https://commons.wikimedia.org/wiki/File:William_de_Braose,_2nd_Baron_Braose.jpg'],
    ],
  },
  'newcastle-emlyn': {
    name: 'Henry VIII', role: 'King of England · 1532',
    arms: 'france-modern-england', portrait: 'henry-viii',
    story: 'Henry VIII’s father won the crown with help from Sir Rhys ap Thomas. In 1531 Henry VIII took over Newcastle Emlyn after the execution of Sir Rhys’s grandson for treason. A royal survey of 1532 gives us the dimensions of these rooms.',
    sources: [
      ['J. F. Rees · Sir Rhys ap Thomas, Bosworth and the fate of his estates', 'https://biography.wales/article/s-RHYS-APT-1449.html'],
      ['National Library of Wales · Dynevor Estate Records, A1–2, treason charge', 'https://archives.library.wales/downloads/dynevor-estate-records.pdf#page=6'],
      ['Evans · p. 143 and Appendix A, 1532 survey', 'https://upload.wikimedia.org/wikipedia/commons/0/0c/Y_Cymmrodor_%28IA_ycymmrodor32cymmuoft%29.pdf#page=161'],
      royal,
    ],
  },
  newport: {
    name: 'Humphrey Stafford', role: 'Duke of Buckingham · c. 1450',
    arms: 'stafford', portrait: 'humphrey-stafford',
    story: 'Humphrey became the first Duke of Buckingham in 1444. At Newport he had a private room built beside the chapel tower. When his household prepared for a visit in 1456–57, even the stable outside the walls got a thorough clean.',
    sources: [
      ['Cadw · Newport, listing 2997, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2997&lang=en'],
      ['Bob Trett · Newport chronology, entries for 1444, 1447–48 and 1456–57', 'https://www.newportpast.com/early/castle/refs.htm'],
    ],
  },
  oystermouth: {
    name: 'John de Mowbray', role: 'Lord of Gower · c. 1350',
    arms: 'mowbray', portrait: 'john-de-mowbray',
    story: 'John inherited Gower from his mother, Alina de Braose, in 1331. Four years later he was ordered to strengthen Oystermouth. Either John or Alina could have paid for the chapel with its tall windows.',
    sources: [
      ['Cadw · Oystermouth, listing 11518, chapel and occupation', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11518'],
      ['Dictionary of National Biography · John de Mowbray, inheritance in 1331', 'https://en.wikisource.org/wiki/Mowbray,_John_de_(d.1361)_(DNB00)'],
      ['Hoby and District Local History Society · Mowbray arms, Dunstable 1308', 'https://www.hobyanddistricthistory.co.uk/early-middle-ages-families-with-similar-coats-of-arms-associated-with-hoby-and-its-associated-neighbours/'],
    ],
  },
  pembroke: {
    name: 'Aymer de Valence', role: 'Earl of Pembroke · c. 1310',
    arms: 'valence', portrait: 'aymer-de-valence',
    story: 'Aymer was a cousin of Edward I. He became Earl of Pembroke when his mother Joan died in 1307. By then his family had room for two great halls side by side at Pembroke Castle.',
    sources: [
      ['Westminster Abbey · William and Aymer de Valence, arms and succession', 'https://www.westminster-abbey.org/abbey-commemorations/commemorations/william-and-aymer-de-valence'],
      ['Day and Ludlow · Pembroke hall ranges, p. 68', 'https://castlestudiestrust.org/docs/Pembroke_Castle_Geophysical%20_Survey_FINAL.pdf#page=78'],
    ],
  },
  tretower: {
    name: 'The Picard family', role: 'Lords of Ystrad Yw · c. 1250',
    arms: 'picard', portrait: null,
    story: 'The Picards established themselves here after the Norman conquest of Brycheiniog. Their first stronghold had timber defences. Over a century later, Roger Picard II made space for the great round tower by taking down some of the family’s living quarters.',
    sources: [
      ['David Robinson · Brycheiniog 54, pp. 37–39, Roger Picard II', 'https://www.academia.edu/102354866/_A_Pretty_Castle_and_a_Fair_Place_Conservation_and_Interpretation_at_Tretower_Court_and_Castle_Brycheiniog_54_2023_18_63'],
      ['Cadw · Tretower Castle, listing 20662, the early defences and round tower', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=20662'],
      ['Picard arms · Burke, General Armory, p. 831, and Picards of Stradewy, p. 104', 'https://commons.wikimedia.org/wiki/File:PychardArms.svg'],
    ],
  },
  weobley: {
    name: 'Sir Rhys ap Thomas', role: 'Owner of Weobley · c. 1500',
    arms: 'rhys-ap-thomas', portrait: 'sir-rhys-ap-thomas',
    story: 'Rhys helped Henry Tudor win the crown at Bosworth in 1485 and received a knighthood. His main home was at Carew, but the grand two-storey porch leading into Weobley’s hall is probably his work.',
    sources: [
      ['Cadw · Weobley and the porch of Rhys ap Thomas', 'https://cadw.gov.wales/more-about-weobley-castle'],
      ['Dictionary of Welsh Biography · Sir Rhys ap Thomas, Bosworth and Carew', 'https://biography.wales/article/s-RHYS-APT-1449.html'],
      ['Archaeologia Cambrensis · The Arms of Sir Rhys ap Thomas, K.G.', 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Archaeologia_cambrensis_%28IA_archaeologiacamb1897camb%29.pdf#page=104'],
    ],
  },
}
