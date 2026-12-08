const categories=[
['all','Toutes les catégories','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
['food','Alimentation','M3 4h2l2 12h12l2-9H6 M9 21h.01 M18 21h.01'],
['fashion','Mode','M8 3l4 2 4-2 6 5-4 4-2-2v11H8V10l-2 2-4-4z'],
['home','Maison et bricolage','M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-7h4v7'],
['tech','High-tech et électroménager','M3 4h18v13H3z M8 21h8 M12 17v4'],
['travel','Voyages et séjours','M7 6V3h10v3 M4 6h16v15H4z M8 6v15 M16 6v15'],
['leisure','Sorties, cinéma et culture','M3 4h18v16H3z M3 9h18 M8 4l4 5 M15 4l4 5 M10 12l5 3-5 3z'],
['sport','Sport et loisirs','M3 8v8 M7 5v14 M7 12h10 M17 5v14 M21 8v8'],
['beauty','Beauté et santé','M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13z'],
['auto','Auto et mobilité','M4 10l2-6h12l2 6 M3 10h18v9H3z M6 14h2 M16 14h2 M5 19v2 M19 19v2'],
['press','Presse et abonnements','M3 3h18v18H3z M7 7h10 M7 11h4v6H7z M14 11h3 M14 15h3'],
['other','Autres services','M12 3v18 M3 12h18 M5 5l14 14 M19 5L5 19']];
const categoryRules=[
['food',/aliment|vins|spiritueux|carrefour|auchan|monoprix|naturalia|magasins u|deliveroo|uber eats|thefork|restaurant|picard|franprix/i],
['fashion',/mode|puericulture|puériculture|habillement|okaidi|okaïdi|oxybul|aubert|bonobo|cyrillus|sergent major|kiabi|h&m|sephora|zalando|sarenza|spartoo|nike|adidas|1083|printemps|galeries lafayette/i],
['home',/maison|amenagement|aménagement|decoration|décoration|jardin|bricolage|travaux|energie|énergie|castorama|conforama|ikea|leroy merlin|but\b|jardiland|aroma.zone/i],
['tech',/high.tech|electromenager|électroménager|darty|fnac|boulanger|apple|samsung|sony|nintendo|steam|electro/i],
['travel',/voyage|sejour|séjour|hotel|hôtel|camping|vacances|croisiere|croisière|avion|train|bus|belambra|azureva|odalys|europcar|lastminute|center parcs|pierre.*vacances|club med/i],
['leisure',/cinema|cinéma|musée|musee|parc|zoo|aquarium|cadeau|spectacle|cultura|cine|ciné|grevin|grévin|futuroscope|beauval|wecandoo|cap adrenaline|cap adrénaline|clos luce|clos lucé|chateau|château|cite |cité /i],
['sport',/sport|ski|loisir|decathlon|intersport|strava|ep isod|episod|neoness|keepcool|forest hill|orange bleue/i],
['beauty',/beaute|beauté|bien.etre|bien-être|sante|santé|rituals|nocibe|nocibé|sephora|marionnaud|yves rocher/i],
['auto',/vehicule|véhicule|auto|mobilit|entretien|ulys|emoo vz|emoovz|sixt|hertz|alamo|enterprise|europcar/i]];
const categoryCache=new Map();
function merchantCategories(name){const key=merchantNameKey(canonicalMerchant(name));if(categoryCache.has(key))return categoryCache.get(key);let ids=sourceCategories[key];if(!ids){const text=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'');ids=categoryRules.filter(([,re])=>new RegExp('\\b(?:'+re.source+')\\b','i').test(text)).map(([id])=>id)}const tags=ids.length?[...new Set(ids)]:['other'];categoryCache.set(key,tags);return tags}
function renderCategoryFilters(){const selected=$('#category').value;$('#category-icons').innerHTML=categories.map(([id,label,path])=>`<button class="category-icon ${selected===id?'active':''}" data-category="${id}" title="${label}" aria-label="${label}" aria-pressed="${selected===id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg><span class="category-tooltip" role="tooltip">${label}</span></button>`).join('')}
