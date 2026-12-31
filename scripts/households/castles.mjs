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
    story: 'The three boars’ heads belong to the family of Mathew Cradock, whose mother Jennet came from Candleston. The upstairs hall dates from his lifetime, though we can’t say who sat at the high table.',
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
    story: 'Look closely at the Giffard lions. They walk in silver across a red shield, the arms of the family that rebuilt the castle on this crag over two generations.',
    sources: [
      listing(20923),
      ['Powys-Lybbe · John Giffard of Brimpsfield, arms', 'https://www.powys.org/pl_tree/ps17/ps17_430.html'],
    ],
  },
  'castell-y-bere': {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'The English lions mark a change of hands on this ridge. Edward’s forces took Llywelyn’s castle in 1283 and the king hoped a town would grow beside it.',
    sources: [
      ['Cadw · More about Castell y Bere', 'https://cadw.gov.wales/more-about-castell-y-bere'],
      england,
    ],
  },
  chepstow: {
    name: 'Roger Bigod', role: 'Earl of Norfolk · c. 1300',
    arms: 'marshal', portrait: 'roger-bigod',
    story: 'Bigod adopted the red lion of his Marshal ancestors. Look for the rooms he built above the Wye, where his officers and guests may have slept.',
    sources: [
      listing(2475),
      ['Ordinary of Medieval Armorials · Bigod of Norfolk', 'https://armorial.dk/ordinary/families20.pdf#page=889'],
      ['Roger Bigod · seal of 1301 and Falkirk Roll H3', 'https://en.wikipedia.org/wiki/Roger_Bigod,_5th_Earl_of_Norfolk'],
    ],
  },
  cilgerran: {
    name: 'John de Hastings', role: 'Lord of Cilgerran · late 1200s',
    arms: 'hastings', portrait: 'john-de-hastings',
    story: 'That curious red shape is a sleeve with a long hanging cuff. John used one on his seal, and by 1287 he held the castle above the Teifi.',
    sources: [
      ['Dyfed Archaeological Trust · CILG/CAST, p. 3', 'https://www.walesher1974.org/her/groups/DAT/media/Digitised%20sources/1176_Cilgerran%20Castle.pdf#page=3'],
      ['Vetusta Monumenta · plate 3.28, seal 7', 'https://scalar.missouri.edu/vm/vol3-plates26-30-scottish-seals-plate28'],
      ['Parliamentary Roll · entry 21, John de Hastings', 'https://armorial.dk/english/ParliamentaryRoll.pdf#page=86'],
    ],
  },
  coity: {
    name: 'The Gamage family', role: 'Lords of Coity · c. 1500',
    arms: 'gamage', portrait: null,
    story: 'The scallop shells belong to the family who rebuilt Coity after the siege. Morgan Gamage drew income from the estate in 1488, and the poet Rhisiart ap Rhys wrote for both Morgan and his son Thomas.',
    sources: [
      listing(11254),
      ['Dictionary of Welsh Biography · Gamage family of Coety', 'https://biography.wales/article/s1-GAMA-GEC-1176.html'],
      ['Middlesex Heraldry Society · Seaxe 43, p. 3, shield 4', 'https://www.middlesex-heraldry.org.uk/publications/seaxe/seaxe43-200212.pdf#page=3'],
    ],
  },
  criccieth: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1275',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Four lions in red and gold recall the princes of Gwynedd. Here at their seaside residence, Llywelyn added an outer enclosure around the stronghold his grandfather probably built.',
    sources: [listing(4396), gwynedd],
  },
  denbigh: {
    name: 'Edmund Mortimer', role: 'Earl of March · c. 1363',
    arms: 'mortimer', portrait: 'edmund-mortimer',
    story: 'The young earl who inherited Denbigh was still a child when someone bought a lock for the Green Chamber. The accounts tell us what it cost, but leave us guessing who carried the key.',
    sources: [
      ['W. J. Hemp · Denbigh Castle, pp. 70 and 100, note 1', 'https://upload.wikimedia.org/wikipedia/commons/6/60/Y_Cymmrodor_%28IA_ycymmrodor36cymmuoft%29.pdf#page=132'],
      ['Mortimer History Society · Third Earl of March', 'https://mortimerhistorysociety.org.uk/the-mortimers/about-the-mortimers/the-earls-of-march/'],
      ['Mortimer History Society · Arms of Wigmore', 'https://mortimerhistorysociety.org.uk/heraldry/mortimer-heraldry/'],
    ],
  },
  dinefwr: {
    name: 'Edward I', role: 'King of England · c. 1300',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward visited Dinefwr in June 1295. Here on the Tywi it was his constable Henry Scurlage who ran the castle and even collected a tax on the local ale.',
    sources: [
      ['Cadw · Castell Dinefwr', 'https://cadw.gov.wales/visit/places-to-visit/castell-dinefwr'],
      ['R. A. Griffiths · Dinefwr, notes 58 and 65–67', 'https://www.walesher1974.org/her/groups/DAT/media/Digitised%20sources/882%20RA%20Griffiths%20-%20Llandeilo%20Fawr.pdf'],
      england,
    ],
  },
  dolforwyn: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1276',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'The four lions of Gwynedd had only a short reign on this hill. Four years after Llywelyn began building here, Roger Mortimer took the castle in a fortnight.',
    sources: [
      ['Cadw · Castell Dolforwyn, the siege of 1277', 'https://cadw.gov.wales/visit/places-to-visit/castell-dolforwyn'],
      gwynedd,
    ],
  },
  dolwyddelan: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'Llywelyn ap Gruffudd once lived here. The three lions mark a new chapter for the keep and its younger neighbour, the west tower, in the charge of Edward’s constable.',
    sources: [
      listing(18253),
      ['Cadw · Dolwyddelan, scheduled monument CN040', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3406&lang=en'],
      england,
    ],
  },
  flint: {
    name: 'Edward I', role: 'King of England · c. 1300',
    arms: 'england', portrait: 'edward-i',
    story: 'Edward founded a market town alongside his castle on the Dee. In 1294 his own commander set fire to the town to keep it from falling into Welsh hands.',
    sources: [
      listing(16403),
      ['Medieval Heritage · Flint, the rising of 1294', 'https://medievalheritage.eu/en/main-page/heritage/wales/flint-castle/'],
      england,
    ],
  },
  grosmont: {
    name: 'Henry of Grosmont', role: 'Earl of Lancaster · c. 1350',
    arms: 'lancaster', portrait: 'henry-of-grosmont',
    story: 'The blue strip of gold lilies sets Henry’s shield apart from the king’s. Either Henry or his father gave the castle its elegant eight-sided chimney.',
    sources: [
      listing(1949),
      ['Society of Scottish Armigers · Henry de Grosmont', 'https://scotarmigers.org/08a-henry-de-grosmont/'],
      ['Powell’s Roll · entry 5, arms after 1345', 'https://www.armorial.dk/english/Powell.pdf#page=26'],
    ],
  },
  harlech: {
    name: 'Edward III', role: 'King of England · c. 1330',
    arms: 'england', portrait: 'edward-iii',
    story: 'Edward III still bore the three lions his grandfather Edward I had used when he founded Harlech. In 1340 the younger king added the lilies of France to his shield.',
    sources: [
      listing(25500),
      ['College of Arms · Edward III’s change of arms in 1340', 'https://www.college-of-arms.gov.uk/news-grants/newsletter/item/157-october-2018-newsletter-no-56'],
      england,
    ],
  },
  kenfig: {
    name: 'Joan of Acre', role: 'Countess of Gloucester · c. 1300',
    arms: 'clare', portrait: 'joan-of-acre',
    story: 'The red chevrons belong to the de Clares, the family of Joan’s first husband Gilbert. Who ordered the wall around Kenfig’s keep? It could have been Joan, Gilbert or their son.',
    sources: [
      ['R. L. Penrose · The Clare estates, pp. 56–57, and Kenfig, note 41', 'https://pure.southwales.ac.uk/ws/portalfiles/portal/2267104/R._L._Penrose_1997_1767450.pdf#page=130'],
      chevrons,
    ],
  },
  kidwelly: {
    name: 'Henry VI', role: 'King of England · c. 1430',
    arms: 'lancaster', portrait: 'henry-vi',
    story: 'The great gatehouse was finished in 1422, the year Henry became king as a baby. The shield belongs to the Duchy of Lancaster, which drew income from Kidwelly’s farms and mills.',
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
    story: 'Three golden pears for the Perrots of Pembrokeshire. Sir John gave his hall wide windows over the Taf, but in 1592 he died a prisoner in the Tower of London.',
    sources: [
      ['Cadw · Laugharne Castle and Sir John Perrot', 'https://cadw.gov.wales/visit/places-to-visit/laugharne-castle'],
      ['Perrott Society · Pembrokeshire arms', 'https://p-rr-tt.org.uk/3Pears/armorial-bearings.shtml'],
    ],
  },
  llanblethian: {
    name: 'Gilbert de Clare', role: 'Lord of Glamorgan · 1314',
    arms: 'clare', portrait: 'gilbert-de-clare',
    story: 'The castle still bears the St Quintin name, but look for the work of the family with the red chevrons. Gilbert probably began the twin-towered gate just two years before he died at Bannockburn.',
    sources: [
      ['Cadw · St Quintin’s Castle, listing 13146', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13146'],
      chevrons,
    ],
  },
  montgomery: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'The three lions link two generations here. Henry III ordered the castle and passed it to his son Edward, whose reign saw a new hall, kitchen and bakehouse on the ridge.',
    sources: [
      ['Cadw · The foundation of Montgomery Castle', 'https://cadw.gov.wales/visit/places-to-visit/montgomery-castle'],
      ['Medieval Heritage · The grant of 1254', 'https://medievalheritage.eu/en/main-page/heritage/wales/montgomery-castle/'],
      ['Montgomery · Castle works of 1283–88', 'https://www.montgomery-wales.co.uk/castle/castle.html'],
      royalLions,
    ],
  },
  newcastle: {
    name: 'Morgan ap Caradog', role: 'Lord of Afan · c. 1190',
    arms: 'avene', portrait: 'morgan-ap-caradog',
    story: 'Morgan helped attack Newcastle in 1183 and received it in 1189. We show his family’s later chevrons from John de Avene’s seal of 1330 because Morgan’s own arms are uncertain.',
    sources: [
      ['Calon Afan · Newcastle in 1183 and 1189', 'https://calonafan.org/en/our-projects/princes-of-afan/chapter-8-time-line-of-events-relating-to-the-princes-of-afan/'],
      chevrons,
    ],
  },
  ogmore: {
    name: 'Patrick de Chaworth', role: 'Lord of Ogmore · c. 1280',
    arms: 'chaworth', portrait: 'patrick-de-chaworth',
    story: 'Can you spot the little black birds on the banner above the keep? Patrick inherited Ogmore from his brother Payn, though whether his banner flew here is a guess.',
    sources: [
      ['Department of the Environment · Ogmore Castle, p. 2', 'https://casgliadywerin.cymru/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=2'],
      ['Ordinary of Medieval Armorials · Camden Roll, D 149', 'https://armorial.dk/ordinary/ordinary20_en.pdf#page=168'],
    ],
  },
  pennard: {
    name: 'William de Braose', role: 'Lord of Gower · 1317',
    arms: 'braose', portrait: 'william-de-braose',
    story: 'A crowned lion appears on William’s seal, but a much smaller animal features in his grant of hunting rights. His huntsman had to leave the rabbit warren in the dunes alone.',
    sources: [
      ['Coflein · Pennard Castle, section 7.3.4', 'https://coflein.gov.uk/media/363/954/bma_057.pdf#page=7'],
      ['William de Braose · Seal on the barons’ letter, 1301', 'https://commons.wikimedia.org/wiki/File:William_de_Braose,_2nd_Baron_Braose.jpg'],
    ],
  },
  raglan: {
    name: 'William Herbert', role: 'Earl of Pembroke · 1468–69',
    arms: 'herbert', portrait: 'william-herbert',
    story: 'Three silver lions share the Herbert shield. Look across the moat for the six-sided tower William inherited from his father, then compare it with William’s own gatehouse.',
    sources: [
      ['Cadw · Raglan Castle, listing 2101', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2101'],
      ['Cadw · Raglan’s two builders', 'https://cadw.gov.wales/visit/places-to-visit/raglan-castle'],
      ['Herbert family · Description of the arms', 'https://commons.wikimedia.org/wiki/File:Herbert_arms.svg'],
    ],
  },
  rhuddlan: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'The king behind these three lions put hundreds of men to work on the Clwyd. Look down the straight reach they cut so ships could bring supplies right up to the castle.',
    sources: [
      ['Cadw · Edward I and the River Clwyd', 'https://cadw.gov.wales/visit/places-to-visit/castell-rhuddlan'],
      royalLions,
    ],
  },
  skenfrith: {
    name: 'Henry III', role: 'King of England · c. 1250',
    arms: 'england', portrait: 'henry-iii',
    story: 'Hubert de Burgh built the round keep, so why the royal lions? After Hubert lost Skenfrith, one of Henry’s officers had a chapel built here and the roof repaired in 1244.',
    sources: [
      ['Cadw · Skenfrith Castle', 'https://cadw.gov.wales/visit/places-to-visit/skenfrith-castle'],
      ['Medieval Heritage · Walerund and the repairs of 1244', 'https://medievalheritage.eu/en/main-page/heritage/wales/skenfrith-castle/'],
      threeCastles, royalLions,
    ],
  },
  swansea: {
    name: 'John de Mowbray', role: 'Lord of Gower · c. 1350',
    arms: 'mowbray', portrait: 'john-de-mowbray',
    story: 'John inherited Gower from his mother Alina in 1331. The family with the silver lion had a hand in rebuilding two castles here, Swansea by the river and Oystermouth by the sea.',
    sources: [
      ['Cadw · Lords of the Southern March, Gower castles', 'https://cadw.gov.wales/sites/default/files/2019-04/InterpplanlordsSouthernMarch_EN_CY.pdf#page=64'],
      ['Cambridge University Heraldic and Genealogical Society · Mowbray quarter', 'https://www.cuhags.cam/gen/tng/showmedia.php?mediaID=91&medialinkID=142'],
    ],
  },
  tenby: {
    name: 'Joan de Valence', role: 'Countess of Pembroke · c. 1300',
    arms: 'valence', portrait: 'joan-de-valence',
    story: 'Joan and her husband William granted Tenby a summer fair. These are William’s arms. On her own seal Joan paired his little birds with the arms of her birth family.',
    sources: [
      ['Institute of Historical Research · Tenby fair charter', 'https://archives.history.ac.uk/gazetteer/wales.html'],
      ['Sir Christopher Hatton’s Book of Seals · Joan, no. 115', 'https://www.northamptonshirerecordsociety.org.uk/pdf/volume-15/vol-15-book-of-seals.pdf#page=155'],
      ['Westminster Abbey tomb · William’s enamel shield', 'https://commons.wikimedia.org/wiki/File:ShieldOfWilliamDeValence.jpg'],
    ],
  },
  'white-castle': {
    name: 'Edmund of Lancaster', role: 'Earl of Lancaster · c. 1290',
    arms: 'lancaster', portrait: 'edmund-of-lancaster',
    story: 'The blue strip with golden lilies sets Edmund’s shield apart from his brother Edward’s royal arms. Both held White Castle, and accounts differ over who paid for the great round towers.',
    sources: [
      threeCastles,
      ['Cadw · The case for Edward', 'https://cadw.gov.wales/visit/places-to-visit/white-castle'],
      ['Cadw · The case for Edmund, listing 2079', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2079&lang=en'],
      lancaster,
    ],
  },
}
