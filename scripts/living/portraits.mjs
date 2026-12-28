// Fictional moments involving the two people in each conversation.
// The first field selects the second speaker for the close camera.
export const portraits={
  candleston:[0,'The cloth account','The scribe checks the length of cloth bought for the hall. One bolt still has to be paid for.'],
  'carreg-cennen':[0,'A porter at the end of the climb','The porter wants to leave a load at the outer gate. The knight points out how much farther it has to go.'],
  'castell-y-bere':[1,'Room on the ridge','The scribe counts the men who have arrived. Their horses will need more room than the narrow yard can spare.'],
  chepstow:[1,'A message for the upper gate','A party has arrived at the lower end of the castle. The knight needs a message carried to the far end before the visitors get there.'],
  cilgerran:[0,'The price of fresh fish','The fish were cheap at the river. Now the household must pay for someone to carry them up the cliff.'],
  coity:[1,'A place for the guests','A lady is arranging supper. The new arrivals have brought more servants than the household expected.'],
  criccieth:[1,'A watch on the water','An archer asks the porter which boat brought the morning catch. There is still a sail out in the bay.'],
  denbigh:[0,'The visitors’ escort','The knight has orders to escort a visitor from the borough. The scribe checks who else is to come through the gate.'],
  dinefwr:[0,'Waiting for the horses','A lady wants the party ready to leave. The horses are still being tended on the other side of the ward.'],
  dolforwyn:[0,'Counting the day’s provisions','The scribe has the tally of supplies. The knight wants to know how far the stores will stretch if the next delivery is late.'],
  dolwyddelan:[1,'A traveller asks the way','A pilgrim pauses for directions. The archer knows a shorter path, but the traveller would rather follow the road.'],
  flint:[1,'A turn at the crossing','The archer is due back on watch. The knight asks for news of the supply cart coming from the estuary.'],
  grosmont:[0,'Linen for the chamber','A scribe checks the household order. There is enough linen for the beds, but little left over for the table.'],
  harlech:[0,'A place on the watch','An archer has been called away from the gatehouse. The scribe finds a replacement for the next watch.'],
  kenfig:[1,'Who keeps the market open?','An archer reports a cart standing across the market street. The scribe needs to know which trader sent it.'],
  kidwelly:[0,'Supper below the hall','A lady adds two late arrivals to the list for supper. The scribe has already sent the numbers to the kitchen.'],
  laugharne:[0,'An order for the garden','A noble asks the scribe to find more hands for the garden. The beds need finishing before the next guests arrive.'],
  llanblethian:[1,'A heavy errand','The porter has brought a load for the smith. The scribe checks what can be carried back on the return journey.'],
  montgomery:[1,'News from the town','An archer reports that another packhorse is coming up the hill. The knight asks how long the baggage train is.'],
  newcastle:[1,'Who comes up the hill?','An archer describes the travellers on the approach. The knight is listening for news of an expected messenger.'],
  ogmore:[0,'Before the crossing','A noble asks the scribe to check who has crossed the river. The riders are waiting for the last cart.'],
  pennard:[0,'The road through the dunes','A pilgrim has lost the path in the sand. An archer offers directions towards the valley.'],
  raglan:[0,'A household on the move','A noble wants chambers made ready for the guests. The scribe asks how many people travelled with the carriage.'],
  rhuddlan:[1,'From boat to store','A porter reports on the cargo brought up from the river. The knight asks which loads still need carrying.'],
  skenfrith:[1,'A merchant at the river gate','The merchant wants the fish weighed while they are fresh. The scribe has been counting sacks from the cart.'],
  swansea:[1,'A bargain in the bailey','A noble has agreed a price for the cloth. The scribe asks whether that includes delivery to the hall.'],
  tenby:[0,'Down to the harbour','A traveller wants to reach the boats before they leave. The archer explains how to get down from Castle Hill.'],
  'white-castle':[0,'Bread for the outer ward','The porter wants another basket of bread sent out. The scribe checks how many people are still waiting at the gate.']
}

// These six pairs would share a base head. Cast the unarmoured
// speaker separately in the conversation and its close view.
export const portraitSources={
  flint:{archer:'walker'},
  montgomery:{archer:'shepherd'},
  newcastle:{archer:'walker'},
  llanblethian:{porter:'walker'},
  skenfrith:{merchant:'walker'},
  'white-castle':{porter:'walker'}
}
