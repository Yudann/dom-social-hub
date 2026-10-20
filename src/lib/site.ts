export const siteConfig = {
  name: "Dom Social Hub",
  url: "https://dom-social.webuildy.id",
  title: "Dom Social Hub | Coffee Shop & Ruang Kreatif di Tangerang",
  description:
    "Coffee shop dan ruang kreatif Dom Social Hub di Pasar Lama, Kota Tangerang. Jelajahi menu kopi, mocktail, frappe, dan makanan, lalu pesan favoritmu online.",
  logo: "/dom-social-hub-logo-transparent.png",
  address: {
    streetAddress:
      "Jl. Kanjeng Dalem No.Pertigaan, RT.003/RW.005, Sukarasa, Kec. Tangerang",
    addressLocality: "Kota Tangerang",
    addressRegion: "Banten",
    postalCode: "15111",
    addressCountry: "ID",
    display:
      "Jl. Kanjeng Dalem No.Pertigaan, RT.003/RW.005, Sukarasa, Kec. Tangerang, Kota Tangerang, Banten 15111",
  },
  coordinates: {
    latitude: -6.173251033311174,
    longitude: 106.63142588465529,
  },
  socials: {
    instagram: "https://www.instagram.com/domsocialhub/",
    tiktok: "https://www.tiktok.com/@dom.social.hub",
  },
} as const;

export const siteMapUrl = `https://www.google.com/maps/search/?api=1&query=${siteConfig.coordinates.latitude}%2C${siteConfig.coordinates.longitude}`;
