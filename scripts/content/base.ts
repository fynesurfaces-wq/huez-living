export const CATEGORIES: { name: string; intro: string; children?: string[] }[] = [
  { name: 'Home Décor', intro: 'Vases, sculptures, trays, candle holders and accents that give every room its own hue.', children: ['Vases & Planters', 'Showpieces & Figurines', 'Candles & Holders', 'Trays & Bowls', 'Mirrors', 'Wall Décor'] },
  { name: 'Artificial Plants', intro: 'Lifelike, no-maintenance greens — from tabletop succulents to statement floor plants.', children: ['Floor Plants', 'Table Plants', 'Succulents', 'Flowers & Bunches'] },
  { name: 'Hanging Grasses & Creepers', intro: 'Trailing grasses, creepers and vines for balconies, shelves, ceilings and walls.', children: ['Hanging Grasses', 'Creepers & Vines', 'Vertical Garden Panels'] },
  { name: 'Cushions & Throws', intro: 'Cushion covers, fillers and throws in textures and colours that layer beautifully.', children: ['Cushion Covers', 'Cushion Fillers', 'Throws & Blankets'] },
  { name: 'Lighting', intro: 'Table lamps, pendants and fairy lights that set a warm mood.' },
  { name: 'Table & Dining', intro: 'Serveware, table linen and dining accents for everyday and festive tables.' },
  { name: 'Gifting', intro: 'Thoughtful, ready-to-gift décor for housewarmings, weddings and festivals.' },
];

/** 50 Indian metro & major cities. Pages start HIDDEN until they have unique local content. */
export const CITIES: [string, string][] = [
  ['Mumbai', 'Maharashtra'], ['Delhi', 'Delhi'], ['Bengaluru', 'Karnataka'], ['Hyderabad', 'Telangana'], ['Chennai', 'Tamil Nadu'],
  ['Kolkata', 'West Bengal'], ['Pune', 'Maharashtra'], ['Ahmedabad', 'Gujarat'], ['Jaipur', 'Rajasthan'], ['Surat', 'Gujarat'],
  ['Lucknow', 'Uttar Pradesh'], ['Kanpur', 'Uttar Pradesh'], ['Nagpur', 'Maharashtra'], ['Indore', 'Madhya Pradesh'], ['Thane', 'Maharashtra'],
  ['Bhopal', 'Madhya Pradesh'], ['Visakhapatnam', 'Andhra Pradesh'], ['Patna', 'Bihar'], ['Vadodara', 'Gujarat'], ['Ghaziabad', 'Uttar Pradesh'],
  ['Ludhiana', 'Punjab'], ['Agra', 'Uttar Pradesh'], ['Nashik', 'Maharashtra'], ['Faridabad', 'Haryana'], ['Meerut', 'Uttar Pradesh'],
  ['Rajkot', 'Gujarat'], ['Varanasi', 'Uttar Pradesh'], ['Srinagar', 'Jammu and Kashmir'], ['Aurangabad', 'Maharashtra'], ['Amritsar', 'Punjab'],
  ['Navi Mumbai', 'Maharashtra'], ['Prayagraj', 'Uttar Pradesh'], ['Ranchi', 'Jharkhand'], ['Coimbatore', 'Tamil Nadu'], ['Jabalpur', 'Madhya Pradesh'],
  ['Gwalior', 'Madhya Pradesh'], ['Vijayawada', 'Andhra Pradesh'], ['Jodhpur', 'Rajasthan'], ['Madurai', 'Tamil Nadu'], ['Raipur', 'Chhattisgarh'],
  ['Kota', 'Rajasthan'], ['Chandigarh', 'Chandigarh'], ['Guwahati', 'Assam'], ['Mysuru', 'Karnataka'], ['Bhubaneswar', 'Odisha'],
  ['Thiruvananthapuram', 'Kerala'], ['Kochi', 'Kerala'], ['Dehradun', 'Uttarakhand'], ['Noida', 'Uttar Pradesh'], ['Gurugram', 'Haryana'],
];

