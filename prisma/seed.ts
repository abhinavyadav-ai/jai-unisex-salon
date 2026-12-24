import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Jai Unisex Salon database...");

  // 1. Seed Users (Admin, Staff, Customer)
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const staffHash = await bcrypt.hash("Staff@123", 10);

  await prisma.user.upsert({
    where: { email: "admin@jaiunisex.com" },
    update: {
      name: "Jai Verma (Admin)",
      passwordHash: adminHash,
      role: "ADMIN",
      phone: "+91 98765 00001",
    },
    create: {
      email: "admin@jaiunisex.com",
      name: "Jai Verma (Admin)",
      passwordHash: adminHash,
      role: "ADMIN",
      phone: "+91 98765 00001",
    },
  });

  await prisma.user.upsert({
    where: { email: "staff@jaiunisex.com" },
    update: {
      name: "Ananya Nair (Staff)",
      passwordHash: staffHash,
      role: "STAFF",
      phone: "+91 98765 00002",
    },
    create: {
      email: "staff@jaiunisex.com",
      name: "Ananya Nair (Staff)",
      passwordHash: staffHash,
      role: "STAFF",
      phone: "+91 98765 00002",
    },
  });

  await prisma.salonSettings.upsert({
    where: { id: "default" },
    update: {
      googleReviewUrl: "https://g.page/r/jai-unisex-salon/review",
      happyHourDiscount: 20,
    },
    create: {
      id: "default",
      googleReviewUrl: "https://g.page/r/jai-unisex-salon/review",
      happyHourDiscount: 20,
    },
  });

  await prisma.salonConfig.upsert({
    where: { id: "default" },
    update: {
      tagline: "Walk in or book 7 AM–9 PM daily • Fresh blades, clear prices from ₹60",
      welcomeHeadline: "Sharp Cuts, Glowing Skin & Zero Waiting",
      openingTime: "07:00",
      closingTime: "21:00",
      founderName: "Jai Verma",
      founderRole: "Founder & Master Stylist",
      founderBio:
        "With 12+ years behind the chair in Sector 14, Jai Verma leads Jai Unisex Salon with sterilized instruments, fresh single-use blades for every guest, and transparent pricing starting at ₹60.",
      founderYearsExp: 12,
    },
    create: {
      id: "default",
      salonName: "Jai Unisex Salon",
      tagline: "Walk in or book 7 AM–9 PM daily • Fresh blades, clear prices from ₹60",
      welcomeHeadline: "Sharp Cuts, Glowing Skin & Zero Waiting",
      logoUrl: "/images/icon-512.jpg",
      welcomeHeroImage: "/images/welcome-bg.jpg",
      promoBannerEnabled: true,
      promoBannerText: "Get 20% Off Your Next Haircut!",
      promoBannerImage: "/images/promo-banner.jpg",
      accentColor: "#F96D24",
      phone: "+91 98765 43210",
      whatsappNumber: "+91 98765 00001",
      address: "Shop 12, Main Market Road, Sector 14",
      openingTime: "07:00",
      closingTime: "21:00",
      googleReviewUrl: "https://g.page/r/jai-unisex-salon/review",
      happyHourEnabled: true,
      happyHourDiscount: 20,
      happyHourThreshold: 3,
      vipEnabled: true,
      vipPrice: 299,
      vipPerks:
        "4 Boys Haircuts + 2 Beard Trims + 1 Face Massage + 10% Off Facials & Products",
      referralEnabled: true,
      referralAmount: 100,
      birthdayEnabled: true,
      birthdayDiscount: 25,
      autoCancelMins: 15,
      advanceAbove: 500,
      requireAdvance: false,
    },
  });

  const existingAuditCount = await prisma.adminAuditLog.count();
  if (existingAuditCount === 0) {
    await prisma.adminAuditLog.create({
      data: {
        action: "SYSTEM_SEED_INITIALIZED",
        adminEmail: "admin@jaiunisex.com",
        ip: "127.0.0.1",
        details: "Initial SalonConfig and security roles seeded",
      },
    });
  }

  const currentMonth = new Date().getMonth() + 1;
  const daysAgo = (d: number) => new Date(Date.now() - d * 86400 * 1000);

  const customers = [
    {
      name: "Aarav Sharma",
      phone: "+91 98765 43210",
      birthMonth: currentMonth,
      referralCode: "SALON100",
      referredBy: null,
      lastVisitAt: daysAgo(4),
      isVipMember: false,
      vipExpiresAt: null,
    },
    {
      name: "Vikram Malhotra",
      phone: "+91 98201 55443",
      birthMonth: 5,
      referralCode: "VIKRAM100",
      referredBy: "SALON100",
      lastVisitAt: daysAgo(42),
      isVipMember: true,
      vipExpiresAt: new Date(Date.now() + 20 * 86400 * 1000),
    },
    {
      name: "Neha Deshmukh",
      phone: "+91 98112 99001",
      birthMonth: 8,
      referralCode: "NEHA100",
      referredBy: null,
      lastVisitAt: daysAgo(36),
      isVipMember: false,
      vipExpiresAt: null,
    },
    {
      name: "Siddharth Nair",
      phone: "+91 99001 33445",
      birthMonth: 2,
      referralCode: "SID100",
      referredBy: null,
      lastVisitAt: daysAgo(58),
      isVipMember: false,
      vipExpiresAt: null,
    },
    {
      name: "Rhea Chatterjee",
      phone: "+91 98450 99887",
      birthMonth: currentMonth,
      referralCode: "RHEA100",
      referredBy: "NEHA100",
      lastVisitAt: daysAgo(31),
      isVipMember: false,
      vipExpiresAt: null,
    },
  ];

  for (const cust of customers) {
    await prisma.customer.upsert({
      where: { phone: cust.phone },
      update: cust,
      create: cust,
    });
  }

  const combos = [
    {
      id: "combo-1",
      title: "Daily Grooming Combo",
      description:
        "Boys Haircut + Beard Trim & Styling + Hair Wash & Conditioning.",
      price: 110,
      originalPrice: 130,
      imageUrl: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80",
    },
    {
      id: "combo-2",
      title: "Fresh Look Combo",
      description:
        "Boys Haircut + Beard Trim & Styling + Relaxing Face Massage.",
      price: 179,
      originalPrice: 200,
      imageUrl: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
    },
    {
      id: "combo-3",
      title: "Glow & Tan Removal Combo",
      description:
        "Boys Haircut + D-Tan Pack Treatment + Charcoal Blackhead Scrub.",
      price: 399,
      originalPrice: 460,
      imageUrl: "https://images.unsplash.com/photo-1648313143880-52cfd6216038?auto=format&fit=crop&w=800&q=80",
    },
    {
      id: "combo-4",
      title: "Complete Makeover Combo",
      description:
        "Deep Nourishing Hair Spa + Fruit & Vitamin-C Glow Facial + Haircut.",
      price: 1499,
      originalPrice: 1710,
      imageUrl: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=800&q=80",
    },
  ];

  for (const combo of combos) {
    await prisma.comboPackage.upsert({
      where: { id: combo.id },
      update: combo,
      create: combo,
    });
  }

  const barberLookbook = JSON.stringify([
    {
      beforeImg: "/images/look-before-1.jpg",
      afterImg: "https://images.unsplash.com/photo-1761931403667-a6753db21f32?auto=format&fit=crop&w=800&q=80",
      label: "Clean Fade & Crop Finish",
    },
    {
      beforeImg: "/images/look-before-2.jpg",
      afterImg: "https://images.unsplash.com/photo-1599011176306-4a96f1516d4d?auto=format&fit=crop&w=800&q=80",
      label: "Razor Beard Lineup",
    },
  ]);

  const skinLookbook = JSON.stringify([
    {
      beforeImg: "/images/look-before-3.jpg",
      afterImg: "https://images.unsplash.com/photo-1643451755051-f50e92d6edea?auto=format&fit=crop&w=800&q=80",
      label: "De-Tan & Radiance Facial",
    },
  ]);

  const ladiesLookbook = JSON.stringify([
    {
      beforeImg: "/images/look-before-3.jpg",
      afterImg: "https://images.unsplash.com/photo-1559599101-f09722fb4948?auto=format&fit=crop&w=800&q=80",
      label: "Step & Layer Blow-Dry",
    },
    {
      beforeImg: "/images/look-before-2.jpg",
      afterImg: "https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?auto=format&fit=crop&w=800&q=80",
      label: "Gloss & Smooth Finish",
    },
  ]);

  const specialists = [
    {
      id: "spec-1",
      name: "Jai Verma",
      serviceName: "Boys Haircut",
      category: "Hair & Beard",
      price: 60,
      duration: "25 mins",
      rating: 4.9,
      reviewCount: 248,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1653875700322-cf550d9a52ff?auto=format&fit=crop&w=800&q=80",
      bio: "Classic, fade, layer, or trendy scissor/trimmer haircut with neck clean-up and styling finish.",
      experience: "9 yrs",
      isFavorite: true,
      lookbookJson: barberLookbook,
    },
    {
      id: "spec-2",
      name: "Rohan Kapoor",
      serviceName: "Beard Trim & Styling",
      category: "Hair & Beard",
      price: 40,
      duration: "15 mins",
      rating: 4.8,
      reviewCount: 192,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1599011176306-4a96f1516d4d?auto=format&fit=crop&w=800&q=80",
      bio: "Precision beard shaping, zero-trim, sharp razor lining, and after-shave soothing lotion.",
      experience: "7 yrs",
      isFavorite: true,
      lookbookJson: barberLookbook,
    },
    {
      id: "spec-3",
      name: "Kabir Joshi",
      serviceName: "Hair Wash & Conditioning",
      category: "Hair & Beard",
      price: 30,
      duration: "10 mins",
      rating: 4.7,
      reviewCount: 134,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1717160675489-7779f2c91999?auto=format&fit=crop&w=800&q=80",
      bio: "Deep-cleansing shampoo wash with scalp refresh and towel/blow-dry finish.",
      experience: "5 yrs",
      isFavorite: false,
      lookbookJson: barberLookbook,
    },
    {
      id: "spec-4",
      name: "Kabir Joshi",
      serviceName: "Relaxing Head Oil Massage (Champi)",
      category: "Hair & Beard",
      price: 80,
      duration: "20 mins",
      rating: 4.9,
      reviewCount: 175,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=800&q=80",
      bio: "Stress-relief ayurvedic/coconut oil head and shoulder massage to boost hair growth.",
      experience: "5 yrs",
      isFavorite: false,
      lookbookJson: barberLookbook,
    },
    {
      id: "spec-5",
      name: "Maya Verma",
      serviceName: "Face Massage",
      category: "Facial & Skin",
      price: 100,
      duration: "20 mins",
      rating: 4.8,
      reviewCount: 118,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1717160675158-fdd75b8595cf?auto=format&fit=crop&w=800&q=80",
      bio: "Cream-based relaxing facial pressure-point massage for instant freshness and blood circulation.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-6",
      name: "Maya Verma",
      serviceName: "Charcoal Blackhead Scrub",
      category: "Facial & Skin",
      price: 100,
      duration: "15 mins",
      rating: 4.7,
      reviewCount: 96,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1728949202477-bad2935775cb?auto=format&fit=crop&w=800&q=80",
      bio: "Removes dust, oil, and nose blackheads.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-7",
      name: "Maya Verma",
      serviceName: "Walnut & Coffee Exfoliating Scrub",
      category: "Facial & Skin",
      price: 200,
      duration: "20 mins",
      rating: 4.8,
      reviewCount: 84,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
      bio: "Deep pore cleansing for rough and dull skin.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-8",
      name: "Maya Verma",
      serviceName: "Gold & De-Tan Radiance Scrub",
      category: "Facial & Skin",
      price: 300,
      duration: "25 mins",
      rating: 4.8,
      reviewCount: 109,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1590563192233-7fdc71e50acd?auto=format&fit=crop&w=800&q=80",
      bio: "Gentle exfoliation with steam for smooth, bright skin.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-9",
      name: "Ananya Nair",
      serviceName: "D-Tan Pack Treatment",
      category: "Facial & Skin",
      price: 300,
      duration: "30 mins",
      rating: 4.9,
      reviewCount: 162,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1621111876753-f3c4f9fc251a?auto=format&fit=crop&w=800&q=80",
      bio: "Removes sun tan, dark patches, and dullness from face and neck using cooling tan-removal cream.",
      experience: "8 yrs",
      isFavorite: true,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-10",
      name: "Maya Verma",
      serviceName: "Fruit & Vitamin-C Glow Facial",
      category: "Facial & Skin",
      price: 1000,
      duration: "45 mins",
      rating: 4.9,
      reviewCount: 141,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=800&q=80",
      bio: "5-step cleansing, scrub, steam, massage, and fruit mask for natural glow.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-11",
      name: "Ananya Nair",
      serviceName: "24K Gold Radiance Facial",
      category: "Facial & Skin",
      price: 1800,
      duration: "55 mins",
      rating: 4.9,
      reviewCount: 92,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
      bio: "Deep hydration, skin tightening, and party-ready golden glow.",
      experience: "8 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-12",
      name: "Maya Verma",
      serviceName: "Diamond & O3+ Bridal/Groom Facial",
      category: "Facial & Skin",
      price: 3500,
      duration: "70 mins",
      rating: 5.0,
      reviewCount: 78,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1552511556-9f16dcb6561f?auto=format&fit=crop&w=800&q=80",
      bio: "Premium 7-step brightening, anti-tan, and glass-skin facial treatment.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-13",
      name: "Zoya Khan",
      serviceName: "Deep Nourishing Hair Spa",
      category: "Hair Spa & Colour",
      price: 650,
      duration: "45 mins",
      rating: 4.9,
      reviewCount: 154,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80",
      bio: "Hair wash + protein repair cream massage + ozone hair steam + serum finish for silky, dandruff-free hair.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-14",
      name: "Zoya Khan",
      serviceName: "Natural Black / Dark Brown Hair Colour",
      category: "Hair Spa & Colour",
      price: 70,
      duration: "30 mins",
      rating: 4.7,
      reviewCount: 112,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=800&q=80",
      bio: "Full grey-hair coverage with rich natural shine.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-15",
      name: "Zoya Khan",
      serviceName: "Ammonia-Free Soft Touch Hair Colour",
      category: "Hair Spa & Colour",
      price: 100,
      duration: "35 mins",
      rating: 4.8,
      reviewCount: 103,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1595475884562-073c30d45670?auto=format&fit=crop&w=800&q=80",
      bio: "Gentle, scalp-safe colour application with post-colour wash.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-16",
      name: "Ananya Nair",
      serviceName: "Girls / Ladies Haircut (U-Cut / Step / Layer)",
      category: "Ladies & Unisex",
      price: 200,
      duration: "35 mins",
      rating: 4.9,
      reviewCount: 189,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
      bio: "Customized haircut with blow-dry styling.",
      experience: "8 yrs",
      isFavorite: true,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-17",
      name: "Ananya Nair",
      serviceName: "Eyebrow Threading & Upper Lip",
      category: "Ladies & Unisex",
      price: 40,
      duration: "10 mins",
      rating: 4.8,
      reviewCount: 210,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1718720410649-7524fcb0f0a5?auto=format&fit=crop&w=800&q=80",
      bio: "Clean eyebrow shaping and smooth threading finish.",
      experience: "8 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-18",
      name: "Maya Verma",
      serviceName: "Manicure & Pedicure Care",
      category: "Ladies & Unisex",
      price: 400,
      duration: "45 mins",
      rating: 4.8,
      reviewCount: 95,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1457972729786-0411a3b2b626?auto=format&fit=crop&w=800&q=80",
      bio: "Nail shaping, cuticle care, scrub, and relaxing hand/foot massage.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: skinLookbook,
    },
    {
      id: "spec-19",
      name: "Ananya Nair",
      serviceName: "Full Arms & Underarms Waxing",
      category: "Ladies & Unisex",
      price: 200,
      duration: "30 mins",
      rating: 4.8,
      reviewCount: 121,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1643402305704-474b129161a5?auto=format&fit=crop&w=800&q=80",
      bio: "Hygienic honey/rica wax for smooth, tan-free skin.",
      experience: "8 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
    {
      id: "spec-20",
      name: "Zoya Khan",
      serviceName: "Keratin / Hair Smoothening",
      category: "Ladies & Unisex",
      price: 1500,
      duration: "120 mins",
      rating: 4.9,
      reviewCount: 88,
      shopName: "Jai Unisex Salon",
      image: "https://images.unsplash.com/photo-1634449571010-02389ed0f9b0?auto=format&fit=crop&w=800&q=80",
      bio: "Frizz-free, straight, and glossy hair treatment.",
      experience: "7 yrs",
      isFavorite: false,
      lookbookJson: ladiesLookbook,
    },
  ];

  for (const spec of specialists) {
    await prisma.specialist.upsert({
      where: { id: spec.id },
      update: spec,
      create: spec,
    });
  }

  if ((await prisma.review.count()) === 0) {
    await prisma.review.createMany({
      data: [
        {
          specialistId: "spec-1",
          author: "Vikram S.",
          rating: 5,
          comment:
            "Best ₹60 haircut in town! Clean fade and zero wait after checking the live crowd badge.",
        },
        {
          specialistId: "spec-1",
          author: "Karan M.",
          rating: 5,
          comment: "Jai always nails the scissor cut and styling finish.",
        },
        {
          specialistId: "spec-2",
          author: "Devansh P.",
          rating: 5,
          comment: "Super sharp beard lineup for just ₹40.",
        },
        {
          specialistId: "spec-9",
          author: "Neha R.",
          rating: 5,
          comment: "D-Tan pack removed all my sun tan in 30 mins!",
        },
        {
          specialistId: "spec-13",
          author: "Sana T.",
          rating: 5,
          comment:
            "Deep nourishing hair spa with ozone steam felt super relaxing.",
        },
        {
          specialistId: "spec-16",
          author: "Priya D.",
          rating: 5,
          comment: "Ananya gave me an effortless layer cut and blow-dry!",
        },
      ],
    });
  }

  const products = [
    {
      id: "prod-1",
      name: "Argan Silk Repair Shampoo",
      category: "Shampoo",
      price: 349,
      stock: 32,
      image: "https://images.unsplash.com/photo-1686831889330-b059693080dd?auto=format&fit=crop&w=800&q=80",
      description:
        "Sulfate-free cold-pressed Moroccan argan & keratin daily cleanser for mirror-like shine.",
    },
    {
      id: "prod-2",
      name: "24K Gold Radiance Facial Kit",
      category: "Facial Kit",
      price: 799,
      stock: 18,
      image: "https://images.unsplash.com/photo-1649073005971-37babef31983?auto=format&fit=crop&w=800&q=80",
      description:
        "4-step salon-grade brightening cleanser, exfoliating polish, gold serum & peel-off mask.",
    },
    {
      id: "prod-3",
      name: "Keratin Gloss Hair Serum",
      category: "Hair Serum",
      price: 299,
      stock: 40,
      image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
      description:
        "Weightless frizz-control elixir with heat protection up to 230°C and botanical oils.",
    },
    {
      id: "prod-4",
      name: "Matte Clay Styling Pomade",
      category: "Styling",
      price: 249,
      stock: 27,
      image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80",
      description:
        "Reworkable medium-high hold kaolin clay with natural matte texture and cedarwood notes.",
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: prod,
      create: prod,
    });
  }

  await prisma.crowdState.upsert({
    where: { id: "live" },
    update: {},
    create: {
      id: "live",
      rawCount: 4,
      staffCount: 2,
      manualOverride: false,
      overrideWaiting: 2,
      cameraActive: false,
    },
  });

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000)
    .toISOString()
    .split("T")[0];
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000)
    .toISOString()
    .split("T")[0];

  if ((await prisma.booking.count()) === 0) {
    await prisma.booking.createMany({
      data: [
        {
          specialistId: "spec-1",
          customerName: "Siddharth Rao",
          customerPhone: "+91 98201 11223",
          date: today,
          timeSlot: "11:30",
          slotTime: `${today} 11:30`,
          price: 60,
          status: "Confirmed",
        },
        {
          specialistId: "spec-10",
          customerName: "Ishita Gupta",
          customerPhone: "+91 98112 44556",
          date: today,
          timeSlot: "12:30",
          slotTime: `${today} 12:30`,
          price: 1000,
          status: "In Service",
        },
        {
          specialistId: "spec-13",
          customerName: "Aditya Malhotra",
          customerPhone: "+91 99001 77889",
          date: yesterday,
          timeSlot: "01:30",
          slotTime: `${yesterday} 01:30`,
          price: 650,
          status: "Completed",
        },
        {
          specialistId: "spec-16",
          customerName: "Rhea Chatterjee",
          customerPhone: "+91 98450 99887",
          date: twoDaysAgo,
          timeSlot: "02:30",
          slotTime: `${twoDaysAgo} 02:30`,
          price: 200,
          status: "Completed",
        },
      ],
    });
  }

  if ((await prisma.order.count()) === 0) {
    await prisma.order.createMany({
      data: [
        {
          customerName: "Walk-in: Kabir S.",
          customerPhone: "+91 98111 22334",
          itemsJson: JSON.stringify([
            { id: "spec-1", name: "Boys Haircut", type: "service", price: 60, qty: 1 },
            { id: "spec-2", name: "Beard Trim & Styling", type: "service", price: 40, qty: 1 },
            { id: "spec-3", name: "Hair Wash & Conditioning", type: "service", price: 30, qty: 1 },
          ]),
          subtotal: 130,
          discount: 20,
          total: 110,
          paymentMethod: "UPI",
          paymentStatus: "PAID",
          shippingStatus: "PICKUP",
          source: "ADMIN_POS",
        },
        {
          customerName: "Tanya Verma",
          customerPhone: "+91 98765 00112",
          itemsJson: JSON.stringify([
            { id: "prod-1", name: "Argan Silk Repair Shampoo", type: "product", price: 349, qty: 1 },
            { id: "prod-3", name: "Keratin Gloss Hair Serum", type: "product", price: 299, qty: 1 },
          ]),
          subtotal: 648,
          discount: 0,
          total: 648,
          paymentMethod: "Card",
          paymentStatus: "PAID",
          shippingStatus: "SHIPPED",
          trackingNote: "Dispatched via local courier • ETA Today",
          source: "PWA_SHOP",
        },
        {
          customerName: "Aarav Sharma",
          customerPhone: "+91 98765 43210",
          itemsJson: JSON.stringify([
            { id: "prod-2", name: "24K Gold Radiance Facial Kit", type: "product", price: 799, qty: 1 },
          ]),
          subtotal: 799,
          discount: 0,
          total: 799,
          paymentMethod: "UPI",
          paymentStatus: "PAID",
          shippingStatus: "PACKED",
          trackingNote: "Packed at Jai Unisex Salon counter",
          source: "PWA_SHOP",
        },
        {
          customerName: "Walk-in: Varun N.",
          customerPhone: "+91 98220 77665",
          itemsJson: JSON.stringify([
            { id: "spec-9", name: "D-Tan Pack Treatment", type: "service", price: 300, qty: 1 },
            { id: "spec-5", name: "Face Massage", type: "service", price: 100, qty: 1 },
          ]),
          subtotal: 400,
          discount: 0,
          total: 400,
          paymentMethod: "Cash",
          paymentStatus: "PAID",
          shippingStatus: "PICKUP",
          source: "ADMIN_POS",
        },
      ],
    });
  }

  await prisma.cashBoxEntry.upsert({
    where: { date: today },
    update: {},
    create: {
      date: today,
      openingCash: 1000,
      notes: "Morning shift cash drawer initialized",
    },
  });

  if ((await prisma.crowdLog.count()) === 0) {
    const now = Date.now();
    const hours = [
      { offsetHours: 8, rawCount: 2, waiting: 0 },
      { offsetHours: 7, rawCount: 3, waiting: 1 },
      { offsetHours: 6, rawCount: 5, waiting: 3 },
      { offsetHours: 5, rawCount: 8, waiting: 6 },
      { offsetHours: 4, rawCount: 9, waiting: 7 },
      { offsetHours: 3, rawCount: 6, waiting: 4 },
      { offsetHours: 2, rawCount: 5, waiting: 3 },
      { offsetHours: 1, rawCount: 4, waiting: 2 },
    ];
    await prisma.crowdLog.createMany({
      data: hours.map((h) => ({
        rawCount: h.rawCount,
        waiting: h.waiting,
        recordedAt: new Date(now - h.offsetHours * 3600 * 1000),
      })),
    });
  }

  // Seed 4 months of realistic historical bookings & orders (idempotent upserts)
  const nowRef = new Date();
  const makeDateAt = (monthsAgo: number, day: number, hour = 13) => {
    const d = new Date(
      Date.UTC(nowRef.getUTCFullYear(), nowRef.getUTCMonth() - monthsAgo, day, hour, 0, 0)
    );
    const ymd = d.toISOString().split("T")[0];
    return { dateObj: d, ymd };
  };

  const historicalBookings = [
    // 3 months ago
    { id: "hist-b-m3-1", specialistId: "spec-1", customerName: "Rohit Bansal", customerPhone: "+91 98100 10001", ...makeDateAt(3, 5), timeSlot: "11:00", price: 60, status: "COMPLETED" },
    { id: "hist-b-m3-2", specialistId: "spec-10", customerName: "Meera Nair", customerPhone: "+91 98100 10002", ...makeDateAt(3, 12), timeSlot: "14:00", price: 1000, status: "COMPLETED" },
    { id: "hist-b-m3-3", specialistId: "spec-13", customerName: "Aman Arora", customerPhone: "+91 98100 10003", ...makeDateAt(3, 19), timeSlot: "16:30", price: 650, status: "COMPLETED" },
    { id: "hist-b-m3-4", specialistId: "spec-9", customerName: "Kriti Sen", customerPhone: "+91 98100 10004", ...makeDateAt(3, 25), timeSlot: "12:00", price: 300, status: "COMPLETED" },
    // 2 months ago
    { id: "hist-b-m2-1", specialistId: "spec-2", customerName: "Nikhil Garg", customerPhone: "+91 98100 20001", ...makeDateAt(2, 4), timeSlot: "10:30", price: 40, status: "COMPLETED" },
    { id: "hist-b-m2-2", specialistId: "spec-11", customerName: "Pooja Hegde", customerPhone: "+91 98100 20002", ...makeDateAt(2, 9), timeSlot: "15:00", price: 1800, status: "COMPLETED" },
    { id: "hist-b-m2-3", specialistId: "spec-16", customerName: "Simran Gill", customerPhone: "+91 98100 20003", ...makeDateAt(2, 16), timeSlot: "17:00", price: 200, status: "COMPLETED" },
    { id: "hist-b-m2-4", specialistId: "spec-13", customerName: "Tarun Bhatia", customerPhone: "+91 98100 20004", ...makeDateAt(2, 21), timeSlot: "13:00", price: 650, status: "COMPLETED" },
    { id: "hist-b-m2-5", specialistId: "spec-18", customerName: "Diya Menon", customerPhone: "+91 98100 20005", ...makeDateAt(2, 26), timeSlot: "18:00", price: 400, status: "COMPLETED" },
    // 1 month ago
    { id: "hist-b-m1-1", specialistId: "spec-1", customerName: "Sahil Mehta", customerPhone: "+91 98100 30001", ...makeDateAt(1, 3), timeSlot: "11:00", price: 60, status: "COMPLETED" },
    { id: "hist-b-m1-2", specialistId: "spec-20", customerName: "Nandini Iyer", customerPhone: "+91 98100 30002", ...makeDateAt(1, 8), timeSlot: "12:00", price: 1500, status: "COMPLETED" },
    { id: "hist-b-m1-3", specialistId: "spec-11", customerName: "Riya Deshmukh", customerPhone: "+91 98100 30003", ...makeDateAt(1, 14), timeSlot: "15:30", price: 1800, status: "COMPLETED" },
    { id: "hist-b-m1-4", specialistId: "spec-9", customerName: "Pranav Joshi", customerPhone: "+91 98100 30004", ...makeDateAt(1, 19), timeSlot: "16:00", price: 300, status: "COMPLETED" },
    { id: "hist-b-m1-5", specialistId: "spec-10", customerName: "Kavita Rao", customerPhone: "+91 98100 30005", ...makeDateAt(1, 22), timeSlot: "14:00", price: 1000, status: "COMPLETED" },
    { id: "hist-b-m1-6", specialistId: "spec-13", customerName: "Arjun Khanna", customerPhone: "+91 98100 30006", ...makeDateAt(1, 27), timeSlot: "18:30", price: 650, status: "COMPLETED" },
    // Current month (growth progression)
    { id: "hist-b-m0-1", specialistId: "spec-12", customerName: "Anushka Roy", customerPhone: "+91 98100 40001", ...makeDateAt(0, 6), timeSlot: "11:30", price: 3500, status: "COMPLETED" },
    { id: "hist-b-m0-2", specialistId: "spec-20", customerName: "Vanshika Sethi", customerPhone: "+91 98100 40002", ...makeDateAt(0, 14), timeSlot: "15:00", price: 1500, status: "CONFIRMED" },
  ];

  for (const hb of historicalBookings) {
    await prisma.booking.upsert({
      where: { id: hb.id },
      update: {
        price: hb.price,
        status: hb.status,
      },
      create: {
        id: hb.id,
        specialistId: hb.specialistId,
        customerName: hb.customerName,
        customerPhone: hb.customerPhone,
        date: hb.ymd,
        timeSlot: hb.timeSlot,
        slotTime: `${hb.ymd} ${hb.timeSlot}`,
        price: hb.price,
        status: hb.status,
        reminderSent: hb.status === "COMPLETED",
        createdAt: hb.dateObj,
      },
    });
  }

  const historicalOrders = [
    // 3 months ago
    { id: "hist-o-m3-1", customerName: "Meera Nair", customerPhone: "+91 98100 10002", itemsJson: JSON.stringify([{ id: "prod-1", name: "Argan Silk Repair Shampoo", type: "product", price: 349, qty: 1 }]), subtotal: 349, discount: 0, total: 349, paymentMethod: "UPI", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(3, 13).dateObj },
    { id: "hist-o-m3-2", customerName: "Walk-in: Deepak", customerPhone: "+91 98100 10005", itemsJson: JSON.stringify([{ id: "spec-1", name: "Boys Haircut", type: "service", price: 60, qty: 1 }, { id: "spec-2", name: "Beard Trim & Styling", type: "service", price: 40, qty: 1 }]), subtotal: 100, discount: 0, total: 100, paymentMethod: "Cash", shippingStatus: "PICKUP", source: "ADMIN_POS", createdAt: makeDateAt(3, 21).dateObj },
    // 2 months ago
    { id: "hist-o-m2-1", customerName: "Pooja Hegde", customerPhone: "+91 98100 20002", itemsJson: JSON.stringify([{ id: "prod-2", name: "24K Gold Radiance Facial Kit", type: "product", price: 799, qty: 1 }]), subtotal: 799, discount: 0, total: 799, paymentMethod: "Card", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(2, 11).dateObj },
    { id: "hist-o-m2-2", customerName: "Tarun Bhatia", customerPhone: "+91 98100 20004", itemsJson: JSON.stringify([{ id: "prod-4", name: "Matte Clay Styling Pomade", type: "product", price: 249, qty: 2 }]), subtotal: 498, discount: 0, total: 498, paymentMethod: "UPI", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(2, 22).dateObj },
    // 1 month ago
    { id: "hist-o-m1-1", customerName: "Nandini Iyer", customerPhone: "+91 98100 30002", itemsJson: JSON.stringify([{ id: "prod-1", name: "Argan Silk Repair Shampoo", type: "product", price: 349, qty: 2 }, { id: "prod-3", name: "Keratin Gloss Hair Serum", type: "product", price: 299, qty: 1 }]), subtotal: 997, discount: 0, total: 997, paymentMethod: "UPI", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(1, 10).dateObj },
    { id: "hist-o-m1-2", customerName: "Kavita Rao", customerPhone: "+91 98100 30005", itemsJson: JSON.stringify([{ id: "prod-2", name: "24K Gold Radiance Facial Kit", type: "product", price: 799, qty: 1 }]), subtotal: 799, discount: 0, total: 799, paymentMethod: "Card", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(1, 20).dateObj },
    { id: "hist-o-m1-3", customerName: "Walk-in: Harsh", customerPhone: "+91 98100 30007", itemsJson: JSON.stringify([{ id: "spec-13", name: "Deep Nourishing Hair Spa", type: "service", price: 650, qty: 1 }]), subtotal: 650, discount: 0, total: 650, paymentMethod: "Cash", shippingStatus: "PICKUP", source: "ADMIN_POS", createdAt: makeDateAt(1, 26).dateObj },
    // Current month extra POS & Product orders
    { id: "hist-o-m0-1", customerName: "Anushka Roy", customerPhone: "+91 98100 40001", itemsJson: JSON.stringify([{ id: "prod-2", name: "24K Gold Radiance Facial Kit", type: "product", price: 799, qty: 1 }, { id: "prod-3", name: "Keratin Gloss Hair Serum", type: "product", price: 299, qty: 2 }]), subtotal: 1397, discount: 0, total: 1397, paymentMethod: "UPI", shippingStatus: "DELIVERED", source: "PWA_SHOP", createdAt: makeDateAt(0, 8).dateObj },
    { id: "hist-o-m0-2", customerName: "Walk-in: Siddharth", customerPhone: "+91 98100 40003", itemsJson: JSON.stringify([{ id: "prod-1", name: "Argan Silk Repair Shampoo", type: "product", price: 349, qty: 1 }, { id: "prod-4", name: "Matte Clay Styling Pomade", type: "product", price: 249, qty: 1 }]), subtotal: 598, discount: 0, total: 598, paymentMethod: "Cash", shippingStatus: "PICKUP", source: "ADMIN_POS", createdAt: makeDateAt(0, 15).dateObj },
  ];

  for (const ho of historicalOrders) {
    await prisma.order.upsert({
      where: { id: ho.id },
      update: { total: ho.total, shippingStatus: ho.shippingStatus },
      create: {
        ...ho,
        paymentStatus: "PAID",
      },
    });
  }

  // Seed MonthlyStatsCache per-month (`month:YYYY-MM`) and `current`
  const istMonth = (d: Date) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
    })
      .format(d)
      .slice(0, 7);

  const monthKey = istMonth(new Date());
  const allBookings = await prisma.booking.findMany();
  const allOrders = await prisma.order.findMany();
  const crowdLive = await prisma.crowdState.findUnique({ where: { id: "live" } });

  const allMonths = new Set<string>([monthKey]);
  for (const b of allBookings) {
    allMonths.add(/^\d{4}-\d{2}/.test(b.date) ? b.date.slice(0, 7) : istMonth(b.createdAt));
  }
  for (const o of allOrders) {
    allMonths.add(istMonth(o.createdAt));
  }

  for (const mk of allMonths) {
    const mBookings = allBookings.filter(
      (b) => (/^\d{4}-\d{2}/.test(b.date) ? b.date.slice(0, 7) : istMonth(b.createdAt)) === mk
    );
    const completedB = mBookings.filter(
      (b) => b.status === "COMPLETED" || b.status === "Completed"
    );
    const bRev = completedB.reduce((s, b) => s + b.price, 0);

    const mOrders = allOrders.filter(
      (o) => istMonth(o.createdAt) === mk && o.paymentStatus === "PAID"
    );
    const offlineOrders = mOrders.filter(
      (o) => o.source.toUpperCase() === "OFFLINE" || o.source.toUpperCase() === "ADMIN_POS"
    );
    const onlineOrders = mOrders.filter(
      (o) => o.source.toUpperCase() !== "OFFLINE" && o.source.toUpperCase() !== "ADMIN_POS"
    );

    let orderSvcRev = 0;
    let prodRev = 0;
    let cashTotal = 0;
    let upiTotal = 0;
    let cardTotal = 0;

    for (const o of mOrders) {
      const pm = o.paymentMethod.toUpperCase();
      if (pm === "CASH") cashTotal += o.total;
      else if (pm === "CARD") cardTotal += o.total;
      else upiTotal += o.total;

      let rawS = 0;
      let rawP = 0;
      try {
        const items = JSON.parse(o.itemsJson) as Array<{
          type?: string;
          price: number;
          qty: number;
        }>;
        for (const it of items) {
          if (it.type === "service") rawS += (it.price || 0) * (it.qty || 1);
          else rawP += (it.price || 0) * (it.qty || 1);
        }
      } catch {}
      const rawTot = rawS + rawP;
      if (rawTot > 0) {
        const pShare = Math.round((rawP / rawTot) * o.total);
        prodRev += pShare;
        orderSvcRev += o.total - pShare;
      } else if (o.source.toUpperCase() === "OFFLINE" || o.source.toUpperCase() === "ADMIN_POS") {
        orderSvcRev += o.total;
      } else {
        prodRev += o.total;
      }
    }

    const serviceRev = bRev + orderSvcRev;
    const totalRevenue =
      bRev +
      onlineOrders.reduce((s, o) => s + o.total, 0) +
      offlineOrders.reduce((s, o) => s + o.total, 0);
    const totalVisitors = completedB.length + offlineOrders.length;

    const payload = {
      monthKey: mk,
      totalVisitors,
      totalBookings: mBookings.length,
      confirmedBookings: mBookings.filter(
        (b) => b.status === "CONFIRMED" || b.status === "Confirmed"
      ).length,
      completedBookings: completedB.length,
      totalRevenue,
      bookingsRevenue: serviceRev,
      productRevenue: prodRev,
      ordersCount: mOrders.length,
      cashTotal,
      upiTotal,
      cardTotal,
    };

    await prisma.monthlyStatsCache.upsert({
      where: { id: `month:${mk}` },
      update: payload,
      create: { id: `month:${mk}`, ...payload },
    });

    if (mk === monthKey) {
      await prisma.monthlyStatsCache.upsert({
        where: { id: "current" },
        update: payload,
        create: { id: "current", ...payload },
      });
    }
  }

  if ((await prisma.eventLog.count()) === 0) {
    await prisma.eventLog.create({
      data: {
        type: "BOOKING_CREATED",
        payloadJson: JSON.stringify({ seeded: true, salon: "Jai Unisex Salon" }),
        status: "DELIVERED",
        attempts: 1,
        processedAt: new Date(),
      },
    });
  }

  // Clear stale catalog & overview SqlCache entries so updated seed items appear immediately
  // Backfill sequential invoiceNumber (`JUS-2026-0001`, ...) for any Booking/Order missing one
  const invYear = new Date().getFullYear();
  const invPrefix = `JUS-${invYear}-`;
  const [bookingsMissingInv, ordersMissingInv, allInvRowsB, allInvRowsO] =
    await Promise.all([
      prisma.booking.findMany({
        where: { invoiceNumber: null },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
      prisma.order.findMany({
        where: { invoiceNumber: null },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }),
      prisma.booking.findMany({
        where: { invoiceNumber: { startsWith: invPrefix } },
        select: { invoiceNumber: true },
      }),
      prisma.order.findMany({
        where: { invoiceNumber: { startsWith: invPrefix } },
        select: { invoiceNumber: true },
      }),
    ]);

  let nextSeq = 0;
  for (const row of [...allInvRowsB, ...allInvRowsO]) {
    if (!row.invoiceNumber) continue;
    const n = Number(row.invoiceNumber.slice(invPrefix.length));
    if (Number.isFinite(n) && n > nextSeq) nextSeq = n;
  }

  for (const b of bookingsMissingInv) {
    nextSeq++;
    await prisma.booking.update({
      where: { id: b.id },
      data: { invoiceNumber: `${invPrefix}${String(nextSeq).padStart(4, "0")}` },
    });
  }
  for (const o of ordersMissingInv) {
    nextSeq++;
    await prisma.order.update({
      where: { id: o.id },
      data: {
        invoiceNumber: `${invPrefix}${String(nextSeq).padStart(4, "0")}`,
      },
    });
  }

  const styleDesigns = [
    // 10 Haircut Designs (₹60) — all unique Unsplash URLs
    {
      id: "style-h-1",
      name: "Mid Skin Fade",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1593702275687-f8b402bf1fb5?auto=format&fit=crop&w=800&q=80",
      barberNotes: "0mm foil skin fade up to mid-temple, blend into #2 guard, textured 2.5-inch scissor top with matte clay.",
      faceShape: "Oval / Square",
      linkedServicePrice: 60,
      isTrending: true,
      sortOrder: 1,
    },
    {
      id: "style-h-2",
      name: "Textured Crop",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1741345980762-9eb594e6fd31?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Point-cut choppy fringe on top falling 1 inch above brow; clean 0.5mm low-mid drop fade on sides.",
      faceShape: "Oval / Round",
      linkedServicePrice: 60,
      isTrending: true,
      sortOrder: 2,
    },
    {
      id: "style-h-3",
      name: "Classic Side Part",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Scissor-over-comb #3 taper on sides, crisp natural side parting, medium length swept neatly across.",
      faceShape: "Square / Heart",
      linkedServicePrice: 60,
      isTrending: false,
      sortOrder: 3,
    },
    {
      id: "style-h-4",
      name: "Low Taper Fade",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1541533848490-bc8115cd6522?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Clean #0.5 taper around ears & nape only, keeping fullness above temple with soft natural top.",
      faceShape: "Oval / Diamond",
      linkedServicePrice: 60,
      isTrending: true,
      sortOrder: 4,
    },
    {
      id: "style-h-5",
      name: "Buzz Cut with Line-Up",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1514336937476-a5b961020a5c?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Even #2 guard (6mm) across crown, #0.5 temple fade, razor-sharp rectangular hairline & C-cup outline.",
      faceShape: "Square / Oval",
      linkedServicePrice: 60,
      isTrending: false,
      sortOrder: 5,
    },
    {
      id: "style-h-6",
      name: "Modern Mullet",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1717089256239-dc2ed4d9dfc6?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Burst fade behind ears, disconnected textured layers over crown blending into tapered collar length back.",
      faceShape: "Diamond / Oval",
      linkedServicePrice: 60,
      isTrending: true,
      sortOrder: 6,
    },
    {
      id: "style-h-7",
      name: "Slick Back Undercut",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1762914395007-03ca29612b9f?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Disconnected #1.5 undercut on sides, 4-inch combed-back top finished with blow-dryer & light pomade.",
      faceShape: "Round / Square",
      linkedServicePrice: 60,
      isTrending: false,
      sortOrder: 7,
    },
    {
      id: "style-h-8",
      name: "Messy Quiff",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Graduated scissor lift at front hairline with feather thinning; #1.5–#3 shadow fade cleanly tapered down.",
      faceShape: "Round / Heart",
      linkedServicePrice: 60,
      isTrending: true,
      sortOrder: 8,
    },
    {
      id: "style-h-9",
      name: "Pompadour Fade",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1761931403667-a6753db21f32?auto=format&fit=crop&w=800&q=80",
      barberNotes: "High-volume round-brush blow-dry in front sloping gently back; tight skin-to-#2 taper on both sides.",
      faceShape: "Round / Oval",
      linkedServicePrice: 60,
      isTrending: false,
      sortOrder: 9,
    },
    {
      id: "style-h-10",
      name: "Curtain Fringe",
      category: "HAIRCUT",
      imageUrl: "https://images.unsplash.com/photo-1787008543379-91aaa64b0003?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Center-parted eye-grazing layers framed softly around cheekbones with scissor-tapered sides & back.",
      faceShape: "Heart / Diamond",
      linkedServicePrice: 60,
      isTrending: false,
      sortOrder: 10,
    },
    // 10 Beard Designs (₹40) — all unique Unsplash URLs
    {
      id: "style-b-1",
      name: "Heavy Stubble",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1758523671918-cfe797ba54cb?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Uniform #1.5 guard (4.5mm) trim all over with natural cheek fade & crisp two-finger above-Adam's-apple neckline.",
      faceShape: "Oval / Round",
      linkedServicePrice: 40,
      isTrending: true,
      sortOrder: 1,
    },
    {
      id: "style-b-2",
      name: "Sharp Boxed Beard",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Square jaw corners carved freehand, straight-razor high cheek line, tapered #2 sideburns into haircut fade.",
      faceShape: "Round / Oval",
      linkedServicePrice: 40,
      isTrending: true,
      sortOrder: 2,
    },
    {
      id: "style-b-3",
      name: "French Cut Goatee",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1704124205210-34fd56da2707?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Clean-shaven cheeks & neck; neat connected mustache and rounded 7mm chin goatee with razor symmetry.",
      faceShape: "Square / Diamond",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 3,
    },
    {
      id: "style-b-4",
      name: "Faded Ducktail",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1643898804248-1239ef388ee9?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Sides faded cleanly from #1 cheek to fuller V-pointed sculpted chin projection, finished with beard balm.",
      faceShape: "Round / Heart",
      linkedServicePrice: 40,
      isTrending: true,
      sortOrder: 4,
    },
    {
      id: "style-b-5",
      name: "Corporate Short Beard",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1714974528885-f7f9c774ed7a?auto=format&fit=crop&w=800&q=80",
      barberNotes: "6mm (#2 guard) tidy executive length, scissor-trimmed upper lip above lip line, soft curved cheek edge.",
      faceShape: "Oval / Square",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 5,
    },
    {
      id: "style-b-6",
      name: "Full Groomed Beard",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1694472655814-71e6c5a7ade8?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Scissor-sculpted stray flyaways preserving maximum density, rounded base, hot towel & argan oil finish.",
      faceShape: "Heart / Diamond",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 6,
    },
    {
      id: "style-b-7",
      name: "Balbo Beard",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1532710093739-9470acff878f?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Detached neatly styled mustache above sculpted, sideburn-free chin beard with razor-clean lower jaw line.",
      faceShape: "Oval / Round",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 7,
    },
    {
      id: "style-b-8",
      name: "Tapered Chin Strap",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1596728325488-58c87691e9af?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Slim 4mm jawline band connecting temple-to-temple with smooth fade gradient & sharp straight-razor cheek shave.",
      faceShape: "Square / Oval",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 8,
    },
    {
      id: "style-b-9",
      name: "Anchor Beard",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Pointed chin anchor tracing lower jawline + crisp thin soul patch & trimmed mustache with clean shaved cheeks.",
      faceShape: "Square / Round",
      linkedServicePrice: 40,
      isTrending: false,
      sortOrder: 9,
    },
    {
      id: "style-b-10",
      name: "Clean Razor Line-Up",
      category: "BEARD",
      imageUrl: "https://images.unsplash.com/photo-1484291150605-0860ed671f04?auto=format&fit=crop&w=800&q=80",
      barberNotes: "Hot towel soften + straight razor crisp geometry along cheek, neck, and back of jaw with cooling alum gel.",
      faceShape: "All Face Shapes",
      linkedServicePrice: 40,
      isTrending: true,
      sortOrder: 10,
    },
  ];

  for (const design of styleDesigns) {
    await prisma.styleDesign.upsert({
      where: { id: design.id },
      update: design,
      create: design,
    });
  }

  await prisma.specialist.updateMany({
    where: { workingHours: "09:00 AM – 09:00 PM" },
    data: { workingHours: "7:00 AM – 9:00 PM" },
  });

  await prisma.sqlCache.deleteMany({
    where: {
      key: {
        in: [
          "salon:config",
          "catalog:specialists",
          "catalog:products",
          "catalog:combos",
          "catalog:styles",
          "overview:admin",
          "admin:analytics",
          "stats:unified",
          "stats:monthly",
        ],
      },
    },
  });

  console.log("Database seeded with Admin user, MonthlyStatsCache, and Jai Unisex Salon menu.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
