// Link each scene to its own period. Arms can belong to a house or office
// even when we cannot place a particular person in the castle.
const royal = ['Heraldica · Royal arms, 1198–1340 and 1340–1603',
  'https://heraldica.org/topics/britain/royalarm.htm']
const gwynedd = ['Llandudno Museum · Gwynedd and Llywelyn’s four lions, p. 5',
  'https://llandudnomuseum.co.uk/wp-content/uploads/2022/09/Roawn-Hughes-Heraldry-Worksheet-2020.pdf#page=5']

export default {
  abergavenny: {
    name: 'Joan Beauchamp', role: 'Lady of Abergavenny · c. 1420',
    arms: 'beauchamp', portrait: 'joan-beauchamp',
    story: 'See the little crescent on the gold band? It marks the Abergavenny branch of her husband William’s family. Joan held the castle with William and kept it after his death.',
    sources: [
      ['Inquisitions after death · Abergavenny, records 19-854 and 24-509', 'https://ipm-os.kdl.kcl.ac.uk/view/place/1389491.html'],
      ['William de Beauchamp · Inquisition of 1411, joint tenure', 'https://inquisitionspostmortem.ac.uk/view/inquisition/19-844/'],
      ['Clemmensen · Beauchamp of Abergavenny, 1f1', 'https://armorial.dk/ordinary/families20.pdf#page=651'],
    ],
  },
  aberystwyth: {
    name: 'Edward I', role: 'King of England · c. 1290',
    arms: 'england', portrait: 'edward-i',
    story: 'The three lions tell you who gave the order. It was Edward’s brother Edmund of Lancaster who began work here on Castle Point in 1277.',
    sources: [
      ['Cadw · Aberystwyth, listing 10313, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=10313'],
      ['Westminster Abbey · Edmund of Lancaster', 'https://www.westminster-abbey.org/abbey-commemorations/royals/edmund-earl-of-lancaster-and-aveline-de-forz'],
      royal,
    ],
  },
  beaumaris: {
    name: 'Edward III', role: 'King of England · c. 1330',
    arms: 'england', portrait: 'edward-iii',
    story: 'Three kings named Edward bore these lions while Beaumaris was being built. Work stopped in the third Edward’s reign. Look how low the inner gatehouses still stand.',
    sources: [
      ['Cadw · Beaumaris, AN001, building work from 1295 to 1330', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=3319&lang=en'],
      royal,
    ],
  },
  caernarfon: {
    name: 'Edward II', role: 'King of England · c. 1325',
    arms: 'england', portrait: 'edward-ii',
    story: 'Look above the arch of the King’s Gate for the king behind the three lions. The builders put a stone figure of Edward there in 1321.',
    sources: [
      ['Cadw · Caernarfon, listing 3814, History and Exterior', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=3814&lang=en'],
      royal,
    ],
  },
  caerphilly: {
    name: 'Hugh Despenser the Younger', role: 'Lord of Glamorgan · 1326',
    arms: 'despenser', portrait: 'hugh-despenser-the-younger',
    story: 'Find the gold lattice in the red squares of the Despenser shield. Hugh had the great hall rebuilt for feasts. In 1326 he and Edward II came here in search of shelter.',
    sources: [
      ['Cadw · Caerphilly, listing 13539, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=13539&lang=en'],
      ['European Heraldry · Seal of Hugh Despenser the Younger', 'https://griffinrampant.wordpress.com/2014/04/06/seal-of-hugh-despenser-the-younger/'],
    ],
  },
  carew: {
    name: 'Sir John Perrot', role: 'Patron of the north range · 1592',
    arms: 'perrot', portrait: 'sir-john-perrot',
    story: 'The pears on this shield give you a clue to the family name. Sir John opened up the view across the water with vast new windows, but died in the Tower of London before the work was finished.',
    sources: [
      ['Pembrokeshire Coast National Park · Castle and Mill History, north range', 'https://www.pembrokeshirecoast.wales/carew-castle/carew-castle-history/'],
      ['Burke · General Armory, Perrott of Carew, pp. 793–94, arms only', 'https://p-rr-tt.org.uk/3Pears/PDFs/BurkeArmory.pdf#page=3'],
    ],
  },
  conwy: {
    name: 'Edward the Black Prince', role: 'Prince of Wales · c. 1350',
    arms: 'black-prince', portrait: 'edward-the-black-prince',
    story: 'The white strip with three points sets Edward’s shield apart from his father’s. He took charge of Conwy in 1343. Look for the great stone arches his mason added to carry the roofs.',
    sources: [
      ['Medieval Heritage · Conwy, transfer in 1343', 'https://medievalheritage.eu/en/main-page/heritage/wales/conwy-castle/'],
      ['Cadw · Conwy, listing 3250, work of 1346–47', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=3250'],
      ['Boutell · Handbook to English Heraldry, fig. 337', 'https://www.gutenberg.org/files/23186/23186-h/23186-h.htm'],
      royal,
    ],
  },
  'dinas-bran': {
    name: 'The lords of Powys Fadog', role: 'Ruling family · 1270',
    arms: 'powys-fadog', portrait: null,
    story: 'The black lion traditionally stands for this branch of the princes of Powys. In 1270 the sons of Gruffudd Maelor met here to set aside land to support their mother, Emma.',
    sources: [
      ['Nigel Jones · CPAT report 1739, §4, family meeting', 'https://coflein.gov.uk/media/366/634/cpatp_144_001.pdf#page=7'],
      ['Archaeologia Cambrensis · The arms attributed to Madog ab Meredydd', 'https://upload.wikimedia.org/wikipedia/commons/6/6d/Archaeologia_cambrensis_%28IA_archaeologiacamb1873unse%29.pdf#page=71'],
    ],
  },
  dolbadarn: {
    name: 'Llywelyn ap Gruffudd', role: 'Ruler of Gwynedd · c. 1260',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Four lions for Gwynedd, but a family divided. Llywelyn kept his brother Owain prisoner for more than twenty years. This tower may have been his prison.',
    sources: [
      ['Cadw · Castles of the Lords and Princes of Wales, Dolbadarn, p. 7', 'https://cadw.gov.wales/sites/default/files/2019-04/97194_CastlesLordsPrincesWales.pdf#page=7'],
      ['RCAHMW · Dolbadarn, NPRN 93541', 'https://coflein.gov.uk/en/sites/93541'],
      gwynedd,
    ],
  },
  dryslwyn: {
    name: 'Rhys ap Maredudd', role: 'Lord of Dryslwyn · 1287',
    arms: 'deheubarth', portrait: 'rhys-ap-maredudd',
    story: 'Look for the little scallops along the gold border. These are the traditional arms of Deheubarth. Rhys enlarged his hilltop home before the siege. His own shield is uncertain.',
    sources: [
      ['Cadw · Castles of the Lords and Princes of Wales, Dryslwyn, p. 10', 'https://cadw.gov.wales/sites/default/files/2019-04/97194_CastlesLordsPrincesWales.pdf#page=10'],
      ['Llandudno Museum · Deheubarth, p. 2', 'https://llandudnomuseum.co.uk/wp-content/uploads/2022/09/Roawn-Hughes-Heraldry-Worksheet-2020.pdf#page=2'],
    ],
  },
  ewloe: {
    name: 'Llywelyn ap Gruffudd', role: 'Prince of Wales · c. 1270',
    arms: 'gwynedd', portrait: 'llywelyn-ap-gruffudd',
    story: 'Red on gold, then gold on red. The four lions link us to the princes of Gwynedd. A report from 1311 credits Llywelyn with the castle, though his grandfather may have built the great tower.',
    sources: [
      ['W. J. Hemp · The Castle of Ewloe, pp. 9–10 and 18–19', 'https://upload.wikimedia.org/wikipedia/commons/8/80/Y_Cymmrodor_%28IA_ycymmrodor39cymmuoft%29.pdf#page=54'],
      ['Cadw · Ewloe, FL002', 'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2827&lang=en'],
      gwynedd,
    ],
  },
  holt: {
    name: 'Sir William Stanley', role: 'Lord of Bromfield and Yale · 1495',
    arms: 'stanley', portrait: 'sir-william-stanley',
    story: 'Three stags’ heads filled one quarter of Sir William’s shield. He made Holt his main home. After his execution royal officials went from room to room listing what he had left behind.',
    sources: [
      ['North East Wales Trails · Sir William Stanley at Holt', 'https://www.northeastwalestrails.com/en/holt/explore-holt/holt-castle/sir-william-stanley/'],
      ['Archaeologia Cambrensis · Stanley of Holt, first quarter', 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Archaeologia_cambrensis_%28IA_archaeologiacamb1883unse%29.pdf#page=86'],
    ],
  },
  llandovery: {
    name: 'Katherine de Audley', role: 'Lady of Llandovery · c. 1300',
    arms: 'audley', portrait: 'katherine-de-audley',
    story: 'The gold lattice belongs to her husband’s family. The castle came to Katherine through her mother’s line in 1299, and later she gave it to her own daughter and son-in-law.',
    sources: [
      ['Cadw · Llandovery, listing 10965, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=10965'],
      ['Atlas of a Medieval Life · Katherine of Ledbury, grants of 1299 and 1313', 'https://atlasofamedievallife.org/reflections-on-the-life-and-legacy-of-saint-katherine-of-ledbury/'],
      ['Audley Family History · Nicholas de Audley at Falkirk, 1298', 'https://audley.one-name.net/fret-fretty-heater/'],
    ],
  },
  llansteffan: {
    name: 'Geoffrey de Camville', role: 'Lord of Llansteffan · c. 1300',
    arms: 'camville', portrait: 'geoffrey-de-camville',
    story: 'Three silver lions mark the Camville family. As you approach the great gate, look for the work of an earlier generation. William de Camville began strengthening this side in the 1260s.',
    sources: [
      ['Archaeologia Cambrensis · Lords of Llanstephan, pp. 111–12', 'https://upload.wikimedia.org/wikipedia/commons/5/51/Archaeologia_cambrensis_%28IA_archaeologiacamb1907camb%29.pdf#page=128'],
      ['Cadw · Llansteffan, listing 9405, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=9405&lang=en'],
      ['Clemmensen · Camville of Llanstephan, 1a1', 'https://armorial.dk/ordinary/families20.pdf#page=1488'],
    ],
  },
  llawhaden: {
    name: 'Guy Mone', role: 'Bishop of St Davids · c. 1405',
    arms: 'st-davids', portrait: 'guy-mone',
    story: 'Five little flowers mark the arms of the bishopric. Guy held office when a garrison came here in 1402. Even the gatehouse may have been strengthened to face Owain Glyndŵr’s forces.',
    sources: [
      ['Pontifical Institute of Mediaeval Studies · St Davids bishops’ registers, p. 3', 'https://pims.ca/wp-content/uploads/2019/11/3-checklist-manuscripts-microfilm-2023.pdf#page=3'],
      ['Cadw · Llawhaden, listing 6065, History and Exterior', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=6065&lang=en'],
      ['Chester Cathedral · St David’s window, p. 81', 'https://storage.googleapis.com/chester-cathedral-media/Documents/Cloister-Windows.pdf#page=81'],
    ],
  },
  loughor: {
    name: 'William de Braose', role: 'Lord of Gower · c. 1300',
    arms: 'braose', portrait: 'william-de-braose',
    story: 'William’s seal shows a crowned lion. A different animal figures in the terms he set for the Loughor estate in 1302. His steward was to pay him a greyhound’s collar each year.',
    sources: [
      ['Castellogy · Loughor, grant of 1302', 'https://castellogy.com/sites/sites-wales/loughor-castle'],
      ['S. Colcough · Loughor, pp. 77–79, uncertain dates of occupation', 'https://pure.bangor.ac.uk/ws/portalfiles/portal/22766847/IColcough_SJ.pdf#page=87'],
      ['William de Braose · Seal on the barons’ letter, 1301', 'https://commons.wikimedia.org/wiki/File:William_de_Braose,_2nd_Baron_Braose.jpg'],
    ],
  },
  'newcastle-emlyn': {
    name: 'Henry VIII', role: 'King of England · 1532',
    arms: 'france-modern-england', portrait: 'henry-viii',
    story: 'The royal arms mark a change of hands. The Crown took over after the execution of Rhys ap Gruffydd in 1531. Officials taking stock left us the measurements of these rooms.',
    sources: [
      ['J. F. Rees · Sir Rhys ap Thomas, final two paragraphs', 'https://biography.wales/article/s-RHYS-APT-1449.html'],
      ['Evans · p. 143 and Appendix A, 1532 survey', 'https://upload.wikimedia.org/wikipedia/commons/0/0c/Y_Cymmrodor_%28IA_ycymmrodor32cymmuoft%29.pdf#page=161'],
      royal,
    ],
  },
  newport: {
    name: 'Humphrey Stafford', role: 'Duke of Buckingham · c. 1450',
    arms: 'stafford', portrait: 'humphrey-stafford',
    story: 'The red chevron comes from the Stafford quarters of the duke’s shield. His accounts tell us how the household prepared for a visit in 1456–57. Even the stable outside the walls got a thorough clean.',
    sources: [
      ['Cadw · Newport, listing 2997, History', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=2997&lang=en'],
      ['Bob Trett · Preparations of 1456–57, citing Reeves, p. 141', 'https://www.newportpast.com/early/castle/refs.htm'],
      ['Cambridge University Heraldic and Genealogical Society · Stafford quarters', 'https://cuhags.soc.srcf.net/gen/tng/showmedia.php?mediaID=96&medialinkID=165'],
    ],
  },
  oystermouth: {
    name: 'John de Mowbray', role: 'Lord of Gower · c. 1350',
    arms: 'mowbray', portrait: 'john-de-mowbray',
    story: 'The silver lion was his father’s. Gower came to John through his mother, Alina de Braose. Look for the big chapel windows. Either mother or son could have paid for them.',
    sources: [
      ['Cadw · Oystermouth, listing 11518, chapel and occupation', 'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=11518'],
      ['Dictionary of National Biography · John de Mowbray, inheritance in 1331', 'https://en.wikisource.org/wiki/Mowbray,_John_de_(d.1361)_(DNB00)'],
      ['Hoby and District Local History Society · Mowbray arms, Dunstable 1308', 'https://www.hobyanddistricthistory.co.uk/early-middle-ages-families-with-similar-coats-of-arms-associated-with-hoby-and-its-associated-neighbours/'],
    ],
  },
  pembroke: {
    name: 'Aymer de Valence', role: 'Earl of Pembroke · c. 1310',
    arms: 'valence', portrait: 'aymer-de-valence',
    story: 'Follow the little red birds around the edge of the Valence shield. Aymer became earl when his mother Joan died in 1307. By then the family had space for two great halls side by side.',
    sources: [
      ['Westminster Abbey · William and Aymer de Valence, arms and succession', 'https://www.westminster-abbey.org/abbey-commemorations/commemorations/william-and-aymer-de-valence'],
      ['Day and Ludlow · Pembroke hall ranges, p. 68', 'https://castlestudiestrust.org/docs/Pembroke_Castle_Geophysical%20_Survey_FINAL.pdf#page=78'],
    ],
  },
  tretower: {
    name: 'The Picard family', role: 'Lords of Ystrad Yw · c. 1250',
    arms: 'picard', portrait: null,
    story: 'Roger Picard II probably died shortly before our visit, but his great round tower still dominates the meadow. The shells come from a later record of Picard arms. Roger’s own shield is uncertain.',
    sources: [
      ['David Robinson · Brycheiniog 54, pp. 37–39, Roger Picard II', 'https://www.academia.edu/102354866/_A_Pretty_Castle_and_a_Fair_Place_Conservation_and_Interpretation_at_Tretower_Court_and_Castle_Brycheiniog_54_2023_18_63'],
      ['Picard arms · Burke, General Armory, p. 831, and Picards of Stradewy, p. 104', 'https://commons.wikimedia.org/wiki/File:PychardArms.svg'],
    ],
  },
  weobley: {
    name: 'Sir Rhys ap Thomas', role: 'Owner of Weobley · c. 1500',
    arms: 'rhys-ap-thomas', portrait: 'sir-rhys-ap-thomas',
    story: 'Ravens, crows or choughs? Writers disagree about the three birds on his shield. Sir Rhys had his main home at Carew, but he probably gave Weobley its grand two-storey porch.',
    sources: [
      ['Cadw · Weobley and the porch of Rhys ap Thomas', 'https://cadw.gov.wales/more-about-weobley-castle'],
      ['Archaeologia Cambrensis · The Arms of Sir Rhys ap Thomas, K.G.', 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Archaeologia_cambrensis_%28IA_archaeologiacamb1897camb%29.pdf#page=104'],
    ],
  },
}
