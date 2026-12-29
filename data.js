window.GAME_DATA = {
  temples: [
    {
      id: "srisailam",
      name: "Srisailam Mallikarjuna",
      state: "Andhra Pradesh",
      style: "gopuram",
      note: "Nestled in the misty Nallamala hills, one of the sacred twelve Jyotirlingas.",
      blessing: "Om Namah Shivaya · Calm hills, clear mind."
    },
    {
      id: "kedarnath",
      name: "Kedarnath Temple",
      state: "Uttarakhand",
      style: "himalayan",
      note: "High in the snow-crowned Himalayas where the first sunrise turns stone into gold.",
      blessing: "Har Har Mahadev · Strength like the mountains."
    },
    {
      id: "kashi",
      name: "Kashi Vishwanath",
      state: "Uttar Pradesh",
      style: "nagara",
      note: "Golden spires glowing above the timeless morning ghats of Varanasi.",
      blessing: "Shubh Prabhat · Peace at the heart of the dawn."
    },
    {
      id: "somnath",
      name: "Somnath Temple",
      state: "Gujarat",
      style: "nagara",
      note: "Standing tall where the Arabian Sea meets the first amber rays of day.",
      blessing: "Eternal calm, like waves at sunrise."
    },
    {
      id: "rameswaram",
      name: "Ramanathaswamy Temple",
      state: "Tamil Nadu",
      style: "gopuram",
      note: "Monumental corridors and sea breeze greeting the morning prayers.",
      blessing: "Grace in every corridor of today."
    },
    {
      id: "brihadeeswarar",
      name: "Brihadeeswarar Temple",
      state: "Tamil Nadu",
      style: "gopuram",
      note: "Granite perfection sculpted over a thousand years ago, glowing at dawn.",
      blessing: "Steady, timeless focus for Priya today."
    },
    {
      id: "mahakaleshwar",
      name: "Mahakaleshwar",
      state: "Madhya Pradesh",
      style: "nagara",
      note: "Renowned for the sacred dawn Bhasma Aarti in ancient Ujjain.",
      blessing: "Jai Shri Mahakal · Fearless energy."
    },
    {
      id: "murudeshwar",
      name: "Murudeshwar Temple",
      state: "Karnataka",
      style: "coastal",
      note: "A serene towering Shiva statue gazing out across the golden coastal horizon.",
      blessing: "Wide horizons, zero stress."
    },
    {
      id: "trimbakeshwar",
      name: "Trimbakeshwar Temple",
      state: "Maharashtra",
      style: "nagara",
      note: "Black basalt beauty framed by Brahmagiri hills and soft morning mist.",
      blessing: "Pure black stone, serene sunrise glow."
    },
    {
      id: "adiyogi",
      name: "Velliangiri · Adiyogi",
      state: "Tamil Nadu",
      style: "adiyogi",
      note: "Sleek jet-black stillness meeting the soft hills and glowing dawn sky.",
      blessing: "Stillness inside, unstoppable drive outside."
    }
  ],

  cars: [
    {
      id: "stealth-sedan",
      name: "Stealth Sedan",
      subtitle: "Office Cab · Matte Black",
      price: 0,
      bodyColor: "#0e0f13",
      shineColor: "#2e323d",
      trimColor: "#f5c46b",
      headlight: "#fff1c6",
      speedBonus: 1.0,
      handling: 1.0
    },
    {
      id: "obsidian-suv",
      name: "Obsidian SUV",
      subtitle: "Command Height · Gloss Black",
      price: 120,
      bodyColor: "#08090c",
      shineColor: "#3a404f",
      trimColor: "#ff9e43",
      headlight: "#ffe4b5",
      speedBonus: 1.08,
      handling: 1.08,
      isSuv: true
    },
    {
      id: "midnight-coupe",
      name: "Midnight Coupe",
      subtitle: "Low & Sleek · Carbon Black",
      price: 260,
      bodyColor: "#111216",
      shineColor: "#4f5565",
      trimColor: "#e8ecf4",
      headlight: "#f2f8ff",
      speedBonus: 1.18,
      handling: 1.16,
      isCoupe: true
    },
    {
      id: "rebel-gt",
      name: "Rebel GT Black",
      subtitle: "Prabhas Fan Spec · Royal Gold",
      price: 420,
      bodyColor: "#060608",
      shineColor: "#3d3324",
      trimColor: "#ffd270",
      headlight: "#ffd884",
      speedBonus: 1.24,
      handling: 1.22,
      isCoupe: true
    },
    {
      id: "shiva-apex",
      name: "Nocturne Hyper",
      subtitle: "Triple-Black · Amber Halo",
      price: 650,
      bodyColor: "#040406",
      shineColor: "#2d2a32",
      trimColor: "#ff8c3a",
      headlight: "#ffdfa8",
      speedBonus: 1.32,
      handling: 1.28,
      isHyper: true
    }
  ],

  billboards: [
    { top: "REBEL STAR", main: "PRABHAS", sub: "MASS · GRACE · SUNRISE" },
    { top: "DARLING VIBES", main: "PRABHAS", sub: "BIG SCREEN ENERGY" },
    { top: "ROYAL ENTRY", main: "PRABHAS", sub: "MATTE BLACK MOOD" },
    { top: "CELEBRATING", main: "PRABHAS", sub: "FAN DRIVE HIGHWAY" },
    { top: "ICONIC AURA", main: "PRABHAS", sub: "NEVER MISS A SHOW" }
  ],

  workTasks: [
    { label: "Morning Mail", icon: "✉", points: 22 },
    { label: "Design Deck", icon: "◆", points: 26 },
    { label: "Team Sync", icon: "◎", points: 24 },
    { label: "Ship Update", icon: "▲", points: 28 },
    { label: "Quick Notes", icon: "≡", points: 20 },
    { label: "Final Review", icon: "✓", points: 26 }
  ],

  chats: [
    {
      speaker: "Ananya",
      color: "#f5c46b",
      line: "Priya! That black cab entry looked straight out of a Prabhas teaser today.",
      choices: [
        { text: "Black cars + morning sunrise = unbeatable", reply: "Facts! Pure Rebel Star highway energy.", coins: 20, mood: 15 },
        { text: "Wait till you see the sunset drive home!", reply: "Save me a window seat sometime!", coins: 15, mood: 18 }
      ]
    },
    {
      speaker: "Karthik",
      color: "#ff9e5e",
      line: "Long weekend coming up! Road trip plan—beach or hills?",
      choices: [
        { text: "Sunrise darshan at Srisailam temple", reply: "Yes! Peaceful hills and temple bells at dawn.", coins: 25, mood: 20 },
        { text: "Long black-car drive to Kedarnath", reply: "Legendary plan! Om Namah Shivaya!", coins: 25, mood: 20 }
      ]
    },
    {
      speaker: "Meera",
      color: "#e6ecf5",
      line: "Movie night tonight—what are we putting on?",
      choices: [
        { text: "A Prabhas classic, zero debate!", reply: "Popcorn ready! Darling forever!", coins: 22, mood: 22 },
        { text: "Action scenes + filter coffee", reply: "That's the dream evening right there.", coins: 18, mood: 18 }
      ]
    },
    {
      speaker: "Ananya",
      color: "#f5c46b",
      line: "You always look so peaceful after your morning commute. What's the secret?",
      choices: [
        { text: "Caught the golden sunrise & temple bell", reply: "Honestly the best way to start the day.", coins: 24, mood: 20 },
        { text: "Matte black outfit + great coffee", reply: "All black never misses!", coins: 20, mood: 16 }
      ]
    },
    {
      speaker: "Karthik",
      color: "#ff9e5e",
      line: "If you could pick any dream car in the showroom, what colour?",
      choices: [
        { text: "Obsidian black. Always black.", reply: "Gloss or matte, nothing touches black!", coins: 22, mood: 18 },
        { text: "Stealth black with warm gold trim", reply: "Proper luxury vibes, Priya!", coins: 24, mood: 20 }
      ]
    },
    {
      speaker: "Meera",
      color: "#e6ecf5",
      line: "Have you seen sunrise photos of Kashi Vishwanath and Somnath?",
      choices: [
        { text: "So serene, they're on my temple list!", reply: "Every Shiva temple in India has its own magic.", coins: 25, mood: 22 },
        { text: "Adding Murudeshwar coast too!", reply: "Ocean + sunrise + Shiva = pure peace.", coins: 24, mood: 20 }
      ]
    }
  ]
};
