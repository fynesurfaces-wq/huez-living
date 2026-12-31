import type { Ctx } from './static-faqs';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export interface SeedPage { title: string; slug: string; intro: string; body: string; isPublished: boolean }

/**
 * About, shipping and returns are built only from your Settings and are published.
 * Privacy and Terms are legal documents: they are created as DRAFTS with [bracketed]
 * gaps (legal name, grievance officer, address) that you must complete before publishing.
 */
export function seedPages(c: Ctx & { legalName?: string; address?: string }): SeedPage[] {
  const legal = c.legalName || '[Registered business name]';
  const addr = c.address || '[Registered address]';
  const mail = c.email || '[support email]';
  return [
    {
      title: 'Shipping Policy', slug: 'shipping-policy', isPublished: true,
      intro: `How ${c.store} ships orders across India — costs, timelines and tracking.`,
      body: `<h2>Where we ship</h2><p>We deliver to serviceable pincodes across India. Enter your pincode on any product page or at checkout to confirm delivery to your address.</p>
<h2>Shipping charges</h2><p>${c.freeAbove ? `Shipping is free on orders of ${inr(c.freeAbove)} or more (after discounts).${c.flat ? ` Orders below that pay a flat ${inr(c.flat)}.` : ''}` : c.flat ? `A flat ${inr(c.flat)} is charged per order.` : 'Shipping is free on all orders.'}</p>
${c.cod ? `<h2>Cash on delivery</h2><p>Cash on delivery is available where our courier partner serves your pincode${c.codMax ? `, on orders up to ${inr(c.codMax)}` : ''}.${c.codFee ? ` A handling fee of ${inr(c.codFee)} applies to COD orders.` : ''}</p>` : ''}
<h2>Dispatch and delivery time</h2><p>Orders are packed and handed to our courier partner after confirmation. Estimated delivery times for your pincode are shown before you pay; actual times can vary during festivals, bad weather or other disruptions.</p>
<h2>Tracking</h2><p>When your order ships, we email the courier name, tracking number and a live tracking link. You can also check status any time on the <a href="/track-order">Track Order</a> page.</p>
<h2>Damaged or missing parcels</h2><p>If your parcel arrives damaged or tracking shows delivered but you haven't received it, contact us within 48 hours at ${mail} with your order number and photos, and we'll resolve it.</p>`,
    },
    {
      title: 'Returns & Refunds', slug: 'returns-policy', isPublished: true,
      intro: `Our return and refund policy for orders placed with ${c.store}.`,
      body: `<h2>Returns</h2><p>${c.returnDays ? `You can request a return within ${c.returnDays} days of delivery.` : 'If an item arrives damaged or incorrect, contact us within 48 hours of delivery.'} Items must be unused, in their original condition and packaging. Cushion fillers and other hygiene items may not be returnable once opened.</p>
<h2>Damaged or incorrect items</h2><p>Please share photos of the item and the packaging within 48 hours of delivery. We will arrange a replacement or a full refund, including shipping.</p>
<h2>How to request a return</h2><p>Write to ${mail} or use the <a href="/contact">contact page</a> with your order number, the item and the reason. We'll confirm the next steps for pickup or drop-off.</p>
<h2>Refunds</h2><p>Once the returned item is received and checked, we refund prepaid orders to the original payment method through Cashfree. Cash on delivery orders are refunded by bank transfer or UPI. Banks usually take 5–7 working days to show the refund.</p>
<h2>Cancellations</h2><p>You can cancel an order any time before it ships by contacting us; prepaid orders are refunded in full.</p>`,
    },
    {
      title: 'Privacy Policy', slug: 'privacy-policy', isPublished: false,
      intro: `How ${legal} collects, uses and protects your personal data.`,
      body: `<p><em>Draft — complete the bracketed details and review with a legal professional before publishing.</em></p>
<h2>Who we are</h2><p>This website is operated by ${legal}, ${addr} ("we", "us"). For privacy questions, contact ${mail}.</p>
<h2>Data we collect</h2><ul><li>Order details: name, email, mobile number, delivery address and items purchased.</li><li>Messages you send through our forms.</li><li>Technical data such as IP address and browser type, used for security and fraud prevention.</li></ul><p>We do <strong>not</strong> collect or store card, UPI or bank details — payments are processed by Cashfree Payments.</p>
<h2>How we use it</h2><p>To process and deliver orders, provide support, prevent fraud, meet legal and tax obligations, and — only if you opt in — send news and offers.</p>
<h2>Who we share it with</h2><p>Only service providers who help run the store and only what they need: payment processing (Cashfree), shipping (Shiprocket and courier partners), email delivery and hosting. We never sell personal data.</p>
<h2>Retention</h2><p>Order records are kept for as long as tax and accounting laws require. Other data is deleted when no longer needed.</p>
<h2>Your rights</h2><p>Under the Digital Personal Data Protection Act, 2023 you may request access, correction or erasure of your personal data and withdraw consent for marketing at any time by writing to ${mail}.</p>
<h2>Grievance Officer</h2><p>[Name], [Designation], ${addr}, [email], [phone]. We acknowledge grievances within 48 hours and resolve them within the time required by law.</p>
<h2>Security</h2><p>We use HTTPS encryption, access controls and monitoring to protect your data.</p>
<h2>Changes</h2><p>We may update this policy; the "last updated" date shows the latest version.</p>`,
    },
    {
      title: 'Terms of Service', slug: 'terms', isPublished: false,
      intro: `The terms that apply when you use this website and buy from ${legal}.`,
      body: `<p><em>Draft — complete the bracketed details and review with a legal professional before publishing.</em></p>
<h2>About these terms</h2><p>This website is operated by ${legal}, ${addr}. By placing an order you agree to these terms and to our <a href="/shipping-policy">Shipping</a>, <a href="/returns-policy">Returns</a> and <a href="/privacy-policy">Privacy</a> policies.</p>
<h2>Orders</h2><p>An order is confirmed when online payment succeeds or, for cash on delivery, when we accept it. We may cancel an order if an item is unavailable, a pricing error occurs or we suspect fraud; any payment is then refunded in full.</p>
<h2>Prices and payment</h2><p>Prices are in Indian Rupees and include GST. Payments are processed securely by Cashfree Payments.</p>
<h2>Products</h2><p>We describe and photograph products as accurately as possible; slight variations in colour and texture are natural, especially in handmade items.</p>
<h2>Delivery, returns and refunds</h2><p>Covered in our Shipping and Returns policies.</p>
<h2>Intellectual property</h2><p>All content on this site belongs to ${legal} and may not be copied without written permission.</p>
<h2>Liability</h2><p>To the extent permitted by law, our liability for any order is limited to the amount paid for it.</p>
<h2>Grievances and governing law</h2><p>Contact our Grievance Officer: [Name], [email], [phone]. These terms are governed by the laws of India, with courts at [City] having jurisdiction.</p>`,
    },
  ];
}
