import type { Ctx } from './static-faqs';
type Q = [string, string];

/** Short, true notes per collection used to write its 12 FAQs. Unknown collections get a careful generic set. */
interface Notes { what: string; material: string; care: string; style: string; room: string; size: string; gift: string; weather: string }
const N: Record<string, Notes> = {
  'home-decor': { what: 'vases, showpieces, candle holders, trays, mirrors and wall accents', material: 'ceramic, metal, glass, wood and resin', care: 'Dust with a soft dry cloth; avoid harsh cleaners on painted or metallic finishes.', style: 'Group objects in odd numbers at different heights, and repeat one colour across the room.', room: 'console tables, shelves, coffee tables and entryways', size: 'Each product page lists exact dimensions so you can check your shelf or table space.', gift: 'Candle holders, vases and trays are easy, versatile gifts.', weather: 'Keep metal pieces away from bathroom steam and coastal salt air to protect the finish.' },
  'artificial-plants': { what: 'faux floor plants, table plants, succulents and stems', material: 'high-quality fabric and plastic leaves on wired stems, in planters', care: 'Dust leaves every few weeks with a soft brush or damp cloth; never water them.', style: 'Place one tall plant in an empty corner and a smaller one at eye level elsewhere to balance a room.', room: 'living rooms, bedrooms, offices and corners with little natural light', size: 'Heights are listed on each product, from tabletop sizes to statement floor plants.', gift: 'Tabletop plants and succulents make low-effort gifts for new homes and offices.', weather: 'Keep them out of strong direct sun for long periods so colours stay rich.' },
  'hanging-grasses-and-creepers': { what: 'hanging grasses, trailing creepers, vines and vertical garden panels', material: 'flexible faux foliage on wire or garland bases', care: 'Shake gently to remove dust and reshape the strands by hand after unpacking.', style: 'Hang at different lengths, or let creepers trail from a high shelf to soften hard edges.', room: 'balconies, shelves, ceiling hooks, staircases and feature walls', size: 'Trailing lengths are listed on each product page.', gift: 'Creeper garlands are lightweight and easy to ship as gifts.', weather: 'For open balconies, choose a spot shaded from the harshest afternoon sun to slow fading.' },
  'cushions-and-throws': { what: 'cushion covers, cushion fillers, throws and blankets', material: 'cotton, linen, velvet, bouclé and blended textiles', care: 'Follow the care label; most covers do best with a gentle cold wash and drying in shade.', style: 'Mix one solid, one textured and one patterned cushion in the same colour family.', room: 'sofas, beds, window seats and reading corners', size: 'Cover sizes are listed in inches and centimetres; pick a filler of the same size or slightly larger for a plump look.', gift: 'A pair of cushion covers is an easy gift that fits any home.', weather: 'In humid months, air cushions in a dry, ventilated room to keep them fresh.' },
  lighting: { what: 'table lamps, decorative lights and lighting accents', material: 'ceramic, metal, glass and fabric shades', care: 'Switch off and unplug before cleaning; dust shades with a soft brush.', style: 'Layer light: a table lamp at seating height makes a room feel warmer than ceiling light alone.', room: 'bedside tables, side tables, desks and console tables', size: 'Height and shade diameter are listed on each product.', gift: 'A table lamp is a thoughtful housewarming gift.', weather: 'Use a stabiliser or surge protector in areas with frequent voltage fluctuation.' },
  'table-and-dining': { what: 'serveware, table linen and dining accents', material: 'ceramic, wood, metal and cotton', care: 'Check each product for food-safety and dishwasher notes before use.', style: 'Choose one statement centrepiece and keep everything else simple and tonal.', room: 'dining tables, kitchen counters and bar carts', size: 'Dimensions are on every product page.', gift: 'Serveware sets make lovely festive and wedding gifts.', weather: 'Dry wooden pieces fully after washing to avoid warping in humid weather.' },
  gifting: { what: 'ready-to-gift décor for housewarmings, weddings, festivals and corporate gifts', material: 'a mix of ceramics, plants, textiles and metal accents', care: 'Each item carries its own care notes on the product page.', style: 'Pick something neutral in colour — it works in almost any home.', room: 'any room in the recipient\'s home', size: 'Product pages list sizes so you can choose something easy to place.', gift: 'Ship directly to the recipient by entering their address at checkout.', weather: 'Choose faux plants for recipients who travel or have little time for plant care.' },
};
const SUB: Record<string, Partial<Notes> & { parent: string }> = {
  'vases-and-planters': { parent: 'home-decor', what: 'ceramic and glass vases and decorative planters', style: 'Fill a vase with dried pampas or faux stems for an arrangement that lasts all year.' },
  'showpieces-and-figurines': { parent: 'home-decor', what: 'sculptural showpieces and figurines', style: 'Use a single sculptural piece as the focal point of a shelf, with space around it.' },
  'candles-and-holders': { parent: 'home-decor', what: 'candle holders and candle accessories', care: 'Never leave candles unattended, and keep them away from curtains and dried flowers.' },
  'trays-and-bowls': { parent: 'home-decor', what: 'decorative trays and bowls', style: 'A tray corrals small objects on a coffee table so it looks styled rather than cluttered.' },
  mirrors: { parent: 'home-decor', what: 'decorative mirrors', style: 'Hang a mirror opposite a window to bounce natural light around the room.', care: 'Clean glass with a soft cloth and a mild glass cleaner; avoid spraying the frame.' },
  'wall-decor': { parent: 'home-decor', what: 'wall hangings and wall accents', style: 'Hang the centre of artwork at roughly eye level, about 145–150 cm from the floor.' },
  'floor-plants': { parent: 'artificial-plants', what: 'tall faux floor plants such as fig, palm and olive trees', style: 'A floor plant fills an empty corner and softens straight furniture lines.' },
  'table-plants': { parent: 'artificial-plants', what: 'small faux plants for desks, shelves and tables', style: 'Place table plants at eye level on shelves to bring greenery into the line of sight.' },
  succulents: { parent: 'artificial-plants', what: 'faux succulents and cacti', style: 'Group three succulents of different shapes on a tray for an easy display.' },
  'flowers-and-bunches': { parent: 'artificial-plants', what: 'faux flowers and stem bunches', style: 'Cut stems to different heights so an arrangement looks natural, not uniform.' },
  'hanging-grasses': { parent: 'hanging-grasses-and-creepers', what: 'faux hanging grasses in planters or hooks', style: 'Hang two or three at staggered heights for a fuller, layered look.' },
  'creepers-and-vines': { parent: 'hanging-grasses-and-creepers', what: 'faux creepers, ivy garlands and vines', style: 'Wrap vines along a curtain rod, railing or the top of a bookshelf.' },
  'vertical-garden-panels': { parent: 'hanging-grasses-and-creepers', what: 'faux green wall panels', style: 'Start with a single panel behind a sofa or bed, then extend once you like the effect.', care: 'Wipe panels with a damp cloth; mount them on a dry wall away from seepage.' },
  'cushion-covers': { parent: 'cushions-and-throws', what: 'decorative cushion covers', style: 'Change cushion covers with the seasons for a quick room refresh.' },
  'cushion-fillers': { parent: 'cushions-and-throws', what: 'cushion inserts and fillers', care: 'Sun the fillers occasionally (in shade if they are delicate) to keep them fresh and plump.' },
  'throws-and-blankets': { parent: 'cushions-and-throws', what: 'throws and light blankets', style: 'Drape a throw loosely over one arm of the sofa rather than folding it perfectly.' },
};

export function categoryFaqs(slug: string, name: string, c: Ctx): Q[] {
  const sub = SUB[slug];
  const base = N[sub?.parent ?? slug];
  const n: Notes | null = base ? { ...base, ...(sub ?? {}) } as Notes : null;
  const lower = name.toLowerCase();
  if (!n) {
    return [
      [`What's included in ${name}?`, `${name} brings together pieces chosen to suit Indian homes. Each product page lists materials, size and care.`],
      [`How do I care for ${lower}?`, `Follow the care notes on each product page. Most décor only needs dusting with a soft, dry cloth.`],
      [`How do I style ${lower} at home?`, `Repeat one colour across the room and mix textures for depth.`],
      [`Do ${lower} come in different sizes?`, `Where options exist, you can choose them on the product page; sizes are listed in the specifications.`],
      [`Is shipping free on ${lower}?`, c.freeAbove ? `Yes, when your order reaches ₹${c.freeAbove.toLocaleString('en-IN')}.` : 'See checkout for shipping on your order.'],
      [`Can I pay cash on delivery for ${lower}?`, c.cod ? 'Yes, where the courier for your pincode supports it.' : 'We currently accept online payment only.'],
      [`Can I return ${lower}?`, c.returnDays ? `Yes, within ${c.returnDays} days of delivery, unused and in original packaging.` : 'Contact us if anything arrives damaged.'],
      [`Are ${lower} good gifts?`, 'Yes — enter the recipient\'s address at checkout to ship it directly.'],
      [`How long does delivery take for ${lower}?`, 'Enter your pincode on the product page to see the estimate for your area.'],
      [`Are prices for ${lower} inclusive of GST?`, 'Yes, all prices include GST.'],
      [`Do you restock sold-out ${lower}?`, 'Popular pieces are restocked regularly; check back or contact us.'],
      [`Can I order ${lower} in bulk?`, 'Yes — use the bulk enquiry option on the contact page.'],
    ];
  }
  return [
    [`What can I find in ${name}?`, `${name} at ${c.store} includes ${n.what}.`],
    [`What materials are ${lower} made from?`, `You'll find ${n.material}. Each product page lists the exact material and finish.`],
    [`How do I care for ${lower}?`, n.care],
    [`How should I style ${lower}?`, n.style],
    [`Where do ${lower} work best at home?`, `They suit ${n.room}.`],
    [`How do I choose the right size of ${lower}?`, n.size],
    [`Do ${lower} hold up in Indian weather?`, n.weather],
    [`Are ${lower} a good gift?`, n.gift],
    [`What does shipping cost on ${lower}?`, c.freeAbove ? `Shipping is free on orders of ₹${c.freeAbove.toLocaleString('en-IN')} or more${c.flat ? `; otherwise ₹${c.flat} per order` : ''}.` : c.flat ? `A flat ₹${c.flat} per order.` : 'Shipping is free.'],
    [`Can I pay cash on delivery for ${lower}?`, c.cod ? `Yes, where the courier for your pincode offers it${c.codMax ? `, on orders up to ₹${c.codMax.toLocaleString('en-IN')}` : ''}.` : 'We currently accept online payments only.'],
    [`Can I return ${lower} if they don't suit my space?`, c.returnDays ? `Yes — within ${c.returnDays} days of delivery, unused and in original packaging.` : 'Please contact us if anything arrives damaged or incorrect.'],
    [`How do I know if ${lower} will be delivered to me quickly?`, 'Enter your pincode on any product page to see whether we deliver to you and the estimated delivery time.'],
  ];
}
