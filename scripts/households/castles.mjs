// Identify the lordship in the reconstructed year, which may be generations
// later than the foundation story. A royal shield identifies the Crown.
const england = ['The Heraldry Society · The Lions of England', 'https://www.theheraldrysociety.com/wp-content/uploads/2018/03/Historic-Heraldry-Handbook.pdf#page=19']
const gwynedd = ['Llandudno Museum · Arms of Gwynedd', 'https://llandudnomuseum.co.uk/wp-content/uploads/2022/09/Roawn-Hughes-Heraldry-Worksheet-2020.pdf#page=5']
const listing = id => [`Cadw · listed building ${id}`, `https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=${id}&lang=en`]

// Dates identify the period or a dated event near the reconstruction.
// A grant or building campaign alone cannot put someone in the room.
const chevrons = ['Thomas Davies · Afan and Clare arms, chapter 5, notes 772–73',
  'https://pure.bangor.ac.uk/ws/portalfiles/portal/51856610/2023DaviesTLPhDAbridged.pdf#page=179']
const royalLions = ['Lewes Town Council · Henry III and the royal lions',
  'https://lewes-tc.gov.uk/wp-content/uploads/2019/03/Teachers-Resource-Pack-for-Our-Pictures-web-version.pdf#page=40']
const lancaster = ['Duchy of Lancaster · The arms of Lancaster',
  'https://www.duchyoflancaster.co.uk/about-the-duchy-of-lancaster/our-history-and-timeline/']
const threeCastles = ['Woolhope Club · The Three Castles, HAN 68, p. 50',
  'https://www.woolhopeclub.org.uk/system/files/documents/han/han-68.pdf#page=51']

export default {
  candleston: {
    name: 'Mathew Cradock', role: 'Cradock household · c. 1510',
    arms: 'cradock', portrait: 'mathew-cradock',
    story: 'Mathew’s mother, Jennet Horton, came from Candleston. Mathew became steward of Gower and once imprisoned the poet Iorwerth Fynglwyd in Swansea. Iorwerth wrote one poem in prison and another to make peace with him.',
    sources: [
      ['Dictionary of Welsh Biography · Mathew Cradock', 'https://biography.wales/article/s-CRAD-MAT-1468.html'],
      ['Medieval Heritage · Candleston, history', 'https://medievalheritage.eu/en/main-page/heritage/wales/candleston-castle/'],
      listing(11230),
      ['Heraldic Swansea · Cradock’s arms', 'https://www.heraldicswansea.com/cradock.php'],
    ],
  },
  'carreg-cennen': {
    name: 'John Giffard the younger', role: 'Lord of Carreg Cennen · c. 1320',
    arms: 'giffard', portrait: 'john-giffard-the-younger',
    story: 'Edward I rewarded John’s father with Carreg Cennen for fighting on his side. Father and son rebuilt the castle on this crag. The younger John was executed for joining a revolt against Hugh Despenser, Edward II’s favourite.',
    sources: [
      listing(20923),
      ['Powys-Lybbe · John Giffard of Brimpsfield, arms', 'https://www.powys.org/pl_tree/ps17/ps17_430.html'],
      ['Cadw · The elder Giffard’s reward', 'https://cadw.gov.wales/more-about-carreg-cennen'],
    ],
  },
  'castell-y-bere': {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward’s forces took this stronghold of the princes of Gwynedd in 1283. The king hoped an English town would grow beside it. The town never took shape and his men abandoned the castle during the Welsh rising of 1294.',
    sources: [
      ['Cadw · More about Castell y Bere', 'https://cadw.gov.wales/more-about-castell-y-bere'],
      england,
    ],
  },
  chepstow: {
    name: 'Roger Bigod', role: 'Earl of Norfolk · c. 1300',
    arms: 'marshal', portrait: 'roger-bigod',
    story: 'Roger, Earl of Norfolk, set his builders to work on both sides of the castle gate. They built a wall around Chepstow and added a great hall and private rooms above the Wye. His officers and guests may have slept upstairs.',
    sources: [
      listing(2475),
      ['Ordinary of Medieval Armorials · Bigod of Norfolk', 'https://armorial.dk/ordinary/families20.pdf#page=889'],
      ['Roger Bigod · seal of 1301 and Falkirk Roll H3', 'https://en.wikipedia.org/wiki/Roger_Bigod,_5th_Earl_of_Norfolk'],
      ['Cadw · Chepstow Port Wall, 1272–78', 'https://cadw.gov.wales/visit/places-to-visit/chepstow-port-wall'],
    ],
  },
  cilgerran: {
    name: 'John de Hastings', role: 'Lord of Cilgerran · late 1200s',
    arms: 'hastings', portrait: 'john-de-hastings',
    story: 'John held Cilgerran by 1287. A few years later he claimed a share of Scotland through his grandmother Ada, arguing that the kingdom could be divided like a family estate. The commissioners rejected his claim.',
    sources: [
      ['Dyfed Archaeological Trust · CILG/CAST, p. 3', 'https://www.walesher1974.org/her/groups/DAT/media/Digitised%20sources/1176_Cilgerran%20Castle.pdf#page=3'],
      ['Vetusta Monumenta · plate 3.28, seal 7', 'https://scalar.missouri.edu/vm/vol3-plates26-30-scottish-seals-plate28'],
      ['Parliamentary Roll · entry 21, John de Hastings', 'https://armorial.dk/english/ParliamentaryRoll.pdf#page=86'],
      ['Dictionary of National Biography · John Hastings and the Scottish succession', 'https://en.wikisource.org/wiki/Dictionary_of_National_Biography,_1885-1900/Hastings,_John_(1262-1313)'],
    ],
  },
  coity: {
    name: 'The Gamage family', role: 'Lords of Coity · c. 1500',
    arms: 'gamage', portrait: null,
    story: 'The Gamages inherited Coity through Sarah Turberville’s family and rebuilt the castle after a siege. Morgan Gamage drew income from the estate in 1488. The poet Rhisiart ap Rhys wrote an elegy for Morgan and two poems for his son Thomas.',
    sources: [
      listing(11254),
      ['Dictionary of Welsh Biography · Gamage family of Coety', 'https://biography.wales/article/s1-GAMA-GEC-1176.html'],
      ['Middlesex Heraldry Society · Seaxe 43, p. 3, shield 4', 'https://www.middlesex-heraldry.org.uk/publications/seaxe/seaxe43-200212.pdf#page=3'],
    ],
  },
  criccieth: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1275',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Llywelyn declared himself Prince of Wales in 1258. Nine years later Henry III recognised his title at Montgomery. Here on the coast, Llywelyn added an outer enclosure to the castle his grandfather probably began.',
    sources: [
      listing(4396), gwynedd,
      ['Dictionary of Welsh Biography · Llywelyn and the 1267 settlement', 'https://biography.wales/article/s-LLYW-APG-1200.html'],
    ],
  },
  denbigh: {
    name: 'Edmund Mortimer', role: 'Earl of March · c. 1363',
    arms: 'mortimer', portrait: 'edmund-mortimer',
    story: 'Edmund was only eight when his father died in 1360, leaving him Earl of March and lord of Denbigh. In 1368 he married Philippa, a granddaughter of Edward III. Generations later their descendants used that royal connection to claim the English throne.',
    sources: [
      ['W. J. Hemp · Denbigh Castle, pp. 70 and 100, note 1', 'https://upload.wikimedia.org/wikipedia/commons/6/60/Y_Cymmrodor_%28IA_ycymmrodor36cymmuoft%29.pdf#page=132'],
      ['Mortimer History Society · Third Earl of March', 'https://mortimerhistorysociety.org.uk/the-mortimers/about-the-mortimers/the-earls-of-march/'],
      ['Mortimer History Society · Arms of Wigmore', 'https://mortimerhistorysociety.org.uk/heraldry/mortimer-heraldry/'],
      ['Mortimer History Society · Denbigh Castle, the grant of 1354', 'https://mortimerhistorysociety.org.uk/the-mortimers/mortimer-castles/denbigh-castle/'],
    ],
  },
  dinefwr: {
    name: 'Edward I', role: 'King of England · c. 1300',
    arms: 'england', portrait: 'edward-i',
    story: 'In 1280 Edward’s officials had orders to establish a weekly market and an annual fair at Dinefwr. The garrison needed local supplies of grain, honey and livestock. The king himself visited in June 1295.',
    sources: [
      ['Cadw · Castell Dinefwr', 'https://cadw.gov.wales/visit/places-to-visit/castell-dinefwr'],
      ['R. A. Griffiths · Dinefwr, p. 214 and notes 58–59', 'https://www.walesher1974.org/her/groups/DAT/media/Digitised%20sources/882%20RA%20Griffiths%20-%20Llandeilo%20Fawr.pdf#page=6'],
      england,
    ],
  },
  dolforwyn: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1276',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Edward I tried to stop Llywelyn building Dolforwyn in 1273. The prince replied that he needed no permission to build on his own land and carried on. Four years later Roger Mortimer took the castle after a fortnight’s siege.',
    sources: [
      ['Cadw · Castell Dolforwyn, the siege of 1277', 'https://cadw.gov.wales/visit/places-to-visit/castell-dolforwyn'],
      gwynedd,
    ],
  },
  dolwyddelan: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward fought two wars against Llywelyn ap Gruffudd, who had made Dolwyddelan one of his homes. In January 1283, shortly after the prince’s death, Edward’s forces took the castle. The new garrison gained a second tower on the west.',
    sources: [
      listing(18253),
      ['Cadw · Dolwyddelan, scheduled monument CN040', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3406&lang=en'],
      england,
      ['Royal Household · Edward I’s wars in Wales', 'https://www.royal.uk/edward-i-longshanks'],
    ],
  },
  flint: {
    name: 'Edward I', role: 'King of England · c. 1300',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward began his campaign of castle building in north Wales here in 1277. He founded a fortified market town alongside the castle. In 1294 his castle commander, also mayor of Flint, set the town alight to keep it from Welsh hands.',
    sources: [
      listing(16403),
      ['Medieval Heritage · Flint, the rising of 1294', 'https://medievalheritage.eu/en/main-page/heritage/wales/flint-castle/'],
      england,
    ],
  },
  grosmont: {
    name: 'Henry of Grosmont', role: 'Earl of Lancaster · c. 1350',
    arms: 'lancaster', portrait: 'henry-of-grosmont',
    story: 'Henry served Edward III as a soldier and diplomat. In 1351 the king made him the first Duke of Lancaster. Either Henry or his father had already given Grosmont’s private rooms their distinctive eight-sided chimney.',
    sources: [
      listing(1949),
      ['Society of Scottish Armigers · Henry de Grosmont', 'https://scotarmigers.org/08a-henry-de-grosmont/'],
      ['Powell’s Roll · entry 5, arms after 1345', 'https://www.armorial.dk/english/Powell.pdf#page=26'],
      ['Oxford Dictionary of National Biography · Henry of Lancaster', 'https://academic.oup.com/oxford-dictionary-of-national-biography/reference/63486/reference-article-abstract/580670446'],
      ['Duchy of Lancaster · First duke, 1351', 'https://www.duchyoflancaster.co.uk/about-the-duchy-of-lancaster/our-history-and-timeline/'],
    ],
  },
  harlech: {
    name: 'Edward III', role: 'King of England · c. 1330',
    arms: 'england', portrait: 'edward-iii',
    story: 'Edward was fourteen when he became king. By 1330 he had begun to govern in his own right. At Harlech he inherited a fortress his grandfather Edward I had built after conquering Gwynedd.',
    sources: [
      listing(25500),
      ['College of Arms · Edward III’s change of arms in 1340', 'https://www.college-of-arms.gov.uk/news-grants/newsletter/item/157-october-2018-newsletter-no-56'],
      england,
      ['Royal Household · Edward III’s accession', 'https://www.royal.uk/edward-iii'],
    ],
  },
  kenfig: {
    name: 'Joan of Acre', role: 'Countess of Gloucester · c. 1300',
    arms: 'clare', portrait: 'joan-of-acre',
    story: 'Joan, a daughter of Edward I, held the Clare estates after the death of her husband Gilbert. She may have ordered the stone wall around Kenfig’s keep. Her husband and their son, also called Gilbert, are the other candidates.',
    sources: [
      ['R. L. Penrose · The Clare estates, pp. 56–57, and Kenfig, note 41', 'https://pure.southwales.ac.uk/ws/portalfiles/portal/2267104/R._L._Penrose_1997_1767450.pdf#page=130'],
      chevrons,
      ['Dictionary of Welsh Biography · The Clare estates and Joan', 'https://biography.wales/article/s-CLAR-ETU-1050.html'],
    ],
  },
  kidwelly: {
    name: 'Henry VI', role: 'King of England · c. 1430',
    arms: 'lancaster', portrait: 'henry-vi',
    story: 'Henry was still a baby when he inherited the English throne in 1422, the year the builders finished Kidwelly’s great gatehouse. The Duchy of Lancaster drew income here from farms, woodland and mills.',
    sources: [
      ['Carmarthenshire County Council · Kidwelly, section 3', 'https://www.carmarthenshire.gov.wales/media/1229136/kidwelly-ca-appraisal.pdf#page=9'],
      ['Cadw · Kidwelly gatehouse, CM002', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2750&lang=en'],
      ['Royal Household · Henry VI', 'https://www.royal.uk/henry-vi'],
      lancaster,
    ],
  },
  laugharne: {
    name: 'Sir John Perrot', role: 'Elizabethan courtier · 1592',
    arms: 'perrot', portrait: 'sir-john-perrot',
    story: 'Sir John was a courtier of Elizabeth I who turned a crumbling fortress into a home. He gave his great hall wide windows over the Taf. Convicted of treason, he died in the Tower of London in 1592 while awaiting execution.',
    sources: [
      ['Cadw · Laugharne Castle and Sir John Perrot', 'https://cadw.gov.wales/visit/places-to-visit/laugharne-castle'],
      ['Perrott Society · Pembrokeshire arms', 'https://p-rr-tt.org.uk/3Pears/armorial-bearings.shtml'],
    ],
  },
  llanblethian: {
    name: 'Gilbert de Clare', role: 'Lord of Glamorgan · 1314',
    arms: 'clare', portrait: 'gilbert-de-clare',
    story: 'Gilbert, a grandson of Edward I, probably began Llanblethian’s twin-towered gatehouse around 1312. Two years later he died at Bannockburn, aged twenty-three.',
    sources: [
      ['Cadw · St Quintin’s Castle, listing 13146', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13146'],
      chevrons,
      ['Dictionary of Welsh Biography · Gilbert de Clare, 1291–1314', 'https://biography.wales/article/s-CLAR-ETU-1050.html'],
    ],
  },
  montgomery: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward was still a teenager when his father Henry III gave him Montgomery in 1254. As king, Edward ordered a new great hall here. The kitchen, bakehouse and granary give a sense of how many mouths there were to feed.',
    sources: [
      ['Cadw · The foundation of Montgomery Castle', 'https://cadw.gov.wales/visit/places-to-visit/montgomery-castle'],
      ['Medieval Heritage · The grant of 1254', 'https://medievalheritage.eu/en/main-page/heritage/wales/montgomery-castle/'],
      ['Montgomery · Castle works of 1283–88', 'https://www.montgomery-wales.co.uk/castle/castle.html'],
      royalLions,
      ['Royal Household · Edward I’s youth', 'https://www.royal.uk/edward-i-longshanks'],
    ],
  },
  newcastle: {
    name: 'Morgan ap Caradog', role: 'Lord of Afan · c. 1190',
    arms: 'avene', portrait: 'morgan-ap-caradog',
    story: 'Morgan ruled Afan on the western edge of Norman Glamorgan. In 1183 he joined other Welsh leaders in attacks that included Newcastle. Just six years later John, the future king of England, gave him the very castle he had helped attack.',
    sources: [
      ['Calon Afan · Newcastle in 1183 and 1189', 'https://calonafan.org/en/our-projects/princes-of-afan/chapter-8-time-line-of-events-relating-to-the-princes-of-afan/'],
      chevrons,
    ],
  },
  ogmore: {
    name: 'Patrick de Chaworth', role: 'Lord of Ogmore · c. 1280',
    arms: 'chaworth', portrait: 'patrick-de-chaworth',
    story: 'Patrick inherited Ogmore from his brother Payn in 1278. He held it for only a few years before his infant daughter Matilda became his heir. In 1297 she married Henry of Lancaster, beginning Ogmore’s long association with his family.',
    sources: [
      ['Department of the Environment · Ogmore Castle, p. 2', 'https://casgliadywerin.cymru/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=2'],
      ['Ordinary of Medieval Armorials · Camden Roll, D 149', 'https://armorial.dk/ordinary/ordinary20_en.pdf#page=168'],
    ],
  },
  pennard: {
    name: 'William de Braose', role: 'Lord of Gower · 1317',
    arms: 'braose', portrait: 'william-de-braose',
    story: 'William ruled Gower, and even the rabbits in Pennard’s dunes came under his authority. In 1317 he gave his huntsmen the right to hunt here, except in his rabbit warren. That small exception gives us an early record of the drifting sand.',
    sources: [
      ['Coflein · Pennard Castle, section 2.1.6', 'https://coflein.gov.uk/media/363/954/bma_057.pdf#page=7'],
      ['William de Braose · Seal on the barons’ letter, 1301', 'https://commons.wikimedia.org/wiki/File:William_de_Braose,_2nd_Baron_Braose.jpg'],
    ],
  },
  raglan: {
    name: 'William Herbert', role: 'Earl of Pembroke · 1468–69',
    arms: 'herbert', portrait: 'william-herbert',
    story: 'William inherited Raglan’s great tower from his father, Sir William ap Thomas, and built a grand new gatehouse. In 1468 Edward IV made him Earl of Pembroke for taking Harlech. Less than a year later he was captured and executed.',
    sources: [
      ['Cadw · Raglan Castle, listing 2101', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2101'],
      ['Cadw · Raglan’s two builders', 'https://cadw.gov.wales/visit/places-to-visit/raglan-castle'],
      ['Herbert family · Description of the arms', 'https://commons.wikimedia.org/wiki/File:Herbert_arms.svg'],
      ['Dictionary of Welsh Biography · William Herbert, died 1469', 'https://biography.wales/article/s-HERB-WIL-1469.html'],
    ],
  },
  rhuddlan: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward wanted ships to supply his castle several miles inland. He forced hundreds of men to dig a deeper, straighter course for the Clwyd. In 1284 his Statute of Rhuddlan imposed a new system of government on the lands he had conquered.',
    sources: [
      ['Cadw · Edward I and the River Clwyd', 'https://cadw.gov.wales/visit/places-to-visit/castell-rhuddlan'],
      royalLions,
      ['Cadw · The Statute of Rhuddlan', 'https://cadw.gov.wales/more-about-castell-rhuddlan'],
    ],
  },
  skenfrith: {
    name: 'Henry III', role: 'King of England · c. 1250',
    arms: 'england', portrait: 'henry-iii',
    story: 'Henry inherited the throne at nine. After Hubert de Burgh fell from royal favour, one of Henry’s officers took charge of Skenfrith. In 1244 this officer, Walerund, had a chapel built here and the castle roof repaired.',
    sources: [
      ['Cadw · Skenfrith Castle', 'https://cadw.gov.wales/visit/places-to-visit/skenfrith-castle'],
      ['Medieval Heritage · Walerund and the repairs of 1244', 'https://medievalheritage.eu/en/main-page/heritage/wales/skenfrith-castle/'],
      threeCastles, royalLions,
      ['Royal Household · Henry III’s accession', 'https://www.royal.uk/henry-iii'],
    ],
  },
  swansea: {
    name: 'John de Mowbray', role: 'Lord of Gower · c. 1350',
    arms: 'mowbray', portrait: 'john-de-mowbray',
    story: 'John inherited Gower from his mother Alina in 1331. His family helped rebuild Swansea Castle, but the lordship also came with military duties. In 1337, as war with France loomed, John received orders to arm his tenants.',
    sources: [
      ['Cadw · Lords of the Southern March, Gower castles', 'https://cadw.gov.wales/sites/default/files/2019-04/InterpplanlordsSouthernMarch_EN_CY.pdf#page=64'],
      ['Cambridge University Heraldic and Genealogical Society · Mowbray quarter', 'https://www.cuhags.cam/gen/tng/showmedia.php?mediaID=91&medialinkID=142'],
      ['Dictionary of National Biography · John de Mowbray, died 1361', 'https://en.wikisource.org/wiki/Dictionary_of_National_Biography,_1885-1900/Mowbray,_John_de_(d.1361)'],
    ],
  },
  tenby: {
    name: 'Joan de Valence', role: 'Countess of Pembroke · c. 1300',
    arms: 'valence', portrait: 'joan-de-valence',
    story: 'Joan and her husband William granted Tenby a fair each August. We even know a little about what the countess bought for her own household. In 1302 her treasurer, Ralph de Sutton, paid for almonds and figs from Bristol.',
    sources: [
      ['Institute of Historical Research · Tenby fair charter', 'https://archives.history.ac.uk/gazetteer/wales.html'],
      ['Sir Christopher Hatton’s Book of Seals · Joan, no. 115', 'https://www.northamptonshirerecordsociety.org.uk/pdf/volume-15/vol-15-book-of-seals.pdf#page=155'],
      ['Westminster Abbey tomb · William’s enamel shield', 'https://commons.wikimedia.org/wiki/File:ShieldOfWilliamDeValence.jpg'],
      ['British Library · Joan’s household payments and seal, Harley Ch 57 B 42', 'https://searcharchives.bl.uk/catalog/040-004402809'],
    ],
  },
  'white-castle': {
    name: 'Edmund of Lancaster', role: 'Earl of Lancaster · c. 1290',
    arms: 'lancaster', portrait: 'edmund-of-lancaster',
    story: 'Edmund was Henry III’s second son and the first Earl of Lancaster. He received White Castle, Grosmont and Skenfrith in 1267. Historians still debate whether he or his elder brother Edward paid for the great round towers here.',
    sources: [
      threeCastles,
      ['Cadw · The case for Edward', 'https://cadw.gov.wales/visit/places-to-visit/white-castle'],
      ['Cadw · The case for Edmund, listing 2079', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2079&lang=en'],
      lancaster,
    ],
  },
}
