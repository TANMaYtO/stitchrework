/* Sample data for the Workroom prototype.

   REAL (copied from the live app): the nav and funnel counts, the stage names,
   the field schema, which brand number is live, the two causes of the AI alert,
   and the product (garment) names, which are catalogue items.
   INVENTED: every customer name and phone number, order ids, AWB numbers,
   amounts, e-mail bodies and chat text. No real customer appears here. */

/* ------------------------------------------------------------------ time */
export const TODAY = new Date(2026, 11, 7); // Monday 7 December 2026
const DAY_MS = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const addDays = n => new Date(TODAY.getTime() + n * DAY_MS);
export const fmtDay = n => { const d = addDays(n); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
export const fmtWeekday = n => WEEKDAYS[addDays(n).getDay()];
export const fmtWeekdayDay = n => fmtWeekday(n) + ' ' + fmtDay(n);
export const fmtLongDate = n => { const d = addDays(n); return WEEKDAYS_LONG[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS_LONG[d.getMonth()]; };
export const fmtHeaderDate = n => { const d = addDays(n); return WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
export const money = n => '₹' + Number(n).toLocaleString('en-IN');

/** Urgency groups. The product organises lists by time, not by status. */
export const GROUPS = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'Later this month' },
  { key: 'later', label: 'Next month and later' },
  { key: 'none', label: 'No date set' }
];
export function groupOf(ev) {
  if (ev === null || ev === undefined) return 'none';
  if (ev < 0) return 'overdue';
  if (ev < 7) return 'week';
  const d = addDays(ev);
  return d.getFullYear() === 2026 && d.getMonth() === 11 ? 'month' : 'later';
}
/** late | soon | calm | none */
export function toneOf(ev) {
  if (ev === null || ev === undefined) return 'none';
  if (ev < 0) return 'late';
  if (ev <= 7) return 'soon';
  return 'calm';
}

/* ------------------------------------------------------------ real counts */
export const TOTALS = { leads: 141, gaps: 737, events30: 11 };
export const FUNNEL = { webhook: 4179, signature: 4179, matched: 4179, stored: 4178, total: 4179 };

/* ----------------------------------------------------------------- schema */
export const STAGES = ['New', 'Qualifying', 'Customising', 'Quoted', 'Awaiting payment', 'Won'];
export const ORDER_STAGES = ['Created', 'Spec locked', 'Measurements', 'Production', 'QC approval', 'Ready to ship', 'Dispatched', 'Delivered'];
export const ORDER_PHASES = [
  { label: 'Specification', from: 0, to: 2 },
  { label: 'Production', from: 3, to: 4 },
  { label: 'Shipping', from: 5, to: 7 }
];

function F(key, label, scope, type, stage, level, byStitch = false) {
  return { key, label, scope, type, stage, level, byStitch };
}
/* level: core (always needed) | needed | optional | gate (blocks the next move) */
export const FIELDS = [
  F('budget_from', 'Budget from', 'lead', 'Amount', 0, 'optional'),
  F('budget_to', 'Budget to', 'lead', 'Amount', 0, 'optional'),
  F('city', 'City or state', 'customer', 'Text', 0, 'optional'),
  F('country', 'Country', 'lead', 'Text', 0, 'needed'),
  F('name', 'Customer name', 'customer', 'Text', 0, 'core'),
  F('email', 'Email', 'customer', 'Text', 0, 'optional'),
  F('event_date', 'Event date', 'lead', 'Date', 0, 'needed'),
  F('lead_source', 'Lead source', 'lead', 'Dropdown', 0, 'needed'),
  F('follow_up', 'Next follow-up date', 'lead', 'Date', 0, 'needed'),
  F('notes', 'Notes', 'lead', 'Long text', 0, 'optional'),
  F('occasion', 'Occasion type', 'lead', 'Dropdown', 0, 'optional'),
  F('phone', 'Phone or WhatsApp', 'customer', 'Phone', 0, 'core'),
  F('priority', 'Priority', 'lead', 'Dropdown', 0, 'optional'),
  F('product', 'Product', 'product', 'Text', 0, 'core'),
  F('quantity', 'Quantity', 'product', 'Number', 0, 'optional'),
  F('ref_images', 'Reference images', 'lead', 'Long text', 0, 'optional'),
  F('tags', 'Tags', 'lead', 'Text', 0, 'optional'),
  F('consent', 'WhatsApp consent', 'customer', 'Dropdown', 0, 'needed'),

  F('colour', 'Colour', 'product', 'Text', 1, 'optional'),
  F('customer_type', 'Customer type', 'customer', 'Dropdown', 1, 'needed'),
  F('delivery_deadline', 'Delivery deadline', 'lead', 'Date', 1, 'needed'),
  F('fabric', 'Fabric', 'product', 'Text', 1, 'optional'),
  F('size_category', 'Size category', 'product', 'Dropdown', 1, 'optional'),

  F('add_ons', 'Add-ons', 'product', 'Text', 2, 'optional'),
  F('back_design', 'Back design', 'product', 'Text', 2, 'optional'),
  F('blouse_length', 'Blouse length', 'product', 'Number', 2, 'optional'),
  F('blouse_size', 'Blouse size', 'product', 'Dropdown', 2, 'needed'),
  F('custom_notes', 'Customisation notes', 'product', 'Long text', 2, 'optional'),
  F('design_approval', 'Design approval status', 'product', 'Dropdown', 2, 'needed'),
  F('dupatta_border', 'Dupatta border', 'product', 'Text', 2, 'needed'),
  F('embroidery_colour', 'Embroidery colour', 'product', 'Text', 2, 'needed'),
  F('embroidery_type', 'Embroidery type', 'product', 'Dropdown', 2, 'needed'),
  F('lining_colour', 'Lining colour', 'product', 'Text', 2, 'needed'),
  F('neckline', 'Neckline', 'product', 'Text', 2, 'needed'),
  F('skirt_flare', 'Skirt or lehenga flare', 'product', 'Text', 2, 'optional'),
  F('sleeve_length', 'Sleeve length', 'product', 'Number', 2, 'needed'),
  F('sleeve_style', 'Sleeve style', 'product', 'Dropdown', 2, 'needed'),
  F('surcharge', 'Surcharge', 'product', 'Amount', 2, 'needed'),

  F('armhole', 'Armhole', 'product', 'Number', 3, 'needed'),
  F('bust', 'Bust', 'product', 'Number', 3, 'needed'),
  F('currency', 'Currency', 'lead', 'Dropdown', 3, 'needed'),
  F('delivery_address', 'Delivery address', 'lead', 'Long text', 3, 'needed'),
  F('discount', 'Discount', 'lead', 'Amount', 3, 'optional'),
  F('duty', 'Duty estimate', 'lead', 'Amount', 3, 'needed'),
  F('height', 'Height', 'product', 'Number', 3, 'optional'),
  F('hip', 'Hip', 'product', 'Number', 3, 'needed'),
  F('promised_ship', 'Promised ship date', 'lead', 'Date', 3, 'needed'),
  F('quote_amount', 'Quote amount', 'lead', 'Amount', 3, 'needed'),
  F('quote_status', 'Quote status', 'lead', 'Dropdown', 3, 'needed'),
  F('quote_validity', 'Quote validity', 'lead', 'Date', 3, 'needed'),
  F('shipping_cost', 'Shipping cost', 'lead', 'Amount', 3, 'needed'),
  F('shoulder', 'Shoulder', 'product', 'Number', 3, 'needed'),
  F('waist', 'Waist', 'product', 'Number', 3, 'needed'),

  F('advance_amount', 'Advance amount', 'lead', 'Amount', 4, 'gate', true),
  F('karigar_slot', 'Karigar slot held until', 'lead', 'Date', 4, 'optional'),
  F('link_expiry', 'Link expiry', 'lead', 'Date', 4, 'optional', true),
  F('payment_link_sent', 'Payment link sent', 'lead', 'Yes or no', 4, 'gate', true),
  F('payment_mode', 'Payment mode', 'lead', 'Dropdown', 4, 'needed', true),
  F('payment_received', 'Payment received date', 'lead', 'Date', 4, 'needed', true),
  F('transaction_id', 'Transaction ID', 'lead', 'Text', 4, 'needed', true)
];
export const FIELD = Object.fromEntries(FIELDS.map(f => [f.key, f]));

export const OPTIONS = {
  lead_source: ['Instagram', 'WhatsApp', 'Website', 'Shopify store', 'Referral', 'Walk-in', 'Other'],
  consent: ['Yes', 'No', 'Not asked yet'],
  occasion: ['Wedding', 'Engagement', 'Sangeet', 'Reception', 'Festive', 'Other'],
  priority: ['Low', 'Medium', 'High'],
  customer_type: ['New', 'Repeat', 'Referral', 'Trade or stylist'],
  currency: ['INR', 'USD', 'GBP', 'AED', 'EUR'],
  quote_status: ['Draft', 'Sent', 'Accepted', 'Expired', 'Rejected'],
  size_category: ['Standard', 'Plus', 'Custom'],
  blouse_size: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
  design_approval: ['Not sent', 'Sent', 'Changes requested', 'Approved'],
  embroidery_type: ['Zardozi', 'Chikankari', 'Resham', 'Sequin', 'Mirror work', 'None', 'Other'],
  sleeve_style: ['Cap', 'Elbow', 'Full', 'Sleeveless'],
  payment_mode: ['UPI', 'Bank transfer', 'Card', 'Cash'],
  payment_link_sent: ['Yes', 'No']
};

/** Plausible values for fields that are already filled. */
export const FILLED = {
  country: 'India', event_date: '2026-12-12', lead_source: 'WhatsApp', follow_up: '2026-12-09',
  consent: 'Yes', customer_type: 'New', delivery_deadline: '2026-12-10', city: 'Mumbai',
  email: '', notes: '', occasion: 'Wedding', priority: 'Medium', budget_from: '15,000', budget_to: '25,000',
  currency: 'INR', quote_amount: '17,700', quote_status: 'Sent', quote_validity: '2026-12-14',
  shipping_cost: '900', duty: '0', promised_ship: '2027-01-05', delivery_address: '14 Residency Road, Bengaluru 560025'
};

export const requiredAt = stage => FIELDS.filter(f => f.stage === stage && f.level !== 'optional');

/* ------------------------------------------------------------------ leads */
function L(id, name, phone, stage, ev, garments, miss, extra = {}) {
  const missing = [];
  if (!name) missing.push('name');
  if (!garments.length) missing.push('product');
  if (ev === null && !miss.includes('event_date')) miss = ['event_date', ...miss];
  missing.push(...miss);
  return { id, name, phone, stage, ev, garments, missing, owner: 'A', msgs: 12, ...extra };
}

const G = {
  haseena: 'Boota Haseena Anarkali',
  shawl: 'Zar Velvet Shawl Black',
  kaftan: 'Gulposh Bottle Green Silk Velvet Kaftan',
  chinar: 'Boota Chinar Gota Kaftan',
  ivoryKaftan: 'Boota Ivory Chinar Gota Kaftan',
  jhoom: 'Jhoom Ivory Double Layer Lehenga with Embroidered Blouse and Chaand Dupatta Set of 3',
  khizaan: 'Khizaan Foils Sphire Blue Sharara Set with Moon Shawl Set of 3',
  rasiya: 'Rasiya White V-Neck Anarkali with Palazzo and Foil Block Print Dupatta Set of 3',
  chandni: 'Boota Chandni Kalidar Kurta Farshi with Dupatta Set of 3',
  nur: 'Nur Green Crush Tissue Lehenga with Block Printed Blouse and Dupatta Set of 3',
  sirat: 'Sirat Vol 2 Soft Pink Hand Painted Yoke Anarkali with Chooridar and Dupatta Set of 3',
  ishq: 'Ishq Off White Hand Embroidered Dress Set of 2',
  gulaabo: 'Boota Gulaabo Choga with Hariyali Salwar Set of 2',
  samaah: 'Samaah Brown Block Printed Tiered Anarkali with Chooridar',
  boond: 'Boond 3.0 Red Solid Angrakha Anarkali with Palazzo and Dupatta Set of 3',
  gulzaar: 'Gulzaar Turquoise Embroidered Angrakha Anarkali with Palazzo and Shibori Dupatta Set of 3',
  ombre: 'Ombre Gota Mustard to Green V-Neck Gota Patti Embroidered Anarkali with Palazzo and Dupatta Set of 3',
  boote: 'Boote Ivory Choga with Palazzo Set of 2',
  phillauri: 'Phillauri 2 Green Gota Work Yoke Anarkali with Sharara and Foil Print Dupatta Set of 3',
  rangreza: 'Rangreza 2.0 Bandhani Blue Lehenga with Embroidered Blouse',
  lehenga: 'Lehenga'
};

export const LEADS = [
  /* overdue */
  L('LD-1079', 'Priya Menon', '+91 90000 14230', 0, -1, [G.haseena], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 34 }),
  L('LD-1031', null, '+91 90000 41877', 1, -3, [G.shawl], ['customer_type', 'delivery_deadline'], { msgs: 9 }),
  L('LD-1058', 'Maria Fernanda de Albuquerque Santos', '+351 912 345 678', 3, -2, [G.jhoom, G.khizaan], ['duty', 'shipping_cost', 'bust', 'waist', 'hip'], { msgs: 71 }),
  /* this week */
  L('LD-1074', 'Anaya Kapoor', '+91 90000 83137', 0, 1, [G.rasiya], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 22 }),
  L('LD-1102', 'Kavya Rao', '+91 90000 22814', 2, 2, [G.chandni], ['neckline', 'lining_colour', 'sleeve_length', 'design_approval'], { msgs: 41 }),
  L('LD-1096', 'Meera Sundaram', '+91 90000 55012', 4, 4, [G.nur], ['advance_amount', 'payment_link_sent'], { msgs: 58 }),
  L('LD-1085', 'Tanvi Deshmukh', '+91 90000 80051', 0, 5, [G.haseena], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 64 }),
  L('LD-1119', 'Ishita Bose', '+91 90000 98158', 3, 6, [G.sirat], ['currency', 'quote_validity', 'shipping_cost'], { msgs: 27 }),
  /* later this month */
  L('LD-1116', "Rhea D'Souza", '+44 7700 900116', 1, 10, [G.chinar], ['delivery_deadline'], { msgs: 18 }),
  L('LD-1064', 'Zoya Siddiqui', '+91 90000 83838', 4, 12, [G.jhoom], ['advance_amount'], { msgs: 46 }),
  L('LD-1017', 'Naina Malhotra', '+1 202 555 0117', 0, 13, [G.kaftan], ['country', 'follow_up'], { msgs: 14 }),
  L('LD-1020', null, '+61 400 000 120', 0, 16, [G.ishq], ['country', 'lead_source', 'consent', 'follow_up'], { msgs: 6 }),
  L('LD-1054', 'Aditi Varma', '+91 90000 61248', 2, 17, [G.gulaabo], ['neckline', 'sleeve_style', 'embroidery_type'], { msgs: 33 }),
  L('LD-1090', 'Sanjana Iyer', '+91 90000 30577', 1, 20, [G.samaah], ['customer_type'], { msgs: 12 }),
  L('LD-1066', 'Harleen Kaur', '+91 90000 91471', 3, 23, [G.shawl], ['duty', 'bust', 'waist', 'hip', 'shoulder', 'armhole'], { msgs: 29 }),
  /* next month and later */
  L('LD-1109', 'Pooja Bhatt', '+91 90000 82691', 1, 33, [G.khizaan], ['delivery_deadline', 'customer_type'], { msgs: 8 }),
  L('LD-1120', 'Divya Narang', '+61 400 000 770', 0, 38, [], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 4 }),
  L('LD-1121', 'Simran Gill', '+91 90000 39508', 0, 45, [G.lehenga], ['country', 'follow_up'], { msgs: 7 }),
  L('LD-1099', 'Nisha Reddy', '+91 90000 91313', 2, 52, [G.chandni], ['lining_colour', 'neckline', 'embroidery_colour', 'dupatta_border', 'surcharge'], { msgs: 21 }),
  L('LD-1087', 'Leila Haddad', '+971 50 000 1087', 0, 60, [G.ivoryKaftan], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 11 }),
  L('LD-1092', 'Amelia Hartwell', '+44 7700 900092', 1, 74, [G.nur], ['customer_type', 'delivery_deadline'], { msgs: 15 }),
  /* no date set */
  L('LD-1136', 'Sofia Marchetti', '+39 320 000 1136', 0, null, [G.boond], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 5 }),
  L('LD-1135', 'Noor Al Mansoori', '+971 50 000 1135', 0, null, [G.haseena], ['country', 'lead_source', 'follow_up'], { msgs: 7 }),
  L('LD-1134', null, '+91 90000 53365', 0, null, [], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 2 }),
  L('LD-1133', 'Rukmini Patel', '+91 90000 20529', 0, null, [G.phillauri], ['lead_source', 'follow_up'], { msgs: 6 }),
  L('LD-1131', null, '+91 90000 52030', 0, null, [], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 1 }),
  L('LD-1130', 'Gauri Joshi', '+91 90000 25775', 0, null, [G.gulzaar], ['country', 'lead_source', 'follow_up'], { msgs: 9 }),
  L('LD-1129', 'Esha Banerjee', '+91 90000 25998', 0, null, [G.ombre], ['country', 'follow_up', 'consent'], { msgs: 10 }),
  L('LD-1128', 'Tara Khanna', '+91 90000 27714', 0, null, [G.boote], ['country', 'lead_source'], { msgs: 3 }),
  L('LD-1127', 'Vidya Nair', '+91 90000 92657', 0, null, [G.shawl], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 4 }),
  L('LD-1125', null, '+65 8000 1125', 0, null, [G.samaah], ['country', 'lead_source', 'follow_up'], { msgs: 23 }),
  L('LD-1124', 'Jasmine Walia', '+44 7700 900124', 0, null, [G.samaah], ['country', 'follow_up', 'consent'], { msgs: 8 }),
  L('LD-1118', 'Radhika Sen', '+1 202 555 0118', 0, null, [G.nur], ['country', 'lead_source', 'follow_up'], { msgs: 12 }),
  L('LD-1113', null, '+91 90000 75666', 0, null, [], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 2 }),
  L('LD-1111', 'Mehr Chopra', '+91 90000 63705', 0, null, [G.nur, G.jhoom, G.khizaan], ['country', 'lead_source', 'follow_up'], { msgs: 31 }),
  L('LD-1110', null, '+91 90000 98489', 0, null, [], ['country', 'lead_source', 'follow_up', 'consent'], { msgs: 3 })
];
export const LEAD = Object.fromEntries(LEADS.map(l => [l.id, l]));

/** Everything the ruler meter and the record need to know about a lead. */
export function leadMeter(lead) {
  const req = requiredAt(lead.stage);
  /* Gaps carried over from earlier stages count toward the total. Remember them for this stage,
     or filling one would shrink the total and the ruler would never advance. */
  if (lead._carryStage !== lead.stage) {
    lead._carry = lead.missing.filter(k => FIELD[k] && FIELD[k].stage < lead.stage);
    lead._carryStage = lead.stage;
  }
  const total = req.length + lead._carry.length;
  const blocking = lead.missing.filter(k => FIELD[k] && FIELD[k].level === 'gate');
  const missing = Math.min(lead.missing.length, total);
  return { total, missing, filled: total - missing, blocking: blocking.length, blockingKeys: blocking };
}
export const displayName = l => l.name || l.phone;

/** Leads in urgency order: blocked first, then nearest event, then no date. */
export function byUrgency(list) {
  const key = l => (l.ev === null ? 9999 : l.ev);
  return [...list].sort((a, b) => (leadMeter(b).blocking > 0) - (leadMeter(a).blocking > 0) || key(a) - key(b));
}

/* ------------------------------------------------------------ AI evidence */
export const SUGGESTIONS = {
  'LD-1102': {
    read: '14 of 14 messages', found: 2, absent: 47,
    items: [
      { field: 'quote_amount', value: '₹17,700', quote: 'without dupatta is Rs. 17,700/-', msg: 6 },
      { field: 'currency', value: 'INR', quote: 'without dupatta is Rs. 17,700/-', msg: 6 }
    ]
  },
  'LD-1079': {
    read: '34 of 34 messages', found: 2, absent: 45,
    items: [
      { field: 'country', value: 'India', quote: 'Delhi, pincode 110017', msg: 4 },
      { field: 'consent', value: 'Yes', quote: 'Yes please, send updates on this number', msg: 9 }
    ]
  },
  'LD-1074': {
    read: '22 of 22 messages', found: 1, absent: 46,
    items: [{ field: 'lead_source', value: 'Instagram', quote: 'Saw this on your Instagram story', msg: 1 }]
  }
};

/* ------------------------------------------------------------------ chats */
export const CHATS = [
  { id: 'c1', leadId: 'LD-1102', name: 'Kavya Rao', phone: '+91 90000 22814', count: 41, ago: '3 min', unread: 1, preview: 'Can the neckline be a little deeper?' },
  { id: 'c2', leadId: 'LD-1079', name: 'Priya Menon', phone: '+91 90000 14230', count: 34, ago: '12 min', unread: 0, preview: 'I need it before the 6th, is that possible' },
  { id: 'c3', leadId: null, name: null, phone: '+91 90000 77413', count: 7, ago: '19 min', unread: 3, preview: 'What is the lead time for the kaftan?' },
  { id: 'c4', leadId: 'LD-1096', name: 'Meera Sundaram', phone: '+91 90000 55012', count: 58, ago: '34 min', unread: 0, preview: 'Payment done, sharing the screenshot' },
  { id: 'c5', leadId: null, name: null, phone: '+44 7700 900531', count: 2, ago: '41 min', unread: 1, preview: 'Hi, do you ship to the UK?' },
  { id: 'c6', leadId: 'LD-1085', name: 'Tanvi Deshmukh', phone: '+91 90000 80051', count: 64, ago: '1 h', unread: 0, preview: 'Thank you, will confirm tomorrow' },
  { id: 'c7', leadId: 'LD-1119', name: 'Ishita Bose', phone: '+91 90000 98158', count: 27, ago: '1 h', unread: 0, preview: 'Sending my measurements tonight' },
  { id: 'c8', leadId: null, name: null, phone: '+91 90000 18823', count: 12, ago: '2 h', unread: 0, preview: 'Photos attached' },
  { id: 'c9', leadId: 'LD-1058', name: 'Maria Fernanda de Albuquerque Santos', phone: '+351 912 345 678', count: 71, ago: '2 h', unread: 0, preview: 'Can both outfits ship together to Lisbon?' },
  { id: 'c10', leadId: 'LD-1064', name: 'Zoya Siddiqui', phone: '+91 90000 83838', count: 46, ago: '3 h', unread: 0, preview: 'Will pay the advance on Friday' },
  { id: 'c11', leadId: null, name: null, phone: '+91 90000 40215', count: 5, ago: '3 h', unread: 0, preview: 'Is this available in green?' },
  { id: 'c12', leadId: 'LD-1116', name: "Rhea D'Souza", phone: '+44 7700 900116', count: 18, ago: '4 h', unread: 0, preview: 'Perfect, thanks' },
  { id: 'c13', leadId: 'LD-1054', name: 'Aditi Varma', phone: '+91 90000 61248', count: 33, ago: '5 h', unread: 0, preview: 'Choose the elbow sleeve please' },
  { id: 'c14', leadId: null, name: null, phone: '+971 50 000 7714', count: 9, ago: '6 h', unread: 0, preview: 'Can I visit the studio?' },
  { id: 'c15', leadId: 'LD-1017', name: 'Naina Malhotra', phone: '+1 202 555 0117', count: 14, ago: 'Yesterday', unread: 0, preview: 'Ok let me check with my sister' },
  { id: 'c16', leadId: 'LD-1066', name: 'Harleen Kaur', phone: '+91 90000 91471', count: 29, ago: 'Yesterday', unread: 0, preview: 'Will send the measurements by Sunday' }
];
export const CHAT = Object.fromEntries(CHATS.map(c => [c.id, c]));

export const TRANSCRIPTS = {
  c1: [
    { d: 'Yesterday' },
    { from: 'in', t: 'Hello, I saw the Boota Chandni set on your page.', at: '4:12 pm' },
    { from: 'out', t: 'Hello Kavya, thank you for writing in. It comes as a set of 3: kurta, farshi salwar and dupatta.', at: '4:15 pm' },
    { from: 'in', t: 'How much for the full set? And is it available by the 12th?', at: '4:21 pm' },
    { from: 'out', t: 'The full set is Rs. 22,400, and without dupatta is Rs. 17,700/-. For the 12th we would need to start this week.', at: '4:30 pm' },
    { d: 'Today' },
    { from: 'in', t: 'Let us go with the full set. Can the neckline be a little deeper?', at: '9:40 am' },
    { from: 'out', t: 'Yes, we can do a deeper V. I will note it and send you a sketch to approve.', at: '9:52 am' },
    { from: 'in', t: 'Also please line it in ivory, not white.', at: '10:03 am' },
    { from: 'out', t: 'Noted. Ivory lining, deeper V neckline, full sleeves. Could you share your measurements?', at: '10:05 am' },
    { from: 'in', t: 'Sending tonight.', at: '10:07 am' }
  ],
  c2: [
    { d: 'Yesterday' },
    { from: 'in', t: 'Hi, I love the Haseena anarkali. I am in Delhi, pincode 110017.', at: '6:02 pm' },
    { from: 'out', t: 'Hello Priya, lovely choice. When is the occasion?', at: '6:10 pm' },
    { from: 'in', t: 'My sister\'s engagement on the 6th. I know it is very close.', at: '6:12 pm' },
    { d: 'Today' },
    { from: 'in', t: 'I need it before the 6th, is that possible?', at: '8:15 am' },
    { from: 'out', t: 'Priya, the 6th has passed, so we would need a rush slot. Is the date still the same?', at: '8:40 am' },
    { from: 'in', t: 'Oh no. The function moved to the 14th. Yes please, send updates on this number.', at: '8:44 am' }
  ],
  c3: [
    { d: 'Today' },
    { from: 'in', t: 'Hi, what is the lead time for the Gulposh kaftan?', at: '11:20 am' },
    { from: 'in', t: 'Also do you have it in bottle green in a size M?', at: '11:21 am' },
    { from: 'in', t: 'Hello?', at: '11:38 am' }
  ]
};

/* ----------------------------------------------------------------- orders */
export const ORDERS = [
  { id: 'ORD-0001', customer: 'Anika Bhargava', garment: G.kaftan, stage: 6, ship: -2, total: 24800, advance: 12400, brand: 'Drzyaa', ordered: -19 },
  { id: 'ORD-0002', customer: 'Fatima Rahman', garment: G.chandni, stage: 6, ship: -3, total: 22400, advance: 22400, brand: 'Drzyaa', ordered: -24 },
  { id: 'ORD-0003', customer: 'Ritu Saxena', garment: G.nur, stage: 3, ship: 12, total: 48500, advance: 24250, brand: 'Drzyaa', ordered: -14 },
  { id: 'ORD-0004', customer: 'Yamini Subramanian', garment: G.jhoom, stage: 3, ship: 18, total: 61200, advance: 30600, brand: 'Drzyaa', ordered: -11 },
  { id: 'ORD-0005', customer: 'Carla Ferreira', garment: G.gulaabo, stage: 2, ship: 24, total: 19800, advance: 9900, brand: 'Drzyaa', ordered: -6 },
  { id: 'ORD-0006', customer: 'Devika Anand', garment: G.sirat, stage: 1, ship: 30, total: 33600, advance: 16800, brand: 'Drzyaa', ordered: -3 },
  { id: 'ORD-0007', customer: 'Lakshmi Prabhu', garment: G.rangreza, stage: 0, ship: 41, total: 42000, advance: 0, brand: 'Drzyaa', ordered: -1 },
  { id: 'ORD-0008', customer: 'Sana Mirza', garment: G.ishq, stage: 0, ship: 55, total: 15200, advance: 7600, brand: 'Drzyaa', ordered: 0 }
];
export const ORDER = Object.fromEntries(ORDERS.map(o => [o.id, o]));
export const balanceOf = o => o.total - o.advance;

/* --------------------------------------------------------------- products */
function P(sku, name, category, price, lead, on = true) {
  return { sku, name, category, price, lead, on, brand: 'Drzyaa' };
}
export const PRODUCTS = [
  P('DRZ-0101', G.haseena, 'Anarkali', 14500, 21),
  P('DRZ-0102', G.rasiya, 'Anarkali', 18900, 24),
  P('DRZ-0103', G.sirat, 'Anarkali', 21200, 28),
  P('DRZ-0104', G.samaah, 'Anarkali', 16400, 21),
  P('DRZ-0201', G.jhoom, 'Lehenga', 61200, 42),
  P('DRZ-0202', G.nur, 'Lehenga', 48500, 35),
  P('DRZ-0203', G.rangreza, 'Lehenga', 42000, 35),
  P('DRZ-0301', G.kaftan, 'Kaftan', 24800, 18),
  P('DRZ-0302', G.chinar, 'Kaftan', 17600, 14),
  P('DRZ-0401', G.khizaan, 'Sharara', 39500, 30),
  P('DRZ-0501', G.shawl, 'Shawl', 9800, 10, false),
  P('DRZ-0601', G.gulaabo, 'Choga', 19800, 24)
];
export const CATEGORIES = ['Anarkali', 'Lehenga', 'Kaftan', 'Sharara', 'Shawl', 'Choga', 'Dress set'];

/* ------------------------------------------------------------ dispatches */
export const SHIPMENTS = [
  { order: 'ORD-0001', brand: 'Drzyaa', parcel: '1 of 1', courier: 'Delhivery', awb: 'DLV7720918344', day: 0, time: '11:20 am', status: 'Picked up', late: false },
  { order: 'ORD-0002', brand: 'Drzyaa', parcel: '1 of 2', courier: 'DHL Express', awb: 'DHL5521043377', day: 0, time: '2:05 pm', status: 'In transit', late: true }
];
export const CORRECTIONS = [
  { when: 'Mon 7 Dec, 1:48 pm', order: 'ORD-0001', brand: 'Drzyaa', what: 'Courier changed from Bluedart to Delhivery', why: 'The pincode is not serviced by Bluedart', by: 'Admin' }
];

/* ----------------------------------------------------------------- e-mails */
export const AI_NOTICES = [
  {
    id: 'n1', when: '22 min ago', kind: 'ai', tone: 'error',
    title: 'The AI agent is failing',
    body: "It can't reach its backup model, so no chats were read. An admin needs to update the model setting.",
    raw: 'Groq answered 404: { "error": { "code": 404, "message": "This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite for the latest features and improvements." } }'
  },
  {
    id: 'n2', when: '44 min ago', kind: 'ai', tone: 'warn',
    title: 'The AI agent hit its daily limit',
    body: 'New chats are waiting. It resumes when the limit resets.',
    raw: 'Groq answered 429: {"error":{"message":"Rate limit reached for model `openai/gpt-oss-120b` in organization `org_[hidden]` service tier `on_demand` on tokens per day (TPD): Limit 200000, Used 196842, Requested 3315. Please try again later.","type":"tokens","code":"rate_limit_exceeded"}}'
  },
  {
    id: 'n3', when: '1 h ago', kind: 'ai', tone: 'warn',
    title: 'The AI agent hit its daily limit',
    body: 'New chats are waiting. It resumes when the limit resets.',
    raw: 'Groq answered 429: {"error":{"message":"Rate limit reached for model `openai/gpt-oss-120b` in organization `org_[hidden]` service tier `on_demand` on tokens per day (TPD): Limit 200000, Used 198104, Requested 2870. Please try again later.","type":"tokens","code":"rate_limit_exceeded"}}'
  }
];

export const MAILS = [
  { id: 'm1', when: '22 min ago', to: 'admin@stitch.test', subject: 'Stitch alert: The AI agent is failing', kind: 'Alert ai', about: null, status: 'Sent', notice: 'n1' },
  { id: 'm2', when: '44 min ago', to: 'admin@stitch.test', subject: 'Stitch alert: The AI agent hit its limit', kind: 'Alert ai', about: null, status: 'Sent', notice: 'n2' },
  { id: 'm3', when: '1 h ago', to: 'admin@stitch.test', subject: 'Stitch alert: The AI agent hit its limit', kind: 'Alert ai', about: null, status: 'Sent', notice: 'n3' },
  { id: 'm4', when: '3 h ago', to: 'orders@drzyaa.example', subject: 'Order opened: ORD-0008 for Sana Mirza', kind: 'Order opened', about: 'ORD-0008', status: 'Sent', body: 'A new order was opened for Sana Mirza: Ishq Off White Hand Embroidered Dress Set of 2. Advance received: ₹7,600. Ship by 31 Jan.' },
  { id: 'm5', when: 'Yesterday', to: 'orders@drzyaa.example', subject: 'Payment due: ORD-0005 balance ₹9,900', kind: 'Payment due', about: 'ORD-0005', status: 'Failed', body: 'The balance of ₹9,900 for ORD-0005 is due before dispatch.' },
  { id: 'm6', when: 'Yesterday', to: 'orders@drzyaa.example', subject: 'Dispatch created: ORD-0001', kind: 'Dispatch created', about: 'ORD-0001', status: 'Sent', body: 'ORD-0001 was handed to Delhivery. AWB DLV7720918344.' }
];
export const MAIL_KINDS = ['Order opened', 'Payment due', 'Customisation changed', 'Customisation proposed', 'Customisation approved', 'Customisation signed off', 'Dispatch created', 'Order closed', 'Alert ai'];

/* ------------------------------------------------------------------- live */
export const LIVE_EVENTS = [
  { phone: '+91 90000 99130', text: '452010 pincode', dir: 'in', ago: 'just now', count: 12, status: 'chat' },
  { phone: '+1 202 555 0153', text: 'Send my money back', dir: 'in', ago: '4 min', count: 20, status: 'chat' },
  { phone: '+91 90000 80051', text: 'And we might miss any of the measurements', dir: 'out', ago: '4 min', count: 7, status: 'chat' },
  { phone: '+91 90000 89374', text: "Sure, no worries ma'am", dir: 'out', ago: '9 min', count: 8, status: 'chat' },
  { phone: '+91 90000 74991', text: 'Okay', dir: 'in', ago: '11 min', count: 11, status: 'waiting' },
  { phone: '+91 90000 75888', text: 'Voice note, 0:14', dir: 'in', ago: '13 min', count: 5, status: 'failed' },
  { phone: '+971 50 000 5395', text: 'We make these tassels for many of the outfits, yet will check and get back', dir: 'out', ago: '17 min', count: 11, status: 'chat' },
  { phone: '+91 90000 87969', text: 'Audio', dir: 'out', ago: '17 min', count: 3, status: 'chat' },
  { phone: '+91 90000 96876', text: "No ma'am", dir: 'out', ago: '31 min', count: 5, status: 'chat' },
  { phone: '+65 8000 4310', text: 'Could you share the lead time for the kaftan', dir: 'in', ago: '36 min', count: 23, status: 'waiting' },
  { phone: '+91 90000 95330', text: 'Thank you so much', dir: 'in', ago: '42 min', count: 14, status: 'chat' },
  { phone: '+49 151 0000 1741', text: 'Hello, is this piece available in a larger size', dir: 'in', ago: '51 min', count: 1, status: 'waiting' }
];

/** Deterministic hourly volume, so the chart is the same on every load. */
export function hourlyVolume() {
  let s = 7;
  const next = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const out = [];
  for (let i = 0; i < 24; i++) {
    const hourOfDay = (new Date(TODAY.getTime() + 15 * 3600000).getHours() - 23 + i + 24) % 24;
    const active = hourOfDay >= 9 && hourOfDay <= 21 ? 1 : 0.25;
    out.push(Math.round((6 + next() * 30) * active));
  }
  return { values: out, lostAt: 17 };
}

/* --------------------------------------------------------------- settings */
export const NUMBERS = [
  { number: '+91 90000 30001', name: 'Drzyaa', channel: 'channel-0f3a', status: 'live' },
  { number: '+91 90000 55514', name: 'Delivery updates', channel: '', status: 'off' }
];
export const PEOPLE = [{ name: 'Admin', email: 'admin@stitch.test', role: 'Admin', teams: [] }];

/* ------------------------------------------------------------------ counts */
export function counts(state) {
  return {
    leads: TOTALS.leads,
    gaps: TOTALS.gaps,
    orders: state === 'empty' ? 0 : ORDERS.length
  };
}
export function homeStats(state) {
  const empty = state === 'empty';
  const inProgress = ORDERS.filter(o => o.stage < 7);
  const events = LEADS.filter(l => l.ev !== null && l.ev >= 0 && l.ev <= 30).length;
  return {
    open: TOTALS.leads,
    gaps: TOTALS.gaps,
    blocking: empty ? 0 : LEADS.filter(l => leadMeter(l).blocking > 0).length,
    events: empty ? TOTALS.events30 : events,
    orders: empty ? 0 : inProgress.length,
    balance: empty ? 0 : inProgress.reduce((s, o) => s + balanceOf(o), 0),
    shipped: empty ? 0 : SHIPMENTS.length
  };
}

/** Open leads per stage, scaled from the sample so the counts total the real 141. */
export function stageCounts() {
  const raw = STAGES.slice(0, 5).map((n, i) => LEADS.filter(l => l.stage === i).length);
  const sum = raw.reduce((a, b) => a + b, 0);
  const out = raw.map(r => Math.round((r / sum) * TOTALS.leads));
  out[0] += TOTALS.leads - out.reduce((a, b) => a + b, 0);
  return out;
}
