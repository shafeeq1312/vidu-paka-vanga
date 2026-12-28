// Temporary development mock data used ONLY until Member 1 (Auth) and Member 2/3 (Properties)
// are integrated. Do NOT add property CRUD, property search, or a Property Mongoose model here.

export const MOCK_USERS = [
  {
    id: 'user-demo-buyer',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    role: 'buyer',
    label: 'Buyer (Aarav Sharma)',
  },
  {
    id: 'owner-demo-1',
    name: 'Priya Menon',
    email: 'priya.menon@estate360.demo',
    phone: '+91 98201 11223',
    role: 'owner',
    label: 'Owner (Priya Menon)',
  },
];

export const MOCK_PROPERTIES = [
  {
    id: 'prop-101',
    name: 'The Ivory Courtyard Residence',
    location: 'Indiranagar, Bengaluru',
    type: '4 BHK Luxury Villa',
    priceLabel: '₹4.2 Cr',
    ownerId: 'owner-demo-1',
    ownerName: 'Priya Menon',
    ownerEmail: 'priya.menon@estate360.demo',
    ownerPhone: '+91 98201 11223',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'prop-102',
    name: 'Serene Horizon Penthouse',
    location: 'Bandra West, Mumbai',
    type: '3 BHK Sky Residence',
    priceLabel: '₹1.85 L / mo',
    ownerId: 'owner-demo-1',
    ownerName: 'Priya Menon',
    ownerEmail: 'priya.menon@estate360.demo',
    ownerPhone: '+91 98201 11223',
    image:
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'prop-103',
    name: 'Alder & Linen Garden Home',
    location: 'Jubilee Hills, Hyderabad',
    type: '3 BHK Contemporary Flat',
    priceLabel: '₹2.6 Cr',
    ownerId: 'owner-demo-1',
    ownerName: 'Priya Menon',
    ownerEmail: 'priya.menon@estate360.demo',
    ownerPhone: '+91 98201 11223',
    image:
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
  },
];

export function findMockPropertyById(propertyId) {
  return MOCK_PROPERTIES.find((p) => p.id === propertyId) || null;
}

// Curated demo results returned ONLY when Demo Mode is explicitly active
// (e.g., when no live AI image API key is configured).
export const DEMO_STYLE_IMAGES = {
  'Modern Luxury':
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85',
  Minimalist:
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85',
  Scandinavian:
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=85',
  'Traditional Indian':
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
  Contemporary:
    'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1400&q=85',
  Bohemian:
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=85',
  Industrial:
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=85',
  Japandi:
    'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1400&q=85',
};

export const DEMO_ROOM_IMAGES = {
  'Living Room':
    'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=85',
  Bedroom:
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=85',
  Kitchen:
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=85',
  'Dining Room':
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=85',
  Bathroom:
    'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1400&q=85',
  'Home Office':
    'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1400&q=85',
};
