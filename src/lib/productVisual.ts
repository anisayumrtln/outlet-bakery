import type { Product } from "@/types/bakery";

interface ProductVisual {
  emoji: string;
  bgColor: string;
  localImage: string;
  badge?: string;
  objectPosition?: string;
  altText?: string;
}

const NAME_VISUALS: Array<{ keyword: string; visual: ProductVisual }> = [
  {
    keyword: "cheesecake",
    visual: {
      emoji: "🍰",
      bgColor: "#f3e3d8",
      localImage: "/images/Cheesecakecloudnine.jpeg",
      altText: "Cheesecake Cloud Nine",
    },
  },
  {
    keyword: "brownie",
    visual: {
      emoji: "🍫",
      bgColor: "#e6cdb5",
      localImage: "/images/fudgybrownie.jpeg",
      altText: "Fudgy brownie",
    },
  },
  {
    keyword: "smoked beef",
    visual: {
      emoji: "🥖",
      bgColor: "#f0dcbc",
      localImage: "/images/smoked-beef.jpg",
      badge: "Terlaris",
      altText: "Roti Smoked Beef",
    },
  },
  {
    keyword: "croissant",
    visual: {
      emoji: "🥐",
      bgColor: "#e9c9a0",
      localImage: "/images/croissant.jpg",
      badge: "Terlaris",
      altText: "Croissant renyah",
    },
  },
  {
    keyword: "chocoberry",
    visual: {
      emoji: "🍩",
      bgColor: "#dcc4b6",
      localImage: "/images/donut-chocoberry.jpg",
      badge: "Baru",
      objectPosition: "center 30%",
      altText: "Donat cokelat dengan stroberi dan almond",
    },
  },
  {
    keyword: "baguette",
    visual: {
      emoji: "🥖",
      bgColor: "#d3dbcd",
      localImage: "/images/baguette.jpg",
      objectPosition: "center 30%",
      altText: "Baguette segar dalam keranjang",
    },
  },
  {
    keyword: "cokelat",
    visual: {
      emoji: "🍫",
      bgColor: "#e6cdb5",
      localImage: "/images/roti-cokelat.jpg",
      badge: "Favorit",
      objectPosition: "center 40%",
      altText: "Roti cokelat isi cokelat leleh",
    },
  },
  {
    keyword: "keju",
    visual: {
      emoji: "🧀",
      bgColor: "#f3e3b8",
      localImage: "/images/roti-keju.jpg",
      objectPosition: "center 55%",
      altText: "Roti keju parut",
    },
  },
];

export function getProductVisual(
  product: Pick<Product, "name" | "category">
): ProductVisual {
  const lower = product.name.toLowerCase();
  const matched = NAME_VISUALS.find((entry) => lower.includes(entry.keyword));
  if (matched) return matched.visual;

  if (product.category.toLowerCase().includes("pastry")) {
    return {
      emoji: "🥐",
      bgColor: "#e9c9a0",
      localImage: "/images/croissant.jpg",
    };
  }
  if (product.category === "Minuman") {
    return {
      emoji: "🧋",
      bgColor: "#d9e4d4",
      localImage: "/images/hero.jpg",
    };
  }
  if (product.category.toLowerCase().includes("manis")) {
    return {
      emoji: "🍫",
      bgColor: "#e6cdb5",
      localImage: "/images/roti-cokelat.jpg",
    };
  }
  return {
    emoji: "🍞",
    bgColor: "#f0dcbc",
    localImage: "/images/smoked-beef.jpg",
  };
}

export function getProductImageSrc(
  product: Pick<Product, "name" | "category" | "image_url">
): string {
  if (product.image_url && product.image_url.trim() !== "") {
    return product.image_url.trim();
  }
  return getProductVisual(product).localImage;
}
