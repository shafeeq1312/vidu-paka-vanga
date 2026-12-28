export const ROOM_TYPES = [
  {
    id: 'Living Room',
    label: 'Living Room',
    image:
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Bedroom',
    label: 'Bedroom',
    image:
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Kitchen',
    label: 'Kitchen',
    image:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Dining Room',
    label: 'Dining Room',
    image:
      'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Bathroom',
    label: 'Bathroom',
    image:
      'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Home Office',
    label: 'Home Office',
    image:
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80',
  },
];

export const INTERIOR_STYLES = [
  {
    id: 'Modern Luxury',
    name: 'Modern Luxury',
    description: 'Sculptural furniture, warm marble, and understated brass accents.',
    image:
      'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Minimalist',
    name: 'Minimalist',
    description: 'Serene open layouts, clean silhouettes, and soft tonal palettes.',
    image:
      'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Scandinavian',
    name: 'Scandinavian',
    description: 'Light natural wood, airy daylight, and inviting cozy textiles.',
    image:
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Traditional Indian',
    name: 'Traditional Indian',
    description: 'Handcrafted teak wood, warm brass details, and heritage textures.',
    image:
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Contemporary',
    name: 'Contemporary',
    description: 'Current architectural lines balanced with plush, lived-in comfort.',
    image:
      'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Bohemian',
    name: 'Bohemian',
    description: 'Layered woven rugs, indoor greenery, and effortless organic warmth.',
    image:
      'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Industrial',
    name: 'Industrial',
    description: 'Raw architectural finishes paired with leather and matte black steel.',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'Japandi',
    name: 'Japandi',
    description: 'Calm Japanese simplicity blended seamlessly with Nordic warmth.',
    image:
      'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=900&q=80',
  },
];

export const FURNITURE_BY_ROOM = {
  'Living Room': [
    'Sofa',
    'Coffee Table',
    'TV Unit',
    'Curtains',
    'Carpet',
    'Wall Decoration',
    'Floor Lamp',
  ],
  Bedroom: [
    'Bed',
    'Wardrobe',
    'Bedside Table',
    'Dressing Table',
    'Study Table',
    'Lighting',
  ],
  Kitchen: ['Kitchen Cabinets', 'Dining Table', 'Storage', 'Lighting'],
  'Dining Room': [
    'Dining Table',
    'Chairs',
    'Pendant Lighting',
    'Sideboard',
    'Wall Art',
    'Area Rug',
  ],
  Bathroom: [
    'Vanity Unit',
    'Mirror & Lighting',
    'Bathtub',
    'Storage Cabinet',
    'Plants & Decor',
  ],
  'Home Office': [
    'Work Desk',
    'Ergonomic Chair',
    'Bookshelf',
    'Desk Lamp',
    'Wall Decor',
    'Curtains',
  ],
};

export const WALL_COLORS = [
  { id: 'White', label: 'White', hex: '#FAF9F6' },
  { id: 'Beige', label: 'Beige', hex: '#DDD1C0' },
  { id: 'Grey', label: 'Grey', hex: '#CFCBC5' },
  { id: 'Cream', label: 'Cream', hex: '#F3EBDC' },
  { id: 'Light Blue', label: 'Light Blue', hex: '#C8D6DE' },
  { id: 'Custom', label: 'Custom', hex: 'linear-gradient(135deg,#e7dfd3,#b6956e,#8f9ca6)' },
];

export const LIGHTING_OPTIONS = [
  { id: 'Warm', label: 'Warm', hint: 'Golden, cozy ambience' },
  { id: 'Natural', label: 'Natural', hint: 'Soft daylight clarity' },
  { id: 'Bright', label: 'Bright', hint: 'Crisp, open illumination' },
  { id: 'Luxury', label: 'Luxury', hint: 'Layered accent glow' },
];

export const ENQUIRY_TYPES = [
  'I am interested in renting.',
  'I want to purchase.',
  'I need more information.',
  'I want to negotiate the price.',
  'I want to visit the property.',
];

export const MESSAGE_TEMPLATES = {
  'I am interested in renting.':
    'Hello, I am interested in renting this property. Could you please share availability and lease terms?',
  'I want to purchase.':
    'Hello, I am interested in purchasing this property. Could you please provide pricing details and next steps?',
  'I need more information.':
    'Hello, I am interested in this property. Could you please provide more details?',
  'I want to negotiate the price.':
    'Hello, I really like this property and would love to discuss the price and possible terms with you.',
  'I want to visit the property.':
    'Hello, I would like to schedule a visit to view this property in person. Please let me know if the selected slot works.',
};

export const VISIT_TIME_SLOTS = [
  '09:30 AM',
  '11:00 AM',
  '12:30 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
];

export const ALL_STATUSES = [
  'Pending',
  'Viewed',
  'Responded',
  'Accepted',
  'Rejected',
  'Visit Scheduled',
  'Completed',
  'Cancelled',
];

export const DEMO_USERS = [
  {
    id: 'user-demo-buyer',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    role: 'buyer',
    shortLabel: 'Buyer View',
  },
  {
    id: 'owner-demo-1',
    name: 'Priya Menon',
    email: 'priya.menon@estate360.demo',
    phone: '+91 98201 11223',
    role: 'owner',
    shortLabel: 'Owner View',
  },
];

export const FALLBACK_INTERIOR_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';
