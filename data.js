// Dati dell'app: categorie, marche e preferenze aggregate della community (esempio).

const CATEGORIES = [
  { key: "auto", label: "Auto", brands: ["Fiat","BMW","Mercedes","Audi","Toyota","Volkswagen","Ford","Tesla","Ferrari","Lamborghini"] },
  { key: "telefoni", label: "Telefoni", brands: ["Apple","Samsung","Xiaomi","Huawei","Oppo","OnePlus","Google","Motorola","Nokia","Realme"] },
  { key: "vestiti", label: "Vestiti", brands: ["Nike","Adidas","Zara","H&M","Gucci","Prada","Levi's","Tommy Hilfiger","Lacoste","Ralph Lauren"] },
  { key: "scarpe", label: "Scarpe", brands: ["Nike","Adidas","Puma","Converse","Vans","New Balance","Reebok","Timberland","Dr. Martens","Skechers"] },
  { key: "console", label: "Console", brands: ["PlayStation","Xbox","Nintendo","Steam Deck","Sega","Atari","Neo Geo","Ouya","Intellivision","ColecoVision"] }
];

// Preferenze della community (conteggi di esempio). Somma ~100 per categoria.
const COMMUNITY = {
  auto: { "Fiat":18, "BMW":14, "Mercedes":12, "Audi":11, "Toyota":13, "Volkswagen":9, "Ford":7, "Tesla":8, "Ferrari":5, "Lamborghini":3 },
  telefoni: { "Apple":32, "Samsung":24, "Xiaomi":14, "Huawei":8, "Oppo":5, "OnePlus":4, "Google":6, "Motorola":3, "Nokia":2, "Realme":2 },
  vestiti: { "Nike":26, "Adidas":22, "Zara":12, "H&M":10, "Gucci":6, "Prada":4, "Levi's":7, "Tommy Hilfiger":5, "Lacoste":4, "Ralph Lauren":4 },
  scarpe: { "Nike":30, "Adidas":24, "Puma":10, "Converse":9, "Vans":8, "New Balance":6, "Reebok":5, "Timberland":4, "Dr. Martens":3, "Skechers":1 },
  console: { "PlayStation":34, "Xbox":22, "Nintendo":26, "Steam Deck":8, "Sega":4, "Atari":2, "Neo Geo":1, "Ouya":1, "Intellivision":1, "ColecoVision":1 }
};

function communityTotal(catKey) {
  const o = COMMUNITY[catKey];
  let t = 0;
  for (const k in o) t += o[k];
  return t;
}

function communityPercent(catKey, brand) {
  const total = communityTotal(catKey);
  if (!total) return 0;
  return Math.round((COMMUNITY[catKey][brand] || 0) / total * 100);
}