// One entry per sitter, even if the same person appears on several tours.
// Link the file page (with its credits) rather than a hotlinked thumbnail.
const commons = file => 'https://commons.wikimedia.org/wiki/File:' + file

export const portraits = {
  'humphrey-stafford': {
    image: ['William Bond after Joseph Allen · 1798', commons('Humphrey_Stafford,_Duke_of_Buckingham_by_William_Bond,_after_Joseph_Allen.jpg')],
    note: 'The cap, beard and fur collar come from a print made 338 years after Humphrey died. Its caption reads “Humphrey Stafford or Bagot”. His appearance remains uncertain.',
    record: ['National Portrait Gallery · D23915, published by Philip Yorke', 'https://www.npg.org.uk/collections/search/portrait/mw123937/Humphrey-Stafford-Duke-of-Buckingham']
  },
  'henry-viii': {
    image: ['Hans Holbein the Younger · c. 1537', commons('Henry_VIII_of_England,_by_Hans_Holbein.jpg')],
    note: 'Holbein painted Henry in his lifetime, about five years after this scene. Look for the white feather running along the brim of his cap.'
  },
  'sir-john-perrot': {
    image: ['Sir John Perrott · National Library of Wales, c. 1800', commons('Portrait_of_Sir_John_Perrott_(4671772).jpg')],
    note: 'The plumed cap and ruff follow an engraving made some two centuries after Perrot’s death. The colours are our interpretation.'
  },
  'sir-rhys-ap-thomas': {
    image: ['John Augustus Atkinson · National Library of Wales, 1812', commons('Portrait_of_Sir_Rhys_ab_Thomas,_Knight_Banneret_%26_K-G_(4672073).jpg')],
    note: 'Atkinson’s print shows Rhys in a blue mantle beside his helmet. It dates from nearly three centuries after his death.'
  },
  'edward-i': {
    image: ['Edward I and Eleanor of Castile · early 1300s', commons('Edward_I_and_Eleanor.jpg')],
    note: 'An artist tucked the king and queen into a decorated letter. Edward’s curls and crown come from the upper figure. The tiny drawing leaves his features open to interpretation.'
  },
  'henry-iii': {
    image: ['Matthew Paris · Historia Anglorum, 1250s, folio 9', commons('BL_MS_Royal_14_C_VII_f.9_(Henry_III).jpg')],
    note: 'Matthew Paris drew Henry during his reign, holding a model church. The crown and tunic follow the drawing, which gives only a few lines to his face.'
  },
  'edward-ii': {
    image: ['Chronicle of England · British Library, Royal MS 20 A II, folio 10r', commons('Edward_II_-_British_Library_Royal_20_A_ii_f10_(detail).jpg')],
    note: 'The fourteenth-century artist shows Edward on a throne in red and green. His pose and dress are clearer than his features.',
    record: ['British Library · the last king in the sequence, folio 10r', 'https://searcharchives.bl.uk/catalog/040-002107641']
  },
  'henry-vi': {
    image: ['Talbot Master · Shrewsbury Book, folio 405r, 1444', commons('Henry_VI_enthroned_-_British_Library_Royal_MS_15_E_vi_f405r_(detail).jpg')],
    note: 'The artist painted Henry as a young adult in blue and ermine. We have imagined him as the boy king of about 1430.'
  },
  'edward-iii': {
    image: ['William Bruges’s Garter Book · British Library, Stowe MS 594', commons('Edward_III_in_the_Garter_Book.jpg')],
    note: 'The king on the left has a long grey beard. This fifteenth-century book looks back on his reign. We have imagined the same king at about eighteen.'
  },
  'edward-the-black-prince': {
    image: ['William Bruges’s Garter Book · folio 14r, c. 1440–50', commons('Edward_the_Black_Prince_1430.jpg')],
    note: 'The prince’s folded hat and blue mantle follow a miniature painted long after his death. We show him at about twenty, his age in this scene.'
  },
  'henry-of-grosmont': {
    image: ['William Bruges’s Garter Book · folio 8, c. 1440–50', commons('Henry_of_Grosmont.JPG')],
    note: 'A Garter artist pictured Henry in a draped hat and blue mantle about a century after this scene. The face is an interpretation.'
  },
  'edmund-of-lancaster': {
    image: ['Richard Gough · Sepulchral Monuments in Great Britain, 1786', commons('Edmundus_crouchback.jpg')],
    note: 'A drawing of Edmund’s tomb at Westminster Abbey shows his close-fitting hood of mail. The expression and facial hair are imagined.'
  },
  'llywelyn-ap-gruffudd': {
    image: ['Thomas Wriothesley · Wriothesley Garter Book, 1500s', commons('Llywelyn_ap_Gruffudd_in_the_Parliament_of_Edward_I,_King_of_England.jpg')],
    note: 'The artist dressed Llywelyn in red, with an ermine collar and a coronet. He drew the prince more than two centuries after his death.'
  },
  'joan-of-acre': {
    image: ['Joan of Acre · family tree of Edward I', commons('Joan_of_Acre.jpg')],
    note: 'A genealogical roll shows Joan in a veil. The artist sketched her face in a few strokes. We have imagined the colours and details.'
  },
  'gilbert-de-clare': {
    image: ['Tewkesbury Abbey founders’ book · right page, folio 20r', commons('Founders_Book_of_Tewkesbury_Abbey,_Frame_11.jpg')],
    note: 'The younger Gilbert wears the red hat on the right. His father faces him across the page. The artist worked in the sixteenth century.'
  },
  'hugh-despenser-the-younger': {
    image: ['Tewkesbury Abbey founders’ book · folio 21r, c. 1525', commons('Founders_Book_of_Tewkesbury_Abbey,_Frame_121.jpg')],
    note: 'The wide hat and curling feathers follow a miniature painted about two centuries after Hugh’s death. They reflect how a later artist imagined him.'
  },
  'william-herbert': {
    image: ['Troy Book · British Library, Royal MS 18 D II, folio 6r, source 2', 'https://www.hist.cam.ac.uk/wars-roses-2'],
    note: 'William kneels on the left, opposite his wife Anne. The manuscript dates from his lifetime. His upward gaze and dark gown inspired this portrait.',
    record: ['British Library · Herbert and Anne Devereux, 1457–60', 'https://searcharchives.bl.uk/catalog/040-002107554']
  },
  'aymer-de-valence': {
    image: ['Edward Blore · Aymer’s tomb at Westminster Abbey, 1826', commons('Aymer_de_Valence_tomb.jpg')],
    note: 'The effigy on Aymer’s tomb wears mail under a surcoat. The engraving shows the monument from a distance, so we have imagined his face.',
    record: ['Westminster Abbey · Aymer’s tomb and armour', 'https://www.westminster-abbey.org/abbey-commemorations/commemorations/william-and-aymer-de-valence/']
  },

  // These pictures are wholly imagined. A record here explains the gap or
  // a rejected attribution and must never be displayed as a portrait source.
  'mathew-cradock': {
    note: 'Mathew’s tomb at St Mary’s in Swansea was badly damaged in 1941. We have no reliable likeness to work from here.',
    record: ['St Mary’s, Swansea · the Cradock tomb', 'https://historystmarys.wordpress.com/2009/11/30/the-cradock-tomb/']
  },
  'john-giffard-the-younger': {
    note: 'The knight at Leckhampton may be another John Giffard. We have left the identification open.',
    record: ['St Peter’s, Leckhampton · the Giffard effigies', 'https://stpetersleck.org/wp-content/uploads/2020/08/Giffard-effigies.pdf']
  },
  'roger-bigod': {note: 'Roger’s seal helps us draw the lion on his shield. It gives us little idea of his face.'},
  'john-de-hastings': {
    note: 'The wooden knight at Abergavenny is associated with John’s son, who shared his name.',
    record: ['Monastic Wales · John of Hastings, second Lord Hastings', 'https://www.monasticwales.org/person/74']
  },
  'edmund-mortimer': {note: 'Edmund was still a boy in the 1360s. We found no secure portrait of him at this age.'},
  'morgan-ap-caradog': {
    note: 'Morgan’s seals show a rider on horseback. They offer little detail of his face.',
    record: ['Calon Afan · the seals of the lords of Afan', 'https://calonafan.org/en/our-projects/princes-of-afan/chapter-2-seals-of-office/']
  },
  'patrick-de-chaworth': {note: 'Heralds recorded Patrick’s colours and birds. We found no portrait we could confidently identify as him.'},
  'william-de-braose': {note: 'William’s heraldic seal tells us about his arms. We found no reliable likeness of this lord of Gower.'},
  'john-de-mowbray': {note: 'Several generations bore the name John de Mowbray. We found no secure likeness of the lord who died in 1361.'},
  'joan-de-valence': {
    note: 'Joan’s seal shows the arms of two families. It gives us no likeness of the countess.'
  },
  'joan-beauchamp': {note: 'We found no portrait securely identified as the Joan who held Abergavenny in the early fifteenth century.'},
  'rhys-ap-maredudd': {note: 'Accounts of the siege tell us how Rhys resisted Edward I. We found no reliable likeness of him.'},
  'sir-william-stanley': {
    note: 'A print once labelled Sir William Stanley is now identified by the National Portrait Gallery as Robert Dudley. We have left it out.',
    record: ['National Portrait Gallery · the Stanley misidentification, D50141', 'https://www.npg.org.uk/collections/search/portrait/mw308567/Robert-Dudley-Earl-of-Leicester-engraved-as-Sir-William-Stanley']
  },
  'katherine-de-audley': {note: 'Katherine’s charter preserves her decisions about Llandovery. We found no secure likeness of her.'},
  'geoffrey-de-camville': {note: 'The rolls record Geoffrey’s shield, but we found no portrait securely identified as this lord of Llansteffan.'},
  'guy-mone': {note: 'We found no secure likeness of Guy. His clothes are an interpretation of a bishop’s dress.'}
}
