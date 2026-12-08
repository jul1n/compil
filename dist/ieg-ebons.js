// Remises relevées sur le catalogue Walleo Avantages IEG connecté le 08/12/2026.
// Ne contient aucune information du portefeuille personnel.
const iegEbonRaw=`adidas FR|11
Airbnb FR|4
AMAZON|1
Amazon FR|1
Animalis|7
ASOS FR|6.5
Aubert|8
Auchan|4.5
Best Western Hotels|5.5
Bobbies|6
Bonobo|6
Boohoo|1
Boohoo MAN|6.3
BREAL|6
BRICO CASH|4.5
BRICOMARCHÉ|4.5
BRICORAMA|4.5
BUT|5
Cabanes de France|6
Cache Cache|6
Conforama|5.5
Cultura|4
Cyrillus|5
Darjeeling|8
DARTY|3.8
Decathlon FR|3
Deliveroo FR|3
DPAM FR|8
Dreamland|3
Duolingo 12 mois|7
Electro Depot|3.5
Eram|6
Etam|12
Fauchon|10
FlixBus|5
Florajet|0.5
FNAC|3.8
Foot Locker FR|7
FORZIERI|8
GEMO|8
Grand Optical|8
Greenweez|4.5
HEMA FR|3.5
H&M FR|6
Hunkemoller|5.5
IKEA FR|4
IKKS|10
Interflora|1
Intermarché|3.1
IZAC|4.5
Jardiland|8
Jennyfer|6
JoueClub|3.8
JULES BRICE|6.5
KIABI|6.5
KIKO FR|7
King Jouet|10
LA HALLE|6
Leclerc|4
LEGO Digital Gift Card FR|6
Le petit ballon|7
Leroy Merlin|3.5
Magasins U|4
Maison 123|9
Maisons du Monde FR|6
Marionnaud|8
MATY|5
MONOPRIX|5
Morgan|6
Natalys|8
NATURALIA|4
Nature & Découvertes|8
Nelly.com FR|7
Netflix FR|3.7
NETTO|3
Nintendo eShop Card FR|5
Okaïdi Obaïbi|11
Olala Cosmetics|18
Orchestra|5.5
Oxybul|11
Passion Beauté|7
Petit Bateau|7
Playstation|7
Primark FR|8
Quitoque|11
RAKUTEN TV FR|8.5
Rituals FR|8
Roblox|6
Sarenza.com FR|6
Sephora|7
Sergent Major|8
Smartbox|14
Swarovski|14
Tamboor|7
TheFork FR|6.5
TickeTac|7
Ticketmaster FR|4
Truffaut|8
Twitch|2
Uber Carte-cadeau FR|3.5
Vertbaudet FR|6.5
VeryChic|6
Wecandoo|4
YesYes|6
Yves Rocher FR|8.5
Zalando FR|8
C&A FR|10
Camping & Co|7.5
Caroll|6
Carrefour|5
Chasseur-Pecheur|7
Comtesse du Barry|11
Castorama|5.5
Cdiscount|3.5
Clarins|11
Cleor|0.5`;
const iegEbonAliases={'DPAM':'Du Pareil au Même','BREAL':'Bréal','Nintendo eShop Card':'Nintendo','Playstation':'Sony PlayStation® Store','Okaïdi Obaïbi':'Okaïdi','Sarenza.com':'Sarenza','JoueClub':'JouéClub','LEGO Digital Gift Card':'Lego','Uber Carte-cadeau':'Uber VTC'};
const iegVoucherCatalogue=iegEbonRaw.split('\n').map((line,i)=>{
  const [sourceMerchant,rate]=line.split('|');
  const stripped=sourceMerchant.replace(/ FR$/,'');
  const merchant=iegEbonAliases[stripped]||stripped;
  const value=Number(rate);
  return {id:'ieg-ebon-'+String(i+1).padStart(3,'0'),merchant,sourceMerchant,label:'-'+value.toLocaleString('fr-FR')+' %',program:'ieg',value,unit:'percent',type:'eBon d’achat',conditions:'Remise affichée dans le catalogue Walleo Avantages IEG connecté le 08/12/2026 pour « '+sourceMerchant+' ». Réservé aux bénéficiaires du programme. Vérifier les montants disponibles, exclusions, pays, durée de validité et conditions de cumul dans Walleo avant l’achat.',expires:'',url:'https://avantagesieg.walleo.io/search',public:false,imported:true,sourceKind:'ieg-ebon',checked:'2026-12-08'};
});
