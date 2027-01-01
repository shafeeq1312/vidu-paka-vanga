// All 38 Tamil Nadu Districts with real coordinates and realistic Rent & Sale sample properties.
// Uses verified architectural photography & authentic nearby landmark names.
import { EXTRA_LOCAL_AREAS } from './extraAreasData.js';

// All 15 verified HTTP-200 architectural & interior photos
const EXTERIOR_VILLA_PHOTOS = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
];

const LIVING_PHOTOS = [
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1615873968403-89e068629265?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1616137466211-f939a420be84?auto=format&fit=crop&w=1400&q=80',
];

const BEDROOM_PHOTOS = [
  'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1400&q=80',
];

const KITCHEN_DINING_PHOTOS = [
  'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1400&q=80',
];

const THEME_COLORS = ['#9c7a54', '#3f615b', '#7c533e', '#4c5b6e', '#6f6448'];

// Verified 2:1 Equirectangular 360° Sample Panoramas (full 360-degree sphere)
const TRUE_360_SAMPLES = [
  'https://pannellum.org/images/bma-0.jpg',
  'https://pannellum.org/images/bma-1.jpg',
  'https://cdn.jsdelivr.net/gh/mrdoob/three.js@dev/examples/textures/2294472375_24a3b8ef46_o.jpg',
];

export const TAMIL_NADU_DISTRICTS = [
  { name: 'Dindigul', lat: 10.3673, lng: 77.9803, areas: ['Nagal Nagar', 'Begambur', 'Palani Road', 'Palani', 'Kodaikanal', 'Oddanchatram', 'Batlagundu', 'Nilakottai', 'Vedasandur', 'Natham', 'Athoor', 'Chinnalapatti'] },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, areas: ['Anna Nagar', 'Adyar', 'Velachery', 'T Nagar', 'Mylapore', 'OMR Sholinganallur', 'Porur', 'Guindy', 'Nungambakkam', 'Perambur', 'Thiruvanmiyur', 'Ambattur'] },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, areas: ['RS Puram', 'Race Course', 'Peelamedu', 'Gandhipuram', 'Saibaba Colony', 'Saravanampatti', 'Pollachi', 'Mettupalayam', 'Singanallur', 'Vadavalli', 'Sulur'] },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198, areas: ['KK Nagar', 'Anna Nagar', 'Bypass Road', 'SS Colony', 'Thirunagar', 'Mattuthavani', 'Melur', 'Thirumangalam', 'Usilampatti', 'Avaniyapuram', 'Vilangudi'] },
  { name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047, areas: ['Thillai Nagar', 'KK Nagar', 'Srirangam', 'Cantonment', 'Woraiyur', 'Thiruverumbur', 'Manapparai', 'Lalgudi', 'Musiri', 'Samayapuram'] },
  { name: 'Salem', lat: 11.6643, lng: 78.1460, areas: ['Fairlands', 'Hasthampatti', 'Alagapuram', 'Five Roads', 'Ammapet', 'Attur', 'Mettur', 'Omalur', 'Sankari', 'Yercaud'] },
  { name: 'Tirunelveli', lat: 8.7139, lng: 77.7567, areas: ['Palayamkottai', 'Vannarpettai', 'High Ground', 'Melapalayam', 'Tirunelveli Town', 'Ambasamudram', 'Nanguneri', 'Valliyoor', 'Cheranmahadevi'] },
  { name: 'Erode', lat: 11.3410, lng: 77.7172, areas: ['Perundurai Road', 'Sampath Nagar', 'Thindal', 'Veerappanchatram', 'Gobichettipalayam', 'Bhavani', 'Sathyamangalam', 'Modakurichi', 'Kodumudi'] },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325, areas: ['Katpadi', 'Gandhi Nagar', 'Sathuvachari', 'Bagayam', 'Thorapadi', 'Gudiyatham', 'Pernambut', 'Anaicut'] },
  { name: 'Thanjavur', lat: 10.7870, lng: 79.1378, areas: ['Medical College Road', 'New Bus Stand', 'Membalam', 'Yagappa Nagar', 'Kumbakonam', 'Pattukkottai', 'Papanasam', 'Orathanadu', 'Thiruvaiyaru'] },
  { name: 'Tiruppur', lat: 11.1085, lng: 77.3411, areas: ['Avinashi Road', 'Palladam Road', 'PN Road', 'Kangeyam Road', 'Dharapuram', 'Udumalpet', 'Avinashi', 'Palladam', 'Veerapandi'] },
  { name: 'Thoothukudi', lat: 8.7642, lng: 78.1348, areas: ['Bryant Nagar', 'Millerpuram', 'Palayamkottai Road', 'Kovilpatti', 'Tiruchendur', 'Srivaikuntam', 'Ettayapuram', 'Kayalpattinam'] },
  { name: 'Kanyakumari', lat: 8.0883, lng: 77.5385, areas: ['Nagercoil', 'Vadasery', 'Kottar', 'Marthandam', 'Colachel', 'Padmanabhapuram', 'Kuzhithurai', 'Kanyakumari Town', 'Suchindram'] },
  { name: 'Kanchipuram', lat: 12.8342, lng: 79.7036, areas: ['Ennaikaran', 'Orikkai', 'Pillaiyarpalayam', 'Sriperumbudur', 'Walajabad', 'Uthiramerur', 'Kundrathur', 'Sunguvarchatram'] },
  { name: 'Chengalpattu', lat: 12.6819, lng: 79.9888, areas: ['GST Road', 'Mahindra World City', 'Guduvanchery', 'Tambaram', 'Chromepet', 'Pallavaram', 'Kelambakkam', 'Mahabalipuram', 'Madurantakam'] },
  { name: 'Krishnagiri', lat: 12.5186, lng: 78.2137, areas: ['Hosur', 'Rayakottai Road', 'New Housing Board', 'Mathigiri', 'Denkanikottai', 'Pochampalli', 'Uthangarai', 'Kaveripattinam'] },
  { name: 'Karur', lat: 10.9601, lng: 78.0766, areas: ['Thanthonimalai', 'Vengamedu', 'Kovai Road', 'Gandhigramam', 'Kulithalai', 'Aravakurichi', 'Krishnarayapuram', 'Pugalur'] },
  { name: 'Namakkal', lat: 11.2189, lng: 78.1674, areas: ['Salem Road', 'Paramathi Road', 'Thillaipuram', 'Rasipuram', 'Tiruchengode', 'Komarapalayam', 'Paramathi Velur', 'Kolli Hills'] },
  { name: 'Virudhunagar', lat: 9.5680, lng: 77.9624, areas: ['Sivakasi', 'Katchery Road', 'Nehru Nagar', 'Rajapalayam', 'Srivilliputhur', 'Aruppukkottai', 'Sattur', 'Kariapatti'] },
  { name: 'Sivaganga', lat: 9.8433, lng: 78.4809, areas: ['Karaikudi', 'Aranmanai', 'Collectorate Road', 'Devakottai', 'Manamadurai', 'Tiruppuvanam', 'Ilayangudi', 'Singampunari'] },
  { name: 'Ramanathapuram', lat: 9.3639, lng: 78.8395, areas: ['Bharathi Nagar', 'Kenikkarai', 'Rameswaram', 'Paramakudi', 'Mudukulathur', 'Kilakarai', 'Kamuthi', 'Mandapam'] },
  { name: 'Pudukkottai', lat: 10.3833, lng: 78.8001, areas: ['Machuvadi', 'Santhanathapuram', 'Thirugokarnam', 'Aranthangi', 'Alangudi', 'Keeranur', 'Illuppur', 'Ponnamaravathi'] },
  { name: 'Nagapattinam', lat: 10.7672, lng: 79.8449, areas: ['Velankanni', 'Kadambadi', 'Public Office Road', 'Vedaranyam', 'Kilvelur', 'Thirukkuvalai', 'Nagore'] },
  { name: 'Cuddalore', lat: 11.7480, lng: 79.7714, areas: ['Manjakuppam', 'Semmandalam', 'Kondur', 'Chidambaram', 'Neyveli', 'Panruti', 'Virudhachalam', 'Kurinjipadi'] },
  { name: 'Villupuram', lat: 11.9401, lng: 79.4861, areas: ['KK Road', 'Nehruji Road', 'Valudhareddy', 'Tindivanam', 'Gingee', 'Vikravandi', 'Marakkanam', 'Vanur'] },
  { name: 'Dharmapuri', lat: 12.1211, lng: 78.1582, areas: ['Bharathipuram', 'Salem Main Road', 'Annasagaram', 'Harur', 'Palacode', 'Pennagaram', 'Pappireddipatti', 'Hogenakkal'] },
  { name: 'Theni', lat: 10.0104, lng: 77.4768, areas: ['Allinagaram', 'Palanichettipatti', 'Periyakulam', 'Bodinayakanur', 'Cumbum', 'Uthamapalayam', 'Chinnamanur', 'Andipatti'] },
  { name: 'Nilgiris', lat: 11.4102, lng: 76.6950, areas: ['Ooty Charring Cross', 'Coonoor', 'Lovedale', 'Kotagiri', 'Gudalur', 'Wellington', 'Aruvankadu', 'Ketti'] },
  { name: 'Tiruvannamalai', lat: 12.2253, lng: 79.0747, areas: ['Vengikkal', 'Girivalam Path', 'Polur', 'Arani', 'Cheyyar', 'Vandavasi', 'Chengam', 'Kilpennathur'] },
  { name: 'Ranipet', lat: 12.9275, lng: 79.3330, areas: ['Arcot', 'Walajapet', 'SIPCO Phase II', 'Arakkonam', 'Sholinghur', 'Kalavai', 'Melvisharam'] },
  { name: 'Tirupattur', lat: 12.4950, lng: 78.5678, areas: ['Vaniyambadi', 'Ambur', 'Krishnagiri Main Road', 'Housing Board', 'Natrampalli', 'Jolarpettai', 'Yelagiri'] },
  { name: 'Kallakurichi', lat: 11.7384, lng: 78.9639, areas: ['Salem Main Road', 'Durugam Road', 'Katchery Road', 'Ulundurpet', 'Sankarapuram', 'Tirukoilur', 'Chinnasalem'] },
  { name: 'Mayiladuthurai', lat: 11.1018, lng: 79.6524, areas: ['Koranad', 'Sirkazhi', 'Town Hall', 'Kuthalam', 'Tharangambadi', 'Poompuhar', 'Sembanarkoil'] },
  { name: 'Tenkasi', lat: 8.9590, lng: 77.3152, areas: ['Courtallam', 'Shencottai', 'Melagaram', 'Sankarankovil', 'Kadayanallur', 'Alangulam', 'Veerakeralampudur'] },
  { name: 'Ariyalur', lat: 11.1401, lng: 79.0786, areas: ['Jayankondam', 'Sendurai', 'Anna Nagar', 'Udayarpalayam', 'T. Palur', 'Andimadam'] },
  { name: 'Perambalur', lat: 11.2342, lng: 78.8807, areas: ['Four Road Junction', 'Thuraimangalam', 'New Bus Stand', 'Kunnam', 'Veppanthattai', 'Alathur'] },
  { name: 'Tiruvarur', lat: 10.7661, lng: 79.6344, areas: ['Mannargudi', 'Vijayapuram', 'South Street', 'Thiruthuraipoondi', 'Nannilam', 'Needamangalam', 'Koothanallur'] },
  { name: 'Tiruvallur', lat: 13.1438, lng: 79.9089, areas: ['Avadi', 'Poonamallee', 'Kakkalur', 'Tiruttani', 'Ponneri', 'Gummidipoondi', 'Red Hills', 'Thiruvallur Town'] },
];

export function buildTamilNaduProperties() {
  const list = [];

  TAMIL_NADU_DISTRICTS.forEach((d, idx) => {
    const slug = d.name.toLowerCase().replace(/\s+/g, '-');

    d.areas.forEach((areaName, areaIdx) => {
      const areaSlug = areaName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const seed = idx * 13 + areaIdx;

      // Deterministic geographic spread across localities inside each district
      const angle = (areaIdx * 2.39996) % (Math.PI * 2);
      const ring = 0.004 + (areaIdx % 5) * 0.011;
      const baseLat = d.lat + Math.sin(angle) * ring;
      const baseLng = d.lng + Math.cos(angle) * ring;

      const ext1 = EXTERIOR_VILLA_PHOTOS[seed % EXTERIOR_VILLA_PHOTOS.length];
      const ext2 = EXTERIOR_VILLA_PHOTOS[(seed + 1) % EXTERIOR_VILLA_PHOTOS.length];
      const ext3 = EXTERIOR_VILLA_PHOTOS[(seed + 2) % EXTERIOR_VILLA_PHOTOS.length];

      const liv1 = LIVING_PHOTOS[seed % LIVING_PHOTOS.length];
      const liv2 = LIVING_PHOTOS[(seed + 2) % LIVING_PHOTOS.length];
      const liv3 = LIVING_PHOTOS[(seed + 4) % LIVING_PHOTOS.length];

      const bed1 = BEDROOM_PHOTOS[seed % BEDROOM_PHOTOS.length];
      const bed2 = BEDROOM_PHOTOS[(seed + 1) % BEDROOM_PHOTOS.length];

      const kit1 = KITCHEN_DINING_PHOTOS[seed % KITCHEN_DINING_PHOTOS.length];
      const kit2 = KITCHEN_DINING_PHOTOS[(seed + 1) % KITCHEN_DINING_PHOTOS.length];
      const kit3 = KITCHEN_DINING_PHOTOS[(seed + 2) % KITCHEN_DINING_PHOTOS.length];
      const kit4 = KITCHEN_DINING_PHOTOS[(seed + 3) % KITCHEN_DINING_PHOTOS.length];

      // 1. Courtyard Villa (Sale)
      const sale1Lakhs = 54 + ((seed % 8) * 11);
      const sale1Sqft = 1550 + ((seed % 6) * 120);
      list.push({
        id: `tn-${slug}-${areaSlug}-sale-1`,
        name: `${areaName} Courtyard Villa`,
        district: d.name,
        area: areaName,
        location: `${areaName}, ${d.name}, Tamil Nadu`,
        listingType: 'sale',
        architectureStyle: 'courtyard-villa',
        themeColor: THEME_COLORS[seed % THEME_COLORS.length],
        type: '3 BHK Independent Courtyard Villa',
        priceLabel: `₹${sale1Lakhs} Lakhs`,
        priceInLakhs: sale1Lakhs,
        rentMonthly: 0,
        bedrooms: 3,
        bathrooms: 3,
        areaSqft: `${sale1Sqft} sq.ft`,
        areaSqftNum: sale1Sqft,
        furnishing: 'Semi-Furnished',
        facing: seed % 2 === 0 ? 'East Facing' : 'North Facing',
        parking: '2 Covered Car Parking',
        highlights: ['Vastu Compliant', 'Modular Kitchen', 'Courtyard Deck', 'Solar Ready'],
        description: `Spacious 3 BHK independent courtyard villa located in ${areaName}, ${d.name}. Features sunlit living areas, landscaped deck, and quick access to transit.`,
        latitude: Number((baseLat + 0.002).toFixed(5)),
        longitude: Number((baseLng + 0.002).toFixed(5)),
        photos: [ext1, liv1, bed1, kit1],
        panoramas: [
          { roomName: 'Full 360° Sphere Sample', imageUrl: TRUE_360_SAMPLES[seed % TRUE_360_SAMPLES.length] },
          { roomName: 'Living Room', imageUrl: liv1 },
          { roomName: 'Kitchen & Dining', imageUrl: kit1 },
          { roomName: 'Master Bedroom', imageUrl: bed1 },
        ],
        has3dPreview: true,
        has360View: true,
      });

      // 2. Boutique Modern Apartment (Rent)
      const rent1Monthly = (12 + (seed % 7) * 2) * 1000 + 500;
      const rent1Sqft = 1050 + ((seed % 5) * 90);
      list.push({
        id: `tn-${slug}-${areaSlug}-rent-1`,
        name: `${areaName} Sky Residence`,
        district: d.name,
        area: areaName,
        location: `${areaName}, ${d.name}, Tamil Nadu`,
        listingType: 'rent',
        architectureStyle: 'modern-apartment',
        themeColor: THEME_COLORS[(seed + 1) % THEME_COLORS.length],
        type: '2 BHK Boutique Apartment',
        priceLabel: `₹${12 + (seed % 7) * 2},500 / mo`,
        priceInLakhs: 0,
        rentMonthly: rent1Monthly,
        bedrooms: 2,
        bathrooms: 2,
        areaSqft: `${rent1Sqft} sq.ft`,
        areaSqftNum: rent1Sqft,
        furnishing: 'Semi-Furnished',
        facing: 'North Facing',
        parking: '1 Covered Parking',
        highlights: ['Lift & Power Backup', 'Balcony Terrace', '24x7 Security', 'Podium Garden'],
        description: `Bright 2 BHK boutique apartment in ${areaName}, ${d.name} with modern open kitchen, landscaped podium garden, and peaceful neighborhood.`,
        latitude: Number((baseLat - 0.002).toFixed(5)),
        longitude: Number((baseLng + 0.003).toFixed(5)),
        photos: [ext2, liv2, bed2, kit2],
        panoramas: [
          { roomName: 'Full 360° Sphere Sample', imageUrl: TRUE_360_SAMPLES[(seed + 1) % TRUE_360_SAMPLES.length] },
          { roomName: 'Living Room', imageUrl: liv2 },
          { roomName: 'Kitchen & Dining', imageUrl: kit2 },
          { roomName: 'Master Bedroom', imageUrl: bed2 },
        ],
        has3dPreview: true,
        has360View: true,
      });

      // 3. L-Shaped Duplex Garden Home (Alternating Rent / Sale)
      const isThirdRent = seed % 2 !== 0;
      const thirdRentVal = (20 + (seed % 6) * 3) * 1000;
      const thirdSaleLakhs = Math.round((0.95 + (seed % 5) * 0.22) * 100);
      const thirdSqft = isThirdRent ? 1480 + (seed % 3) * 80 : 2250 + (seed % 4) * 110;
      list.push({
        id: `tn-${slug}-${areaSlug}-home-3`,
        name: `${areaName} Duplex Garden Home`,
        district: d.name,
        area: areaName,
        location: `${areaName}, ${d.name}, Tamil Nadu`,
        listingType: isThirdRent ? 'rent' : 'sale',
        architectureStyle: 'duplex-garden',
        themeColor: THEME_COLORS[(seed + 2) % THEME_COLORS.length],
        type: isThirdRent ? '3 BHK Duplex Residence' : '4 BHK Garden Duplex',
        priceLabel: isThirdRent
          ? `₹${20 + (seed % 6) * 3},000 / mo`
          : thirdSaleLakhs >= 100
          ? `₹${(thirdSaleLakhs / 100).toFixed(2)} Cr`
          : `₹${thirdSaleLakhs} Lakhs`,
        priceInLakhs: isThirdRent ? 0 : thirdSaleLakhs,
        rentMonthly: isThirdRent ? thirdRentVal : 0,
        bedrooms: isThirdRent ? 3 : 4,
        bathrooms: isThirdRent ? 3 : 4,
        areaSqft: `${thirdSqft} sq.ft`,
        areaSqftNum: thirdSqft,
        furnishing: 'Fully Furnished',
        facing: 'East Facing',
        parking: '2 Covered Parking',
        highlights: ['Gated Community', 'Private Lawn', 'Sloped Timber Roof', 'CCTV'],
        description: `Distinctive ${isThirdRent ? '3 BHK' : '4 BHK'} duplex garden home in ${areaName}, ${d.name} with sloped architectural roof, warm wood interiors, and lush courtyard.`,
        latitude: Number((baseLat + 0.001).toFixed(5)),
        longitude: Number((baseLng - 0.002).toFixed(5)),
        photos: [ext3, liv3, kit4, kit3],
        panoramas: [
          { roomName: 'Full 360° Sphere Sample', imageUrl: TRUE_360_SAMPLES[(seed + 2) % TRUE_360_SAMPLES.length] },
          { roomName: 'Living Room', imageUrl: liv3 },
          { roomName: 'Kitchen & Dining', imageUrl: kit4 },
          { roomName: 'Master Bedroom', imageUrl: bed1 },
        ],
        has3dPreview: true,
        has360View: true,
      });
    });

    // Guarantee EVERY extra local area across all 38 districts has 1 Sale + 1 Rent home
    const primarySeen = new Set(d.areas.map((a) => a.toLowerCase()));
    const extras = EXTRA_LOCAL_AREAS[d.name] || [];
    extras.forEach((areaName, extraIdx) => {
      const areaLower = areaName.toLowerCase();
      if (primarySeen.has(areaLower)) return;
      primarySeen.add(areaLower);

      const areaSlug = areaLower.replace(/[^a-z0-9]+/g, '-');
      const seed = idx * 31 + extraIdx + 100;
      const angle = ((extraIdx + 7) * 2.39996) % (Math.PI * 2);
      const ring = 0.008 + (extraIdx % 6) * 0.009;
      const baseLat = d.lat + Math.sin(angle) * ring;
      const baseLng = d.lng + Math.cos(angle) * ring;

      const ext1 = EXTERIOR_VILLA_PHOTOS[seed % EXTERIOR_VILLA_PHOTOS.length];
      const ext2 = EXTERIOR_VILLA_PHOTOS[(seed + 1) % EXTERIOR_VILLA_PHOTOS.length];
      const liv1 = LIVING_PHOTOS[seed % LIVING_PHOTOS.length];
      const liv2 = LIVING_PHOTOS[(seed + 2) % LIVING_PHOTOS.length];
      const bed1 = BEDROOM_PHOTOS[seed % BEDROOM_PHOTOS.length];
      const bed2 = BEDROOM_PHOTOS[(seed + 1) % BEDROOM_PHOTOS.length];
      const kit1 = KITCHEN_DINING_PHOTOS[seed % KITCHEN_DINING_PHOTOS.length];
      const kit2 = KITCHEN_DINING_PHOTOS[(seed + 1) % KITCHEN_DINING_PHOTOS.length];

      const saleLakhs = 48 + ((seed % 9) * 9);
      const saleSqft = 1420 + ((seed % 6) * 115);
      list.push({
        id: `tn-${slug}-${areaSlug}-sale-1`,
        name: `${areaName} Modern Villa`,
        district: d.name,
        area: areaName,
        location: `${areaName}, ${d.name}, Tamil Nadu`,
        listingType: 'sale',
        architectureStyle: seed % 2 === 0 ? 'courtyard-villa' : 'duplex-garden',
        themeColor: THEME_COLORS[seed % THEME_COLORS.length],
        type: '3 BHK Independent Villa',
        priceLabel: saleLakhs >= 100 ? `₹${(saleLakhs / 100).toFixed(2)} Cr` : `₹${saleLakhs} Lakhs`,
        priceInLakhs: saleLakhs,
        rentMonthly: 0,
        bedrooms: 3,
        bathrooms: 3,
        areaSqft: `${saleSqft} sq.ft`,
        areaSqftNum: saleSqft,
        furnishing: seed % 2 === 0 ? 'Semi-Furnished' : 'Fully Furnished',
        facing: seed % 2 === 0 ? 'East Facing' : 'North Facing',
        parking: '2 Covered Car Parking',
        highlights: ['Vastu Compliant', 'Modular Kitchen', '24x7 Water', 'Solar Ready'],
        description: `Well-planned 3 BHK independent villa for sale in ${areaName}, ${d.name} with bright interiors, covered parking, and quick access to schools and transit.`,
        latitude: Number((baseLat + 0.0018).toFixed(5)),
        longitude: Number((baseLng + 0.0018).toFixed(5)),
        photos: [ext1, liv1, bed1, kit1],
        panoramas: [
          { roomName: 'Full 360° Sphere Sample', imageUrl: TRUE_360_SAMPLES[seed % TRUE_360_SAMPLES.length] },
          { roomName: 'Living Room', imageUrl: liv1 },
          { roomName: 'Kitchen & Dining', imageUrl: kit1 },
          { roomName: 'Master Bedroom', imageUrl: bed1 },
        ],
        has3dPreview: true,
        has360View: true,
      });

      const rentMonthly = (11 + (seed % 7) * 2) * 1000 + 500;
      const rentSqft = 980 + ((seed % 5) * 95);
      list.push({
        id: `tn-${slug}-${areaSlug}-rent-1`,
        name: `${areaName} Residency`,
        district: d.name,
        area: areaName,
        location: `${areaName}, ${d.name}, Tamil Nadu`,
        listingType: 'rent',
        architectureStyle: 'modern-apartment',
        themeColor: THEME_COLORS[(seed + 1) % THEME_COLORS.length],
        type: '2 BHK Family Apartment',
        priceLabel: `₹${11 + (seed % 7) * 2},500 / mo`,
        priceInLakhs: 0,
        rentMonthly,
        bedrooms: 2,
        bathrooms: 2,
        areaSqft: `${rentSqft} sq.ft`,
        areaSqftNum: rentSqft,
        furnishing: seed % 3 === 0 ? 'Fully Furnished' : 'Semi-Furnished',
        facing: 'North Facing',
        parking: '1 Covered Parking',
        highlights: ['Power Backup', 'Balcony View', '24x7 Security', 'Family Friendly'],
        description: `Comfortable 2 BHK rental home in ${areaName}, ${d.name} close to markets, banks, hospitals, and daily bus stops.`,
        latitude: Number((baseLat - 0.0016).toFixed(5)),
        longitude: Number((baseLng + 0.0022).toFixed(5)),
        photos: [ext2, liv2, bed2, kit2],
        panoramas: [
          { roomName: 'Full 360° Sphere Sample', imageUrl: TRUE_360_SAMPLES[(seed + 1) % TRUE_360_SAMPLES.length] },
          { roomName: 'Living Room', imageUrl: liv2 },
          { roomName: 'Kitchen & Dining', imageUrl: kit2 },
          { roomName: 'Master Bedroom', imageUrl: bed2 },
        ],
        has3dPreview: true,
        has360View: true,
      });
    });
  });

  return list;
}

export const TAMIL_NADU_PROPERTIES = buildTamilNaduProperties();
