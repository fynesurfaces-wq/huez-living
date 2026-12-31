import type { Ctx } from './static-faqs';
type Q = [string, string];

/**
 * Per-city facts: climate group + a short, well-established description of the city's
 * homes. Delivery days are NOT written here — the owner adds verified Shiprocket
 * numbers in Admin → City pages, and a page can't go live without them.
 */
type Climate = 'coastal' | 'north' | 'arid' | 'plateau' | 'deccan' | 'central' | 'east' | 'south' | 'hill';
export const CITY_DATA: Record<string, { climate: Climate; homes: string }> = {
  Mumbai: { climate: 'coastal', homes: 'compact high-rise flats where every square foot counts' },
  Delhi: { climate: 'north', homes: 'a mix of builder floors, apartments and older bungalows' },
  Bengaluru: { climate: 'plateau', homes: 'apartments and villas, many with balconies that get pleasant weather most of the year' },
  Hyderabad: { climate: 'deccan', homes: 'spacious gated-community apartments and independent houses' },
  Chennai: { climate: 'coastal', homes: 'apartments and independent houses built for hot, humid days' },
  Kolkata: { climate: 'east', homes: 'older homes with high ceilings alongside newer apartment towers' },
  Pune: { climate: 'plateau', homes: 'apartments and row houses, often with balconies facing greenery' },
  Ahmedabad: { climate: 'arid', homes: 'apartments, bungalows and traditional pols in the old city' },
  Jaipur: { climate: 'arid', homes: 'homes that often draw on the city\'s Rajasthani colour and craft heritage' },
  Surat: { climate: 'coastal', homes: 'fast-growing apartment neighbourhoods' },
  Lucknow: { climate: 'north', homes: 'independent houses and apartments in a city known for its refined, traditional taste' },
  Kanpur: { climate: 'north', homes: 'independent houses and growing apartment colonies' },
  Nagpur: { climate: 'central', homes: 'independent houses and apartments in one of India\'s hottest summer climates' },
  Indore: { climate: 'central', homes: 'apartments and independent houses in a fast-growing city' },
  Thane: { climate: 'coastal', homes: 'apartment towers with balconies overlooking lakes and hills' },
  Bhopal: { climate: 'central', homes: 'homes in the city of lakes, from older houses to new apartments' },
  Visakhapatnam: { climate: 'coastal', homes: 'apartments, many with sea-facing balconies' },
  Patna: { climate: 'north', homes: 'independent houses and apartments along the Ganga plains' },
  Vadodara: { climate: 'arid', homes: 'apartments and bungalows in a city with a strong arts tradition' },
  Ghaziabad: { climate: 'north', homes: 'large apartment societies in the National Capital Region' },
  Ludhiana: { climate: 'north', homes: 'spacious independent houses typical of Punjab' },
  Agra: { climate: 'north', homes: 'independent houses and apartments in a city famous for marble and inlay craft' },
  Nashik: { climate: 'plateau', homes: 'apartments and bungalows in a milder plateau climate' },
  Faridabad: { climate: 'north', homes: 'apartment societies and independent houses in the NCR' },
  Meerut: { climate: 'north', homes: 'independent houses and new residential colonies' },
  Rajkot: { climate: 'arid', homes: 'independent houses and apartments in the heart of Saurashtra' },
  Varanasi: { climate: 'north', homes: 'old-city homes and newer apartments in one of the world\'s oldest living cities' },
  Srinagar: { climate: 'hill', homes: 'homes built for cold winters, often with rich textiles and woodwork' },
  Aurangabad: { climate: 'deccan', homes: 'independent houses and apartments near historic sites' },
  Amritsar: { climate: 'north', homes: 'independent houses with generous family living spaces' },
  'Navi Mumbai': { climate: 'coastal', homes: 'planned-township apartments with balconies' },
  Prayagraj: { climate: 'north', homes: 'independent houses and apartments at the confluence of rivers' },
  Ranchi: { climate: 'plateau', homes: 'independent houses and apartments on the Chota Nagpur plateau' },
  Coimbatore: { climate: 'south', homes: 'independent houses and apartments in a famously pleasant climate' },
  Jabalpur: { climate: 'central', homes: 'independent houses and apartments by the Narmada' },
  Gwalior: { climate: 'central', homes: 'independent houses and apartments in a city of forts and palaces' },
  Vijayawada: { climate: 'south', homes: 'apartments and independent houses on the Krishna river' },
  Jodhpur: { climate: 'arid', homes: 'homes in the Blue City, where thick walls keep interiors cool' },
  Madurai: { climate: 'south', homes: 'independent houses and apartments around the temple city' },
  Raipur: { climate: 'central', homes: 'independent houses and new apartment developments' },
  Kota: { climate: 'arid', homes: 'independent houses and apartments, including many student homes' },
  Chandigarh: { climate: 'north', homes: 'planned-sector houses and apartments with generous green spaces' },
  Guwahati: { climate: 'east', homes: 'independent houses and apartments on the hills and plains by the Brahmaputra' },
  Mysuru: { climate: 'plateau', homes: 'independent houses and apartments in a heritage city' },
  Bhubaneswar: { climate: 'east', homes: 'independent houses and apartments in the temple city' },
  Thiruvananthapuram: { climate: 'coastal', homes: 'independent houses and apartments, many surrounded by greenery' },
  Kochi: { climate: 'coastal', homes: 'apartments and houses close to backwaters and the sea' },
  Dehradun: { climate: 'hill', homes: 'independent houses and cottages in the Doon valley' },
  Noida: { climate: 'north', homes: 'high-rise apartment societies' },
  Gurugram: { climate: 'north', homes: 'high-rise apartments and gated communities' },
};

const CLIMATE: Record<Climate, { label: string; issue: string; care: string; plants: string; textiles: string; avoid: string; season: string; palette: string; picks: string[] }> = {
  coastal: { label: 'warm, humid coastal climate', issue: 'humidity and salty sea air', care: 'Dust faux plants regularly and wipe metal décor with a dry cloth to keep salt and moisture from dulling the finish.', plants: 'Artificial plants and hanging grasses are ideal — real plants can struggle indoors in flats with limited light, and faux greenery never rots in monsoon damp.', textiles: 'Choose breathable cotton and linen cushion covers, and air them on dry days during the monsoon.', avoid: 'Avoid placing décor right against walls that show monsoon seepage.', season: 'the long monsoon', palette: 'Breezy, light palettes suit coastal light — ivory, sand and sage with a touch of terracotta. Natural textures like linen, cane and matte ceramic keep rooms feeling fresh rather than heavy.', picks: ['Hanging grasses and creepers to soften window grilles and balconies', 'Linen or cotton cushion covers in sand, ivory and sage', 'Matte ceramic vases, which shrug off humidity better than raw metal', 'Tabletop faux plants for rooms with limited daylight'] },
  north: { label: 'climate of very hot summers and cold, foggy winters', issue: 'dust, summer heat and winter dryness', care: 'Dust faux plants and décor weekly — a soft brush or damp cloth keeps them looking fresh in dusty months.', plants: 'Faux plants stay green through extreme summer heat and dull winter light, when many real indoor plants struggle.', textiles: 'Swap to velvet and heavier cushions and throws in winter, and cotton and linen in summer.', avoid: 'Keep faux foliage away from heaters and harsh afternoon sun through west-facing windows.', season: 'winter and summer', palette: 'Warm, grounded colours — terracotta, mustard and deep green — feel cosy through winter and still work in summer when paired with ivory and cotton.', picks: ['Velvet cushions and a throw for the winter months', 'Statement faux floor plants that stay green year-round', 'Brass candle holders for warm light on foggy evenings', 'Easy-to-dust ceramic vases and trays'] },
  arid: { label: 'hot, dry climate', issue: 'strong sun, heat and dust', care: 'Wipe surfaces and dust plants often; dry climates make dust settle quickly.', plants: 'Artificial plants and grasses add greenery without the watering that dry summers demand.', textiles: 'Light cotton and linen keep rooms feeling cool; earthy terracotta and sand tones suit the local palette.', avoid: 'Keep décor out of direct midday sun to prevent fading.', season: 'summer', palette: 'Earthy desert tones — terracotta, sand, ochre and off-white — echo the light and the local craft palette, while a few deep greens add a cooling contrast.', picks: ['Terracotta and ceramic vases in earthy finishes', 'Faux plants and dried grasses that need no watering', 'Cotton and linen cushions in sand and ochre', 'A slim floor plant to cool down a sunlit corner'] },
  plateau: { label: 'mild plateau climate', issue: 'monsoon dampness and seasonal dust', care: 'Dust décor every couple of weeks and keep it dry during the rains.', plants: 'With pleasant weather much of the year, balconies are worth styling — hanging grasses and creepers suit them well.', textiles: 'Cotton and bouclé work year-round; add a light throw for cooler evenings.', avoid: 'Bring balcony décor indoors or under cover during heavy rain.', season: 'the monsoon', palette: 'Soft greens, warm neutrals and natural wood tones suit the gentle light — balconies and living rooms can flow into each other with the same palette.', picks: ['Hanging grasses and creepers for balconies', 'Bouclé and cotton cushions for year-round comfort', 'A light throw for cool evenings', 'Ceramic planters that move easily between indoors and out'] },
  deccan: { label: 'hot, semi-arid Deccan climate', issue: 'hot summers and dust', care: 'Dust décor and faux plants regularly through the dry months.', plants: 'Faux plants keep rooms green through hot summers without extra watering.', textiles: 'Breathable cotton for summer and a soft throw for cool winter evenings.', avoid: 'Avoid harsh direct sun on faux foliage and painted finishes.', season: 'summer', palette: 'Warm neutrals with terracotta and olive accents suit bright Deccan light; cooler ivory and sage keep summer rooms feeling calm.', picks: ['Faux floor plants for corners that get strong sun', 'Cotton cushion covers in sand and olive', 'Ceramic and terracotta vases', 'A soft throw for winter evenings'] },
  central: { label: 'climate with intense summers and mild winters', issue: 'heat and dust', care: 'Dust décor often, especially before and after summer.', plants: 'Artificial plants stay fresh through peak summer, when real indoor plants need constant care.', textiles: 'Light, breathable fabrics for summer; layer textures in the cooler months.', avoid: 'Shield faux plants from the strongest afternoon sun to prevent fading.', season: 'summer', palette: 'Cool, restful tones — ivory, sage and soft grey — help rooms feel calmer in peak summer, with terracotta or mustard accents for warmth in winter.', picks: ['Faux plants that stay fresh through the hottest months', 'Breathable cotton and linen cushions', 'Matte ceramic vases and trays that are easy to dust', 'Warm lighting for winter evenings'] },
  east: { label: 'warm, humid climate with heavy rains', issue: 'humidity and a long rainy season', care: 'Keep décor dry and dusted, and wipe metal pieces after humid spells.', plants: 'Faux greenery stays fresh through damp months without mould or pests.', textiles: 'Cotton and linen breathe well in humid weather; air cushions on sunny days.', avoid: 'Keep fabric décor away from damp walls during the rains.', season: 'the rainy season', palette: 'Lush greens with warm wood, ivory and terracotta suit rainy-season light and make interiors feel bright even on grey days.', picks: ['Faux greenery that never rots or attracts pests', 'Cotton and linen cushions that dry quickly', 'Ceramic décor that handles humidity', 'Hanging grasses for verandas and windows'] },
  south: { label: 'warm tropical climate', issue: 'heat and humidity', care: 'Dust faux plants regularly and keep metal décor dry.', plants: 'Artificial plants and grasses bring lush greenery without daily care.', textiles: 'Light cotton and linen keep spaces airy; earthy tones suit the light.', avoid: 'Avoid long hours of direct sun on faux foliage.', season: 'summer', palette: 'Earthy tones — terracotta, sand and leaf green — with crisp ivory suit bright tropical light and traditional and modern interiors alike.', picks: ['Lush faux floor plants such as monsteras and figs', 'Light cotton cushion covers', 'Terracotta and ceramic vases', 'Hanging grasses for verandas and balconies'] },
  hill: { label: 'cool hill climate with cold winters', issue: 'cold and damp in winter', care: 'Keep décor dry and dust it during seasonal changes.', plants: 'Faux plants keep rooms green through cold months when real plants go dormant.', textiles: 'Velvet cushions and warm throws make rooms cosy through winter.', avoid: 'Keep fabric décor away from heaters and damp corners.', season: 'winter', palette: 'Rich, warm colours — deep green, rust and warm brass — make rooms feel cosy through long winters, softened with ivory and natural wood.', picks: ['Velvet cushions and warm throws', 'Faux evergreen plants for winter months', 'Brass candle holders for warm light', 'Wooden and ceramic accents'] },
};

export function cityContent(name: string, state: string, c: Ctx) {
  const d = CITY_DATA[name] ?? { climate: 'north' as Climate, homes: 'apartments and independent houses' };
  const k = CLIMATE[d.climate];
  const p = (t: string) => `<p>${t}</p>`;
  return {
    h1: `Home Décor, Artificial Plants & Cushions in ${name}`,
    intro: `${c.store} delivers curated home décor across ${name}, ${state} — artificial plants, hanging grasses, cushions and accents chosen with ${name}'s ${k.label} in mind. Check delivery for your pincode on any product page.`,
    seoDescription: `Shop home décor, artificial plants, hanging grasses and cushions online in ${name}. Delivery across ${name}${c.cod ? ' with cash on delivery' : ''} and styling tips for ${name} homes.`,
    sections: [
      { heading: `Styling ${name} homes`, body: p(`${name} has ${d.homes}. Whatever the size of your space, start with one colour story and repeat it in two or three places — a cushion, a vase and some greenery — so the room feels considered rather than crowded.`) + p(`In smaller rooms, use vertical space: hanging grasses from a ceiling hook or a creeper along a shelf add life without taking up floor space.`) + p(`Finish with layered light. A warm table lamp or a cluster of candle holders at seating height makes an evening room feel far more inviting than a single ceiling light, and it shows off textures in cushions and ceramics.`) },
      { heading: `Choosing décor for ${name}'s climate`, body: p(`${name}'s ${k.label} means ${k.issue} are the main things to plan for. ${k.plants}`) + p(`${k.textiles} ${k.avoid}`) },
      { heading: `Caring for décor in ${name}`, body: p(k.care) + p(`Around ${k.season}, give cushions and throws some fresh air and check faux plants for dust — a quick shake or a soft brush brings back their colour.`) },
      { heading: `A colour palette for ${name} homes`, body: p(`${k.palette} Choose two main colours and one accent, then repeat them in cushions, vases and planters so the room feels connected.`) },
      { heading: `Our picks for ${name}`, body: `<ul>${k.picks.map((x) => `<li>${x}</li>`).join('')}</ul>` + p(`Browse <a href="/collections">all collections</a> to see the full range.`) },
      { heading: `Shopping from ${name}`, body: p(`Enter your ${name} pincode on any product page to see delivery availability and an estimated delivery time before you order.`) + p([c.freeAbove ? `Shipping is free on orders of ₹${c.freeAbove.toLocaleString('en-IN')} or more.` : '', c.cod ? 'Cash on delivery is available where your courier supports it.' : '', c.returnDays ? `Returns are accepted within ${c.returnDays} days of delivery.` : ''].filter(Boolean).join(' ')) },
    ],
    faqs: [
      [`Do you deliver home décor to ${name}?`, `Yes. ${c.store} delivers across ${name}. Enter your pincode on any product page to confirm delivery to your exact address.`],
      [`How long does delivery to ${name} take?`, `It depends on your pincode and the courier serving it. The product page and checkout show an estimate for your ${name} address before you pay.`],
      [`Is cash on delivery available in ${name}?`, c.cod ? `Cash on delivery is available in ${name} where the courier for your pincode supports it${c.codMax ? `, on orders up to ₹${c.codMax.toLocaleString('en-IN')}` : ''}.` : `We currently accept online payments only, including in ${name}.`],
      [`What does shipping to ${name} cost?`, c.freeAbove ? `Shipping to ${name} is free on orders of ₹${c.freeAbove.toLocaleString('en-IN')} or more${c.flat ? `; otherwise ₹${c.flat} per order` : ''}.` : c.flat ? `A flat ₹${c.flat} per order.` : `Shipping to ${name} is free.`],
      [`Will artificial plants suit ${name}'s weather?`, `Yes. ${k.plants}`],
      [`How do I protect décor from ${k.issue} in ${name}?`, `${k.care} ${k.avoid}`],
      [`Which cushion fabrics work best in ${name}?`, k.textiles],
      [`How can I style a small ${name} apartment?`, `Use vertical space with hanging grasses and creepers, keep one colour family, and add texture with cushions rather than extra furniture.`],
      [`Can I send a gift to someone in ${name}?`, `Yes — enter their ${name} address and pincode at checkout. Prices aren't printed on the parcel.`],
      [`Can I return an order delivered in ${name}?`, c.returnDays ? `Yes, within ${c.returnDays} days of delivery, unused and in original packaging. Contact us to arrange it.` : `Contact us if anything arrives damaged and we'll make it right.`],
      [`Do you take bulk or office orders in ${name}?`, `Yes. Send the quantities and your ${name} delivery address through the bulk enquiry option on our contact page.`],
      [`How do I track my order in ${name}?`, `We email a tracking link once your order ships. You can also use the Track Order page with your order number.`],
    ] as Q[],
  };
}
