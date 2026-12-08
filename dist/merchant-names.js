const merchantNameKey=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const merchantNameAliases={
  belambraclubs:'Belambra',maisondumonde:'Maisons du Monde',pathecinemas:'Pathé',cgr:'CGR Cinémas',homairvacances:'Homair',homairettohapi:'Homair',odalysvacances:'Odalys',parcdesaintecroix:'Parc Sainte Croix',enterprise:'Alamo – Enterprise – National',enterprisealamonational:'Alamo – Enterprise – National',grandAquarium:'Grand Aquarium Saint Malo',grandaquariumdestmalo:'Grand Aquarium Saint Malo',grevinparismuseegrevin:'Grévin',museegrevin:'Grévin',closluce:'Château du Clos Lucé',citedessciencesetdelindustrie:'Cité des Sciences',aquariumdepariscineaqua:'Aquarium de Paris',europapark:'Europa-Park',costacroisieres:'Costa',frampleinvent:'Fram',vtfvacances:'VTF',vvfvillages:'VVF',showroomprive:'Showroom Privé'
};
Object.assign(merchantNameAliases,{okaidiobaibi:'Okaïdi',sarenzacom:'Sarenza',ubercartecadeau:'Uber VTC',legodigitalgiftcard:'Lego',dpam:'Du Pareil au Même'});
const canonicalMerchant=s=>{const name=s.trim().replace(/ FR$/,'');return merchantNameAliases[merchantNameKey(name)]||name};
const normaliseOffer=o=>({...o,sourceMerchant:o.sourceMerchant||o.merchant,merchant:canonicalMerchant(o.merchant)});
