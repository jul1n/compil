// Transcription des 11 photos fournies le 07/12/2026. Les doublons sont retirés.
// Aucun taux ni type n'est déduit du catalogue BoursoBank.
const fortuneoAliases={
  'PortAventura World':'Port Aventura World',
  "Cité des sciences et de l’industrie":'Cité des Sciences',
  'Sony':'Sony PlayStation® Store',
  'Nintendo eShop Card':'Nintendo',
  "L’Orange Bleue":"L'Orange Bleue",
  'Neoness - Keepcool - Metabolik':'Keep Cool - Neoness',
  'Musée Grévin':'Grévin',
  'CGR':'CGR Cinémas',
  'Showroomprive':'Showroom Privé'
};
const fortuneoCatalogue=`TicketMaster|-5%|B|1
PortAventura World|Jusqu’à -25%|R|1
Siemens|-5% à -35%|R|1
Aroma-Zone|-7%|B|1
Cache Cache|-7%|B|1
Bonobo|-7%|B|1
Bréal|-7%|B|1
Printemps|-6%|B|1
BUT|-5%|B|1
Cap Adrénaline|-12%|B|2
Ligue1+|-5%|B|2
Eram|-8% au lieu de -6%*|B|2
Gémo|-9%|B|2
Mer de Sable|-22%|B|2
Wecandoo|-10% au lieu de -8%*|B|2
MMV|-8% à -25%*|R|2
Beauty Success|-10%|B|2
Sephora|-8%|B|2
Cité des sciences et de l’industrie|-20%|B|3
Mathon|-8%|B|3
Flixbus|-6%|B|3
Parc Spirou|-9%|B|3
Emoovz|-12%|R|3
Europcar|-10% à -20%|R|3
Club Auto|Jusqu’à -42%|R|3
Nike|-7%|B|3
Lumigny Safari Reserve|De -13% à -15%|B|3
Sony|-7%|B|4
Nintendo eShop Card|-8%|B|4
Maisons du Monde|-9% au lieu de -8%*|B|4
Les Cercles de la Forme & Circle Club|De -41% à -53%|B|4
Fabrikus World|De -7% à -9%|B|4
Magasins U|-4%|B|4
Parc de Sainte Croix|De -16% à -18%|B|4
Label Emmaüs|-5%|B|4
La Redoute|-5%|B|4
RecycLivre|-8%|B|4
Umaï|-9%|B|5
L’Orange Bleue|-10%|B|5
King Jouet|-10%|B|5
Les Clubs Forest Hill|-30%|B|5
Yes Yes|-8%|B|5
Jacadi|-12%|B|5
INTERSPORT|-5%|B|5
Comme avant|-9%|B|5
Artisans du monde|-7%|B|5
1083|-5%|B|5
Jardiland|-8%|B|6
H&M|-7%|B|6
lastminute.com|-9% au lieu de -6%*|B|6
Leroy Merlin|-5%|B|6
Marionnaud|-10%|B|6
Nature & Découvertes|-12% au lieu de -10%*|B|6
Monoprix|-5%|B|6
Neoness - Keepcool - Metabolik|Jusqu’à -47%|B|6
Okaïdi|-13% au lieu de -12%*|B|6
Naturalia|-5%|B|6
Rhinov|-15%|B|7
Ikea|-5% au lieu de -4%*|B|7
Fnac|-5%|B|7
Episod|De -30% à -36%|B|7
Du Pareil Au Même|-9%|B|7
Deliveroo|-4%|B|7
Darty|-5%|B|7
Deezer Premium|De -21% à -36%|B|7
Deezer Famille|De -16% à -23%|B|7
Decathlon|-4%|B|7
Parc de Branféré|-13,9%|B|8
Océanopolis|De -11% à -14%|B|8
Nausicaá|De -15% à -16%|B|8
Musée Grévin|De -6% à -10%|B|8
MK2|8,40€ au lieu de 12,90€|B|8
Megarama|8,60€ au lieu de 11,80€|B|8
France Miniature|-24%|B|8
La Cité de l'Espace|-6,7%|B|8
Cyrillus|-7%|B|8
Cultura|-5%|B|9
Château du Clos Lucé|De -10% à -15%|B|9
Cité du vin|De -21% à -42%|B|9
CinéChèque|6,95€ au lieu de 9,95€|B|9
Château de Chantilly|De -8% à -9%|B|9
C&A|-11%|B|9
Aubert|-12% au lieu de -8%*|B|9
Aquaboulevard|De -18% à -20%|B|9
Apple|-4%|B|9
Campings.com|-8% à -10%|R|9
CGR|7,70€ au lieu de 11,39€|B|10
Castorama|-6%|B|10
Auchan|-5%|B|10
Oxybul|-13% au lieu de -12%*|B|10
Pathé|9,39€ au lieu de 16,00€|B|10
Planète Sauvage|De -16% à -17%|B|10
Rituals|-11%|B|10
Sergent Major|-9%|B|10
Showroomprive|-5%|B|10
Spartoo|-15%|B|10
Steam|-4%|B|11
Strava|De -16% à -21%|B|11
Swarovski|-15%|B|11
Terra Botanica|De -7% à -18%|B|11`.split('\n').map((line,i)=>{
  const [sourceMerchant,label,kind,photo]=line.split('|');
  const merchant=fortuneoAliases[sourceMerchant]||sourceMerchant;
  const current=label.split('au lieu de')[0].trim();
  const simple=/^-?\d+(?:[.,]\d+)?%\**$/.test(current);
  return {id:'fortuneo-photo-'+String(i+1).padStart(3,'0'),merchant,sourceMerchant,label,program:'fortuneo',value:simple?Number(current.match(/\d+(?:[.,]\d+)?/)[0].replace(',','.')):null,unit:simple?'percent':'text',type:kind==='B'?'Bon d’achat':'Remise immédiate',conditions:'Offre transcrite depuis la photo '+photo+' de l’application Fortuneo fournie le 07/12/2026. Enseigne affichée : '+sourceMerchant+'. Avantage affiché : '+label+'. Conditions détaillées, éligibilité et fin de validité non visibles dans les photos : à vérifier dans Cashback + avant tout achat.',expires:'',url:'https://www.fortuneo.fr/compte-bancaire/cashbackplus',public:false,imported:true,sourceKind:'photo',sourcePhoto:Number(photo),checked:'2026-12-07'};
});
