require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'JSN Administrator';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before running seed.');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: { name: adminName, passwordHash },
    create: { email: adminEmail, name: adminName, passwordHash }
  });

  await prisma.websiteContent.upsert({
    where: { key: 'main' },
    update: {},
    create: {
      key: 'main',
      heroHeading: 'Powering a Brighter, Solar-Driven Future',
      heroSubhead: 'End-to-end solar energy solutions for residential, commercial and industrial projects. From engineering design to DISCOM net-metering, we build clean, reliable and cost-efficient power plants.',
      heroCtaText: 'Get a Quote',
      heroCtaLink: '/contact',
      companyIntro: 'JSN Renewable Energy Private Limited (Ghaziabad, UP) is a DISCOM-approved commercial, industrial, and MW-scale solar EPC contractor serving Haryana, Delhi NCR, Uttar Pradesh, Rajasthan, and Maharashtra with 25-year performance-engineered assets.',
      aboutContent: 'We do not merely install solar panels — we engineer 25-year clean energy assets backed by PVSyst 3D simulation, ALMM Tier-1 modules, CEIG safety clearances, and full DISCOM net-metering execution.',
      phone: '+91 92890 44454 / +91 88820 44448',
      email: 'info@jsnrenewable.com',
      address: 'Plot No - C, Khasra No. 1371, Noor Nagar Near by RKGIT College Guldhar Metro Station Meerut Road Ghaziabad. 201001',
      calcConfig: {
        yieldPerKwYear: 1400,
        sqFtPerKw: 100,
        residentialCostPerKw: 55000,
        commercialCostPerKw: 45000
      }
    }
  });

  const defaultProjects = [
    {
      title: '2.55 MW Utility Ground Solar Plant #1',
      slug: '2-55-mw-utility-ground-solar-plant-1',
      location: 'Bhiwani',
      state: 'Haryana',
      category: 'PM-KUSUM Ground Solar',
      capacity: 2.55,
      capacityUnit: 'MW',
      installationYear: 2024,
      description: 'MW-scale utility power plant engineered and commissioned under Component-A of the federal PM-KUSUM program with 33kV substation tie-in.',
      coverImage: '/assets/projects/bhiwani-5mw-1.jpg',
      status: 'PUBLISHED',
      isFeatured: true
    },
    {
      title: '2.55 MW Utility Ground Solar Plant #2',
      slug: '2-55-mw-utility-ground-solar-plant-2',
      location: 'Kapurisar, Bikaner',
      state: 'Rajasthan',
      category: 'PM-KUSUM Ground Solar',
      capacity: 2.55,
      capacityUnit: 'MW',
      installationYear: 2024,
      description: 'Grid-connected utility solar farm engineered in the high-irradiance Bikaner desert region under a 25-year JVVNL Power Purchase Agreement.',
      coverImage: '/assets/projects/bhiwani-5mw-2.jpg',
      status: 'PUBLISHED',
      isFeatured: true
    },
    {
      title: '325 kW RWA Housing Society Rooftop',
      slug: '325-kw-rwa-housing-society-rooftop',
      location: 'CHS Complex',
      state: 'Maharashtra',
      category: 'Housing Societies',
      capacity: 325,
      capacityUnit: 'kW',
      installationYear: 2024,
      description: 'Multi-tower residential rooftop installation offsetting high-speed elevators, water pumps, and campus common area lighting under MSEDCL.',
      coverImage: '/assets/projects/industrial-shed-2.jpg',
      status: 'PUBLISHED',
      isFeatured: true
    },
    {
      title: '170 kW Industrial Factory Shed Plant',
      slug: '170-kw-industrial-factory-shed-plant',
      location: 'Jhajjar',
      state: 'Haryana',
      category: 'Industrial Solar',
      capacity: 170,
      capacityUnit: 'kW',
      installationYear: 2024,
      description: 'Custom non-penetrative roof structure engineering for corrugated metal factory shed minimizing daytime power tariffs under DHBVN.',
      coverImage: '/assets/projects/industrial-shed-1.jpg',
      status: 'PUBLISHED',
      isFeatured: true
    },
    {
      title: '150 kW On-Grid Commercial Solar Plant',
      slug: '150-kw-on-grid-commercial-solar-plant',
      location: 'Bulandshahr',
      state: 'Uttar Pradesh',
      category: 'Commercial Solar',
      capacity: 150,
      capacityUnit: 'kW',
      installationYear: 2024,
      description: 'Rooftop solar installation for a commercial manufacturing unit with bi-directional net metering clearance under UPPCL.',
      coverImage: '/assets/projects/industrial-shed-3.jpg',
      status: 'PUBLISHED',
      isFeatured: false
    },
    {
      title: '60 kW RWA & Institutional Rooftop',
      slug: '60-kw-rwa-institutional-rooftop',
      location: 'Mainpuri',
      state: 'Uttar Pradesh',
      category: 'Commercial Solar',
      capacity: 60,
      capacityUnit: 'kW',
      installationYear: 2024,
      description: 'High-efficiency mono-PERC rooftop solar power installation delivering clean energy independence for an institutional facility.',
      coverImage: '/assets/projects/mainpuri-60kw.jpg',
      status: 'PUBLISHED',
      isFeatured: true
    },
    {
      title: '40 kW Assotech Blith RWA Solar Rooftop',
      slug: '40-kw-assotech-blith-rwa-solar-rooftop',
      location: 'Gurugram',
      state: 'Haryana',
      category: 'Housing Societies',
      capacity: 40,
      capacityUnit: 'kW',
      installationYear: 2024,
      description: 'High-rise residential rooftop solar installation offsetting common facility power bills under Haryana solar policy.',
      coverImage: '/assets/projects/bhiwani-ground-7.jpg',
      status: 'PUBLISHED',
      isFeatured: false
    }
  ];

  for (const proj of defaultProjects) {
    await prisma.project.upsert({
      where: { slug: proj.slug },
      update: {},
      create: proj
    });
  }

  console.log('Seed completed: Admin, WebsiteContent, and 7 JSN projects initialized.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
