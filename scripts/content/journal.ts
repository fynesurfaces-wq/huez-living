import { MORE_ARTICLES } from './journal-more';
type Q = [string, string];
export interface Article { title: string; slug: string; excerpt: string; category: string; tags: string[]; body: string; seo: { title: string; description: string }; faqs: Q[] }

const BASE_ARTICLES: Article[] = [
  {
    title: 'How to Style Hanging Grasses on a Small Balcony',
    slug: 'style-hanging-grasses-small-balcony',
    category: 'Styling guides',
    tags: ['balcony', 'hanging grasses', 'small spaces'],
    excerpt: 'Hang grasses at staggered heights, keep the floor clear and repeat one colour — three moves that make a compact balcony feel lush instead of cluttered.',
    seo: { title: 'How to Style Hanging Grasses on a Small Balcony', description: 'Simple steps to style hanging grasses and creepers on a compact Indian balcony: heights, placement, colour and care.' },
    body: `<p>A small balcony rarely has floor space to spare, which is exactly why hanging greenery works so well. Grasses and creepers pull the eye upward, soften railings and walls, and leave room for a chair and a cup of chai.</p>
<h2>1. Start with height, not quantity</h2><p>Hang two or three grasses at different heights rather than one long row. Staggered heights look natural and let light pass between them. A simple rule: keep the lowest strands above shoulder height near walkways so nobody brushes past them.</p>
<h2>2. Use the walls and the railing</h2><p>Wrap a creeper garland along the top of the railing or across a wall-mounted trellis. It frames the view instead of blocking it and needs no drilling if you use cable ties or railing hooks.</p>
<h2>3. Keep one colour story</h2><p>Pick a planter colour — terracotta, matte white or black — and repeat it. Add one cushion or outdoor-friendly throw in a related shade and the whole balcony reads as a single, calm composition.</p>
<h2>4. Plan for weather</h2><p>Open balconies get harsh afternoon sun and monsoon rain. Choose a spot shaded from the strongest sun to slow fading, and bring delicate pieces under cover during heavy downpours. A quick shake every couple of weeks keeps dust off the strands.</p>
<h2>5. Finish with light</h2><p>A string of warm lights threaded through a creeper or a small lantern turns the balcony into an evening spot. Keep cables and adaptors away from rain.</p>
<h2>Quick checklist</h2><ul><li>2–3 hanging grasses at staggered heights</li><li>One creeper along the railing or wall</li><li>One planter colour, repeated</li><li>One cushion or throw that ties it together</li><li>Shade from the harshest sun; cover in heavy rain</li></ul>`,
    faqs: [
      ['How many hanging grasses suit a small balcony?', 'Two or three, hung at different heights, is usually enough. More than that can make a small balcony feel closed in.'],
      ['How high should hanging grasses be hung?', 'Keep the lowest strands above shoulder height in walkways so they are not brushed or tangled.'],
      ['Can I hang grasses without drilling?', 'Yes — use railing hooks, adhesive hooks rated for the weight, or a freestanding plant stand.'],
      ['Do faux hanging grasses fade in the sun?', 'Long hours of direct, harsh sun can fade any faux foliage over time. A spot shaded from the afternoon sun keeps colours longer.'],
      ['What should I do with balcony grasses in the monsoon?', 'Move delicate pieces under cover during heavy rain and let them dry in the air afterwards.'],
      ['How do I clean faux hanging grasses?', 'Shake them gently or use a soft brush every couple of weeks; a damp cloth works for stubborn dust.'],
      ['Which planter colour works best with hanging grass?', 'Terracotta looks warm and earthy, white feels fresh and modern, and black is graphic and bold. Pick one and repeat it.'],
      ['Can I mix real and artificial plants on a balcony?', 'Yes. Many people keep hardy real plants at floor level and use faux grasses up high, where watering is awkward.'],
      ['How do I make a balcony feel bigger?', 'Keep the floor as clear as possible and use vertical space — hanging plants, wall creepers and a single slim chair.'],
      ['Are creepers or hanging grasses better for railings?', 'Creepers and garlands wrap neatly along railings; hanging grasses are better from hooks above.'],
      ['What lights suit a balcony with hanging plants?', 'Warm-white string lights or a small lantern. Keep plugs and cables protected from rain.'],
      ['Will hanging grasses attract insects?', 'Faux grasses don\'t attract insects the way real soil and foliage can, which makes them handy for balconies.'],
    ],
  },
  {
    title: 'Faux Plants That Look Real: What to Check Before You Buy',
    slug: 'faux-plants-that-look-real',
    category: 'Plant care',
    tags: ['artificial plants', 'buying guide'],
    excerpt: 'Realistic faux plants come down to five details — leaf variation, texture, stems, scale and the pot. Here is how to judge each one.',
    seo: { title: 'Faux Plants That Look Real: A Buying Guide', description: 'How to choose realistic artificial plants: leaf colour variation, texture, stems, size and pots — plus how to style and care for them.' },
    body: `<p>The best artificial plants disappear into a room — you notice the greenery, not the fact that it isn't watered. These are the details that separate convincing faux plants from obvious ones.</p>
<h2>1. Colour that varies</h2><p>Real leaves are never one flat green. Look for lighter new growth, darker mature leaves and subtle veining. Uniform colour is the quickest giveaway.</p>
<h2>2. Texture and finish</h2><p>Matte or softly sheened leaves read as natural; very glossy plastic catches light unrealistically. Check close-up photos for visible veins and edges.</p>
<h2>3. Stems you can shape</h2><p>Wired stems and branches let you bend leaves into natural, slightly irregular angles after unpacking. Spend five minutes shaping — it makes a big difference.</p>
<h2>4. The right scale</h2><p>Match the plant to the space: a tall floor plant fills a corner, a tabletop plant suits shelves. Check listed heights against your room before you order.</p>
<h2>5. A believable pot</h2><p>A ceramic, terracotta or woven planter instantly makes a faux plant look more real. You can also add a layer of pebbles or moss to hide the base.</p>
<h2>Care in two minutes</h2><p>Dust leaves every few weeks with a soft brush or damp cloth, keep plants out of long hours of harsh direct sun, and reshape leaves occasionally. That is all the care they need.</p>`,
    faqs: [
      ['How can I tell if an artificial plant looks realistic?', 'Look for colour variation between leaves, visible veins, a matte finish and stems that can be shaped into natural angles.'],
      ['Why do some faux plants look fake?', 'Uniform colour, very shiny leaves, perfectly symmetrical shapes and an unconvincing pot are the usual reasons.'],
      ['Do I need to shape a faux plant after delivery?', 'Yes — gently bend wired stems and spread the leaves after unpacking. It takes a few minutes and makes it look far more natural.'],
      ['Which faux plants look most realistic?', 'Plants with naturally structured leaves, such as fiddle leaf figs, olive trees and monsteras, tend to look very convincing.'],
      ['How do I clean artificial plants?', 'Dust with a soft brush or feather duster every few weeks, or wipe larger leaves with a damp cloth.'],
      ['Can artificial plants be kept in sunlight?', 'Indirect light is ideal. Long hours of harsh direct sun can fade the colour over time.'],
      ['What size of faux plant should I buy for a corner?', 'For an empty corner, a floor plant around 4–6 ft usually feels balanced in a standard-height room. Check the listed height first.'],
      ['How can I make a faux plant look more natural?', 'Put it in a good ceramic or terracotta pot and cover the base with pebbles or moss.'],
      ['Are artificial plants good for low-light rooms?', 'Yes — they are ideal for rooms where real plants struggle, such as hallways, bathrooms and offices.'],
      ['Do artificial plants need water?', 'No. Never water them; moisture can damage the stems and base.'],
      ['How long do good artificial plants last?', 'With dusting and protection from harsh sun, quality faux plants keep looking good for years.'],
      ['Can I mix faux and real plants in one room?', 'Yes. Grouping them together often makes the faux plants even harder to spot.'],
    ],
  },
  {
    title: 'How to Mix Cushions Like a Stylist',
    slug: 'how-to-mix-cushions',
    category: 'Styling guides',
    tags: ['cushions', 'living room', 'colour'],
    excerpt: 'One solid, one texture, one pattern — and a shared colour thread. The simple formula for a sofa that looks styled, not random.',
    seo: { title: 'How to Mix Cushions on a Sofa Like a Stylist', description: 'A simple formula for mixing cushion colours, textures, patterns and sizes on a sofa or bed — with layouts for 2-, 3- and L-shaped sofas.' },
    body: `<p>Cushions are the fastest way to change a room. The trick is to mix them with a plan, so the sofa looks collected rather than random.</p>
<h2>The formula: solid + texture + pattern</h2><p>Choose one solid cushion in your main colour, one textured cushion (bouclé, velvet or linen) and one pattern that includes both colours. Repeat that trio on each side of the sofa.</p>
<h2>Keep a colour thread</h2><p>Pick two or three colours from your room — the rug, a painting or curtains — and use only those. Earthy palettes like terracotta, sand and sage are easy to live with.</p>
<h2>Vary the sizes</h2><p>Place larger cushions at the back and smaller ones in front. Common pairings are 18-inch with 16-inch, or 20-inch with 18-inch.</p>
<h2>Layouts that work</h2><ul><li><strong>Two-seater:</strong> two cushions, one at each end, with a throw over one arm.</li><li><strong>Three-seater:</strong> two pairs mirrored at each end, plus an optional lumbar cushion in the middle.</li><li><strong>L-shaped sofa:</strong> group cushions in the corner and at the far ends, leaving seating space in between.</li></ul>
<h2>Fillers matter</h2><p>A filler slightly larger than the cover gives a full, plump look. Flat fillers make even beautiful covers look tired.</p>
<h2>Refresh with the seasons</h2><p>Switching covers is cheaper than switching furniture — cotton and linen for summer, velvet and heavier textures for winter.</p>`,
    faqs: [
      ['How many cushions should be on a three-seater sofa?', 'Four to five usually looks balanced — a pair at each end and an optional lumbar cushion in the middle.'],
      ['How do I mix cushion patterns?', 'Use one solid, one textured and one patterned cushion, all sharing at least one colour.'],
      ['Should cushions on a sofa match?', 'They should coordinate rather than match — a shared colour thread with varied textures looks more styled.'],
      ['What cushion sizes should I combine?', 'Pair larger cushions at the back with smaller ones in front, for example 20-inch with 18-inch.'],
      ['Which colours are easiest to mix?', 'Earthy, related tones such as terracotta, sand, ivory and sage mix easily and suit most rooms.'],
      ['How do I make cushions look plump?', 'Use a filler one size larger than the cover, and fluff cushions regularly.'],
      ['How often should I change cushion covers?', 'Seasonally if you like — lighter fabrics in summer and richer textures in winter.'],
      ['What cushions suit a grey sofa?', 'Warm colours like terracotta, mustard and sand contrast beautifully; ivory and sage keep it calm.'],
      ['How do I arrange cushions on an L-shaped sofa?', 'Group a few in the corner and at the far ends, leaving open seating space between them.'],
      ['Can I mix velvet and linen cushions?', 'Yes — mixing a soft velvet with a textured linen adds depth, especially in the same colour family.'],
      ['How do I wash cushion covers?', 'Follow the care label; most covers do best with a gentle cold wash and drying in shade.'],
      ['Should I add a throw with cushions?', 'A throw draped over one arm finishes the look and ties the cushion colours together.'],
    ],
  },
  {
    title: 'A Warm Festive Table with Brass and Terracotta',
    slug: 'festive-table-brass-terracotta',
    category: 'Festive décor',
    tags: ['festive', 'table setting', 'diwali'],
    excerpt: 'Candlelight, earthy ceramics and a little greenery — how to set a festive table that feels warm and stays useful after the celebrations.',
    seo: { title: 'How to Set a Warm Festive Table with Brass and Terracotta', description: 'Ideas for a festive dining table using brass candle holders, terracotta and ceramic serveware, greenery and warm light — pieces you can reuse all year.' },
    body: `<p>A festive table doesn't need single-use decorations. Brass, terracotta and a little greenery create warmth for Diwali, weddings and family dinners — and every piece stays useful afterwards.</p>
<h2>Start with a runner and a palette</h2><p>Lay a neutral runner or cloth, then choose two accent colours — brass gold with terracotta works beautifully under warm light.</p>
<h2>Build a low centrepiece</h2><p>Keep the centrepiece below eye level so guests can see each other. Cluster candle holders of different heights with a low tray, faux greenery or a few dried stems.</p>
<h2>Layer light</h2><p>Candles and diyas at different heights create a glow. Keep flames well away from dried flowers, fabrics and greenery, and never leave them unattended.</p>
<h2>Add natural texture</h2><p>Terracotta and ceramic bowls, wooden boards and linen napkins add texture that photographs well and feels welcoming.</p>
<h2>Make it reusable</h2><p>After the festivities, move the candle holders to a console, the tray to the coffee table and the greenery to a shelf — the same pieces keep working all year.</p>`,
    faqs: [
      ['How do I decorate a dining table for Diwali?', 'Start with a neutral runner, add a low centrepiece of candle holders and greenery, and layer candles or diyas for warm light.'],
      ['How tall should a table centrepiece be?', 'Keep it low — below eye level when seated — so guests can see and talk to each other.'],
      ['What colours suit a festive table?', 'Brass gold, terracotta, ivory and deep green create a warm palette under candlelight.'],
      ['Can I use faux greenery on a dining table?', 'Yes — faux greenery stays fresh through long celebrations. Keep it well away from open flames.'],
      ['How do I keep candles safe on a decorated table?', 'Use stable holders, keep flames away from fabrics, dried and faux plants, and never leave them unattended.'],
      ['How many candle holders do I need for a centrepiece?', 'Three or five, in different heights, usually looks balanced on a standard dining table.'],
      ['How can I reuse festive table décor?', 'Move candle holders to a console, trays to the coffee table and greenery to shelves after the festival.'],
      ['What serveware looks good on a festive table?', 'Ceramic and terracotta bowls, wooden boards and simple white plates let food and candlelight stand out.'],
      ['How do I set a festive table on a budget?', 'Reuse what you have, add one statement centrepiece and lean on candlelight for atmosphere.'],
      ['Is brass décor hard to maintain?', 'Wipe with a soft dry cloth after use; keep it away from moisture to protect the finish.'],
      ['Can I use the same table setting for a wedding dinner?', 'Yes — scale the same idea up with more candle holders and a longer runner.'],
      ['How do I make a festive table photograph well?', 'Use warm, low light, varied heights and natural textures, and avoid harsh overhead lights.'],
    ],
  },
];

export const ARTICLES: Article[] = [...BASE_ARTICLES, ...MORE_ARTICLES];
