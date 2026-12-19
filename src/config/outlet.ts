/**
 * Konfigurasi informasi Outlet Bakery.
 * Silakan ubah nilai contoh di bawah ini sesuai data toko Anda yang sebenarnya.
 */
export const OUTLET_CONFIG = {
  brandName: "B3 Bakery",
  tagline: "Warm, fresh & fully loafed.",
  pickupWindow: "15.00 – 18.00 WIB",

  atmosphereTitFrom: "Fresh from Oven",
  atmosphereStory:
    "Oven kami nyala jam 5 pagi, lebih rajin dari alarm kamu. Hasilnya berjejer cantik di etalase, siap menggagalkan diet siapa pun yang lewat.",

  // Data kontak & lokasi (nilai contoh — silakan sesuaikan)
  address: "Jl. Slamet Riyadi No. 18, Surakarta",
  location: {
    // Perkiraan pusat Surakarta; ganti dengan koordinat persis outlet.
    latitude: -7.5665,
    longitude: 110.8165,
  },
  openingHours: "Setiap hari, 07.00 – 20.00 WIB (Ambil offline 15.00 – 18.00)",
  whatsappDisplay: "0812-0000-0000",
  whatsappNumber: "6281200000000",
  instagramHandle: "@B3bakery.id",
  instagramUrl: "https://instagram.com/B3bakery.id",
} as const;
