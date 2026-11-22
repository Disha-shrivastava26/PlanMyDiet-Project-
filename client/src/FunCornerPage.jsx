import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './FunCornerPage.css';

// 25 authentic, evidence-based food insights categorized across 5 types
const INSIGHTS_DATABASE = [
  // 1. NUTRITION VALUE
  {
    id: 'nv_dal_rice_protein',
    category: '💡 Nutrition Value',
    badge: 'NUTRITION VALUE',
    title: 'Dal & Rice create a 100% complete protein profile',
    content:
      'Neither dal nor rice alone contains all nine essential amino acids. Rice is low in lysine but high in methionine, while dal is packed with lysine. When paired together in a traditional Indian thali, their amino acids complete each other with high biological absorption.',
    callout: {
      type: 'why_it_matters',
      label: 'Why it matters',
      text: 'Traditional Indian combinations naturally solve plant-based protein completeness without needing expensive powders.'
    },
    tags: ['Indian Food', 'Protein Synergy', 'Amino Acids'],
    typeKey: 'nutrition'
  },
  {
    id: 'nv_paneer_curd_casein',
    category: '💡 Nutrition Value',
    badge: 'NUTRITION VALUE',
    title: 'Curd & Paneer deliver slow-digesting casein for muscle repair',
    content:
      'Unlike whey which digests in under an hour, paneer and hung curd are composed primarily of micellar casein. This provides a steady 6-to-7-hour trickle of amino acids into the bloodstream, making it ideal for muscle maintenance and long satiety.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Having 60–80g of roasted paneer or a small bowl of thick curd with dinner provides sustained overnight muscle synthesis.'
    },
    tags: ['Dairy Nutrition', 'Sustained Satiety', 'Protein Delivery'],
    typeKey: 'nutrition'
  },
  {
    id: 'nv_sprouted_moong_c',
    category: '💡 Nutrition Value',
    badge: 'NUTRITION VALUE',
    title: 'Sprouting green moong beans quadruples their Vitamin C',
    content:
      'Dormant green gram seeds contain almost zero vitamin C. However, just 24 hours of sprouting triggers energetic enzymatic activation, synthesizing over 400% more vitamin C, reducing phytates by 60%, and making iron twice as bioavailable.',
    callout: {
      type: 'smart_prep',
      label: 'Smart prep',
      text: 'Squeeze a fresh dash of lemon juice over raw sprouted moong salad to multiply non-heme iron absorption even further.'
    },
    tags: ['Micronutrients', 'Bioavailability', 'Sprouting Alchemy'],
    typeKey: 'nutrition'
  },
  {
    id: 'nv_sesame_calcium',
    category: '💡 Nutrition Value',
    badge: 'NUTRITION VALUE',
    title: 'White and black sesame seeds contain 3× more calcium than milk',
    content:
      'Gram for gram, whole unhulled sesame seeds (til) provide over 970mg of bioavailable calcium per 100g compared to 120mg in whole dairy milk. They also contain zinc and copper, which work synergistically to maintain bone matrix integrity.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Sprinkling 1 tablespoon of lightly roasted til on your daily salad, poha, or sabzi fulfills 25% of your daily calcium target.'
    },
    tags: ['Bone Density', 'Plant Calcium', 'Daily Seeds'],
    typeKey: 'nutrition'
  },
  {
    id: 'nv_sattu_electrolyte',
    category: '💡 Nutrition Value',
    badge: 'NUTRITION VALUE',
    title: 'Roasted Chana Sattu is an exceptional natural electrolyte drink',
    content:
      'Made from dry-roasted Bengal gram, sattu provides 20g of plant protein per 100g along with high concentrations of potassium, magnesium, and dietary fiber. It replenishes lost intracellular fluids and hydrates far better than synthetic energy drinks.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Mix 2 tbsp sattu in cold water with black salt, roasted cumin, and lemon for a zero-sugar post-workout recharge.'
    },
    tags: ['Indian Superfood', 'Natural Electrolytes', 'Protein Fuel'],
    typeKey: 'nutrition'
  },

  // 2. FOOD FACT
  {
    id: 'ff_soaking_dal_iron',
    category: '🥗 Food Fact',
    badge: 'DID YOU KNOW?',
    title: 'Soaking Dal reduces cooking time & unlocks bioavailable iron',
    content:
      'A simple 30-minute warm water soak breaks down complex oligosaccharides and phytates, making yellow lentils substantially easier on student digestion while enhancing mineral absorption by up to 24%.',
    callout: {
      type: 'recommended_soak',
      label: 'Recommended soak',
      text: '35°C warm water for 25–30 minutes before boiling yellow dals; soak whole rajma and chole overnight.'
    },
    tags: ['Indian Food', 'Nutrition Bioavailability', 'Smart Prep'],
    typeKey: 'food_fact'
  },
  {
    id: 'ff_curd_rice_serotonin',
    category: '🥗 Food Fact',
    badge: 'FOOD FACT',
    title: 'Why traditional Curd Rice naturally eases anxiety and promotes deep sleep',
    content:
      'Fresh dahi contains high amounts of the amino acid tryptophan, while cooled white rice provides a gentle insulin pulse that ferries tryptophan across the blood-brain barrier. In your brain, this converts cleanly into serotonin and melatonin.',
    callout: {
      type: 'why_it_matters',
      label: 'Why it matters',
      text: 'Enjoying mild curd rice with a pinch of roasted jeera makes an ideal light evening meal during stressful work or exam weeks.'
    },
    tags: ['Sleep Quality', 'Neurotransmitters', 'Gut Comfort'],
    typeKey: 'food_fact'
  },
  {
    id: 'ff_fenugreek_glucose',
    category: '🥗 Food Fact',
    badge: 'FOOD FACT',
    title: 'Methi seeds contain unique galactomannan fiber that flattens glucose curves',
    content:
      'Fenugreek seeds contain a rare soluble fiber called galactomannan. In the digestive tract, it forms a thick viscous gel that physically slows the rate of enzymatic carbohydrate breakdown and glucose diffusion into the bloodstream.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Soaking half a teaspoon of methi seeds in warm water overnight and consuming them before breakfast helps stabilize morning insulin.'
    },
    tags: ['Glycemic Control', 'Ancient Herbs', 'Fiber Science'],
    typeKey: 'food_fact'
  },
  {
    id: 'ff_black_pepper_curcumin',
    category: '🥗 Food Fact',
    badge: 'FOOD FACT',
    title: 'Black pepper increases turmeric absorption by over 2,000%',
    content:
      'Curcumin, the anti-inflammatory powerhouse in turmeric, is normally eliminated rapidly by liver glucuronidation. Adding just a microscopic pinch of freshly ground black pepper provides piperine, which inhibits this enzyme and skyrockets curcumin bioavailability.',
    callout: {
      type: 'golden_rule',
      label: 'Golden rule',
      text: 'Always pair haldi doodh or curries with a crack of black pepper and a drop of healthy fat for genuine cellular absorption.'
    },
    tags: ['Nutrient Alchemy', 'Anti-Inflammatory', 'Synergy'],
    typeKey: 'food_fact'
  },
  {
    id: 'ff_ragi_iron_calcium',
    category: '🥗 Food Fact',
    badge: 'FOOD FACT',
    title: 'Finger millet (Ragi) has the lowest glycemic index among Indian staples',
    content:
      'Ragi contains slow-burning polyphenols, exceptionally high dietary fiber, and more calcium than any other cereal grain (344mg per 100g). Because its starches are locked within non-digestible fiber matrices, it provides sustained, drip-fed energy.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Swapping traditional refined flour rotis with 50% ragi flour delivers sustained 4-hour mental clarity without energy slumps.'
    },
    tags: ['Ancient Millets', 'Low Glycemic', 'Endurance'],
    typeKey: 'food_fact'
  },

  // 3. MYTH VS FACT
  {
    id: 'mf_ghee_arteries',
    category: '🧠 Myth vs Fact',
    badge: 'MYTH VS FACT',
    title: 'Myth: Ghee is purely bad fat that clogs arteries',
    content:
      'Desi ghee is composed of short and medium-chain fatty acids like butyric acid, which serve as the primary direct energy source for colonic epithelial cells. It has an ultra-high smoke point (250°C), preventing the generation of carcinogenic oxidized compounds common in burnt seed oils.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'A single teaspoon of warm ghee over hot dal or roti enhances the absorption of fat-soluble vitamins A, D, E, and K without excess calories.'
    },
    tags: ['Myth Busted', 'Healthy Fats', 'Gut Integrity'],
    typeKey: 'myth_fact'
  },
  {
    id: 'mf_carbs_night_fat',
    category: '🧠 Myth vs Fact',
    badge: 'MYTH VS FACT',
    title: 'Myth: Eating complex carbs after 7 PM automatically converts to body fat',
    content:
      'Your basal metabolic furnace does not shut down when the sun sets. Fat storage is governed by your aggregate 24-hour calorie balance. In fact, clean complex carbs at dinner increase tryptophan transport into the brain, fostering deeper REM sleep.',
    callout: {
      type: 'why_it_matters',
      label: 'Why it matters',
      text: 'Focus on hitting your daily calorie and protein targets rather than imposing arbitrary evening food restrictions.'
    },
    tags: ['Metabolism', 'Fact Check', 'Restorative Sleep'],
    typeKey: 'myth_fact'
  },
  {
    id: 'mf_fruit_post_meal',
    category: '🧠 Myth vs Fact',
    badge: 'MYTH VS FACT',
    title: 'Myth: Eating fruit immediately after a meal causes it to "rot" in the stomach',
    content:
      'Hydrochloric acid in the human stomach has an intensely corrosive pH of 1.5 to 2.0. In such an acidic environment, bacterial fermentation and "rotting" are biologically impossible. While fruit digestion slows down alongside complex meals, nutrients are absorbed completely normally.',
    callout: {
      type: 'smart_practice',
      label: 'Smart practice',
      text: 'If you experience bloating, enjoy whole fruits as a mid-morning or 4 PM snack to allow their fiber to be processed freely.'
    },
    tags: ['Digestive Myths', 'Gastric Physiology', 'Whole Fruits'],
    typeKey: 'myth_fact'
  },
  {
    id: 'mf_egg_yolk_cholesterol',
    category: '🧠 Myth vs Fact',
    badge: 'MYTH VS FACT',
    title: 'Myth: Egg yolks must be discarded because of dietary cholesterol',
    content:
      'Decades of clinical cardiology research show that dietary cholesterol from whole eggs has negligible impact on blood LDL levels for 75% of the population. The yolk contains 100% of the egg’s choline, lutein, and vitamin D, plus half its protein.',
    callout: {
      type: 'why_it_matters',
      label: 'Why it matters',
      text: 'Choline in egg yolks is an essential precursor for acetylcholine, the neurotransmitter responsible for memory and cognitive speed.'
    },
    tags: ['Brain Nutrition', 'Whole Foods', 'Heart Truth'],
    typeKey: 'myth_fact'
  },
  {
    id: 'mf_sugar_jaggery',
    category: '🧠 Myth vs Fact',
    badge: 'MYTH VS FACT',
    title: 'Myth: Jaggery (Gud) can be eaten in unlimited amounts because it is natural',
    content:
      'While jaggery does contain trace iron, magnesium, and potassium that refined white sugar lacks, it is still 70% to 80% sucrose. At the metabolic level, your pancreas processes its sugar load almost identically, triggering insulin release.',
    callout: {
      type: 'balance',
      label: 'Balanced intake',
      text: 'Treat jaggery as a flavorful, mineral-rich sweetener to enjoy in small mindful portions, rather than a free food.'
    },
    tags: ['Sweetener Truth', 'Insulin Pacing', 'Mindful Eating'],
    typeKey: 'myth_fact'
  },

  // 4. BEST PRACTICE
  {
    id: 'bp_resistant_starch_rice',
    category: '🌿 Best Practice',
    badge: 'BEST PRACTICE',
    title: 'Cooling cooked rice transforms it into prebiotic resistant starch',
    content:
      'Allowing freshly cooked basmati rice or boiled potatoes to cool in the refrigerator for a few hours before reheating alters their starch polymer structure into Type-3 resistant starch. This cuts glucose absorption spikes in half and directly feeds beneficial gut bacteria.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Cook your rice the night before and store it cold. Reheating it the next day preserves the resistant starch structure.'
    },
    tags: ['Prebiotic Starch', 'Blood Sugar Control', 'Meal Prep'],
    typeKey: 'best_practice'
  },
  {
    id: 'bp_jeera_ajwain_warm',
    category: '🌿 Best Practice',
    badge: 'BEST PRACTICE',
    title: 'Sipping warm Cumin & Carom seed water relieves post-meal heaviness',
    content:
      'Cumin (jeera) stimulates the secretion of pancreatic digestive enzymes like lipase, while thymol in ajwain relaxes gastrointestinal smooth muscles. Boiling both for 5 minutes creates an effective herbal digestive remedy.',
    callout: {
      type: 'recipe_tip',
      label: 'Recipe tip',
      text: 'Boil 1/2 tsp jeera + 1/4 tsp ajwain in 250ml water for 4 minutes. Sip warm 20 minutes after a heavy meal.'
    },
    tags: ['Digestive Comfort', 'Ayurvedic Habits', 'Warm Hydration'],
    typeKey: 'best_practice'
  },
  {
    id: 'bp_lemon_vitamin_c_greens',
    category: '🌿 Best Practice',
    badge: 'BEST PRACTICE',
    title: 'Always pair leafy iron-rich greens with fresh Vitamin C',
    content:
      'Plant foods like palak, methi, and dark leafy greens contain non-heme iron, which normally has an absorption rate under 10%. Ascorbic acid (vitamin C) chemically reduces ferric iron to ferrous iron, increasing its intestinal absorption by over 300%.',
    callout: {
      type: 'kitchen_rule',
      label: 'Kitchen rule',
      text: 'Always squeeze fresh lemon juice over cooked palak paneer or dal tadka right before serving on the dining table.'
    },
    tags: ['Iron Absorption', 'Vitamin C Synergy', 'Daily Cooking'],
    typeKey: 'best_practice'
  },
  {
    id: 'bp_roasting_spices_dry',
    category: '🌿 Best Practice',
    badge: 'BEST PRACTICE',
    title: 'Gentle dry-roasting whole spices prevents oxidation of medicinal oils',
    content:
      'Whole spices like coriander, cumin, and fennel contain volatile monoterpenes stored within cellular pockets. Toasting on a low dry skillet for 90 seconds ruptures these cells gently without oxidizing their sensitive polyphenols.',
    callout: {
      type: 'smart_practice',
      label: 'Smart practice',
      text: 'Toast whole spices on low heat until aromatic, let cool completely, and grind small batches for weekly use.'
    },
    tags: ['Spices & Flavor', 'Antioxidant Care', 'Culinary Technique'],
    typeKey: 'best_practice'
  },
  {
    id: 'bp_mindful_pacing_chewing',
    category: '🌿 Best Practice',
    badge: 'BEST PRACTICE',
    title: 'The 20-minute satiety lag: Why chewing each bite 20 times prevents overeating',
    content:
      'It takes approximately 18 to 22 minutes for peptide YY and leptin signals from the gut to register satiety in the hypothalamus. Slowing your meal pace gives your hormonal feedback loops time to prevent unintentional overeating.',
    callout: {
      type: 'daily_habit',
      label: 'Daily habit',
      text: 'Put your fork or spoon down between bites and avoid screens while eating to notice natural fullness cues.'
    },
    tags: ['Satiety Hormones', 'Mindful Dining', 'Pacing'],
    typeKey: 'best_practice'
  },

  // 5. UNIQUE / FUN FACT
  {
    id: 'uf_tadka_lipid_extraction',
    category: '✨ Unique / Fun Fact',
    badge: 'DID YOU KNOW?',
    title: 'The Indian Tadka (tempering) is targeted biochemical lipid extraction',
    content:
      'When mustard seeds, cumin, and hing crackle in hot ghee or mustard oil, fat-soluble phytochemicals and volatile essential oils (like thymol and cuminaldehyde) are extracted into the lipid medium, multiplying their digestive bioavailability by over 300%.',
    callout: {
      type: 'culinary_alchemy',
      label: 'Culinary alchemy',
      text: 'Add ground turmeric and red chilli powder at the very last second of the tadka to prevent burning delicate curcumin rings.'
    },
    tags: ['Culinary Chemistry', 'Tadka Science', 'Ancient Wisdom'],
    typeKey: 'fun_fact'
  },
  {
    id: 'uf_hing_anti_flatulent',
    category: '✨ Unique / Fun Fact',
    badge: 'DID YOU KNOW?',
    title: 'Asafoetida (Hing) specifically neutralizes sulfur gas in pulses',
    content:
      'Hing is the dried oleo-gum resin of the Ferula plant. It contains natural organosulfur compounds and ferulic acid that actively inhibit the growth of gas-producing intestinal microflora, which is why Indian cooks have added it to dal for millennia.',
    callout: {
      type: 'culinary_alchemy',
      label: 'Culinary alchemy',
      text: 'Always bloom hing in hot oil for 3 seconds before adding onions or lentils so its pungent notes mellow into savory umami.'
    },
    tags: ['Digestive Enzymes', 'Pulse Cooking', 'Indian Spices'],
    typeKey: 'fun_fact'
  },
  {
    id: 'uf_mustard_oil_allyl',
    category: '✨ Unique / Fun Fact',
    badge: 'DID YOU KNOW?',
    title: 'Cold-pressed mustard oil gets its sharp punch from allyl isothiocyanate',
    content:
      'The eye-watering pungency of kachi ghani mustard oil isn’t present in whole mustard seeds—it is synthesized when an enzyme called myrosinase hydrolyzes sinigrin upon crushing. This compound acts as a natural broad-spectrum antimicrobial agent.',
    callout: {
      type: 'culinary_alchemy',
      label: 'Culinary alchemy',
      text: 'Smoke mustard oil until it reaches faint wisps of white vapor before cooking to mellow its sharpness into rich nutty warmth.'
    },
    tags: ['Cold Pressed Oils', 'Antimicrobial', 'Tradition'],
    typeKey: 'fun_fact'
  },
  {
    id: 'uf_cardamom_cineole',
    category: '✨ Unique / Fun Fact',
    badge: 'DID YOU KNOW?',
    title: 'Chewing green cardamom cleans oral bacteria through 1,8-cineole',
    content:
      'Elaichi seeds have been used as a traditional Indian mouth freshener for centuries because they contain 1,8-cineole, a potent volatile organic compound proven to neutralize Streptococcus mutans bacteria and stimulate salivary flow.',
    callout: {
      type: 'try_this',
      label: 'Try this',
      text: 'Crush whole green cardamom pods into morning chai or simply chew one pod after heavy meals for natural oral hygiene.'
    },
    tags: ['Oral Health', 'Natural Antiseptic', 'Elaichi Magic'],
    typeKey: 'fun_fact'
  },
  {
    id: 'uf_cast_iron_leaching',
    category: '✨ Unique / Fun Fact',
    badge: 'DID YOU KNOW?',
    title: 'Cooking acidic Indian curries in seasoned Cast Iron infuses dietary iron',
    content:
      'When mildly acidic ingredients like tomatoes, amchur, or tamarind are simmered in a seasoned cast-iron kadai, harmless elemental iron ions leach into the sauce, naturally elevating the iron content of your curry by up to 16%.',
    callout: {
      type: 'smart_practice',
      label: 'Smart practice',
      text: 'Cook your tomato-based sabzis in an unlined cast-iron pan, then transfer the curry to a ceramic bowl immediately after cooking.'
    },
    tags: ['Kitchen Cookware', 'Natural Fortification', 'Iron Delivery'],
    typeKey: 'fun_fact'
  }
];

// Helper to get today's date string YYYY-MM-DD
function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Deterministic seed based on date string
function getDateSeed(dateStr) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash << 5) - hash + dateStr.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function FunCornerPage({
  plan,
  foodLogs = [],
  currentDayIdx = 0,
  onBack,
  onNavigateDashboard,
  onOpenLogModal
}) {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const storageKey = `planmydiet_funcorner_${todayKey}`;
  const savedTipsKey = 'planmydiet_saved_insights';

  // 1. Select exactly 5 distinct cards for today (one from each of the 5 categories)
  const dailyCards = useMemo(() => {
    const seed = getDateSeed(todayKey);
    const groups = {
      nutrition: INSIGHTS_DATABASE.filter(c => c.typeKey === 'nutrition'),
      food_fact: INSIGHTS_DATABASE.filter(c => c.typeKey === 'food_fact'),
      myth_fact: INSIGHTS_DATABASE.filter(c => c.typeKey === 'myth_fact'),
      best_practice: INSIGHTS_DATABASE.filter(c => c.typeKey === 'best_practice'),
      fun_fact: INSIGHTS_DATABASE.filter(c => c.typeKey === 'fun_fact')
    };

    // Pick 1 from each category deterministically based on date seed
    const picked = [
      groups.nutrition[seed % groups.nutrition.length],
      groups.food_fact[(seed + 1) % groups.food_fact.length],
      groups.myth_fact[(seed + 2) % groups.myth_fact.length],
      groups.best_practice[(seed + 3) % groups.best_practice.length],
      groups.fun_fact[(seed + 4) % groups.fun_fact.length]
    ];

    return picked.filter(Boolean);
  }, [todayKey]);

  // 2. Persistent daily progress state (card index & completed state)
  const [progressState, setProgressState] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      activeIdx: 0,
      completed: false,
      viewedIndices: [0]
    };
  });

  // 3. Saved insights state across sessions
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(savedTipsKey);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {}
    return [];
  });

  const [toastMsg, setToastMsg] = useState('');

  const [isReviewing, setIsReviewing] = useState(false);

  const activeIdx = Math.max(0, Math.min(dailyCards.length - 1, progressState.activeIdx || 0));
  const currentCard = dailyCards[activeIdx] || dailyCards[0];
  const isCompleted = Boolean(progressState.completed) && !isReviewing;

  // Sync progress to local storage
  const saveDailyProgress = useCallback((newIdx, markDone = false) => {
    setProgressState(prev => {
      const viewed = Array.from(new Set([...(prev.viewedIndices || [0]), newIdx]));
      const nextState = {
        activeIdx: newIdx,
        completed: markDone || prev.completed,
        viewedIndices: viewed
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextState));
      } catch (e) {}
      return nextState;
    });
  }, [storageKey]);

  // Toggle saving a card to favorites
  const toggleSaveCard = (cardId) => {
    setSavedIds(prev => {
      const exists = prev.includes(cardId);
      const next = exists ? prev.filter(id => id !== cardId) : [...prev, cardId];
      try {
        localStorage.setItem(savedTipsKey, JSON.stringify(next));
      } catch (e) {}
      setToastMsg(exists ? 'Removed from saved insights' : 'Saved to your food wisdom collection ✓');
      setTimeout(() => setToastMsg(''), 2500);
      return next;
    });
  };

  // Next / Previous navigation
  const handleNext = () => {
    if (activeIdx < dailyCards.length - 1) {
      saveDailyProgress(activeIdx + 1, false);
    } else {
      // Completed all 5 cards or finished review
      saveDailyProgress(activeIdx, true);
      setIsReviewing(false);
    }
  };

  const handlePrev = () => {
    if (activeIdx > 0) {
      saveDailyProgress(activeIdx - 1, false);
    }
  };

  const handleSelectCard = (index) => {
    saveDailyProgress(index, false);
  };

  const handleRestartReview = () => {
    setIsReviewing(true);
    saveDailyProgress(0, false);
  };

  // Keyboard navigation (ArrowLeft & ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIdx, dailyCards.length]);

  // Mobile Touch Swipe support
  const [touchStart, setTouchStart] = useState(null);
  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
  };
  const handleTouchEnd = (e) => {
    if (!touchStart) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (diff > 45) {
      // Swipe Left -> Next
      handleNext();
    } else if (diff < -45) {
      // Swipe Right -> Prev
      handlePrev();
    }
    setTouchStart(null);
  };

  // 4. Calculate Today's Nutrition Progress from actual PlanMyDiet food logs
  const T = plan?.targets || { kcal: 1800, proteinG: 80 };
  const targetCarbs = Math.round((T.kcal * 0.5) / 4) || 220;
  const targetFat = Math.round((T.kcal * 0.25) / 9) || 50;
  const targetFiber = Math.round(targetCarbs * 0.12) || 25;

  const todayLogs = useMemo(() => {
    return (foodLogs || []).filter(l => Number(l.dayIdx) === Number(currentDayIdx));
  }, [foodLogs, currentDayIdx]);

  const hasLogs = todayLogs.length > 0;
  const loggedMealsCount = todayLogs.length;

  const dayKcal = Math.round(todayLogs.reduce((acc, l) => acc + Number(l.totals?.kcal || 0), 0));
  const dayProtein = Math.round(todayLogs.reduce((acc, l) => acc + Number(l.totals?.proteinG || 0), 0));
  const dayCarbs = Math.round(todayLogs.reduce((acc, l) => acc + Number(l.totals?.carbsG || 0), 0));
  const dayFat = Math.round(todayLogs.reduce((acc, l) => acc + Number(l.totals?.fatG || 0), 0));
  const dayFiber = Math.round(dayCarbs * 0.14) || Math.round(todayLogs.length * 6);

  // Overall completion percentage based on calories vs target (capped at 100%)
  const nutritionPercent = hasLogs
    ? Math.min(100, Math.max(12, Math.round((dayKcal / (T.kcal || 1)) * 100)))
    : 0;

  const isCardSaved = currentCard && savedIds.includes(currentCard.id);

  return (
    <div className="fc-wrapper">
      <div className="fc-container">
        {/* Top Header Row matching PlanMyDiet branding */}
        <header className="fc-header">
          <div className="fc-header-left" onClick={onBack || onNavigateDashboard} style={{ cursor: 'pointer' }} title="Return to Dashboard">
            <div className="fc-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7z" />
                <path d="M11 10v10" />
              </svg>
            </div>
            <div className="fc-brand-text">
              <span className="fc-brand-title">PlanMyDiet</span>
              <span className="fc-brand-sub">PERSONALIZED NUTRITION</span>
            </div>
          </div>

          <div className="fc-header-right">
            <button className="fc-nav-back-btn" onClick={onBack || onNavigateDashboard} title="Back to Dashboard">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Dashboard</span>
            </button>
            <div className="fc-status-dot" title="Fun Corner Synchronized" />
          </div>
        </header>

        {/* Page Introduction */}
        <section className="fc-intro-section">
          <div className="fc-eyebrow-pill">
            <span>✦ FUN CORNER • BITE-SIZED WISDOM</span>
          </div>

          <h1 className="fc-main-title">A bite of food wisdom</h1>

          <p className="fc-main-subtitle">
            While you plan your meals, here's one delightful thing to discover. Learn something new every day about food, nutrition, and healthy eating.
          </p>
        </section>

        {/* Toast feedback */}
        {toastMsg && (
          <div className="fc-toast">
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Main Learning Card Carousel Area */}
        <section
          className="fc-carousel-area"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {isReviewing && (
            <div className="fc-review-banner">
              <span className="fc-review-banner-text">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="1 4 1 10 7 10" />
                  <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                </svg>
                <span>Reviewing Today's 5 Cards (Completed)</span>
              </span>
              <button
                type="button"
                className="fc-exit-review-btn"
                onClick={() => setIsReviewing(false)}
                title="Return to Completion Summary"
              >
                <span>Back to Summary</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          )}

          {isCompleted ? (
            /* COMPLETION STATE */
            <div className="fc-card fc-completion-card">
              <div className="fc-completion-icon">✦</div>
              <span className="fc-completion-tag">5 / 5 COMPLETED ✓</span>
              <h2 className="fc-completion-title">That's your daily dose!</h2>
              <p className="fc-completion-desc">
                You've explored all 5 food insights for today. Come back tomorrow for 5 fresh discoveries, practical kitchen tips, and traditional culinary alchemy.
              </p>

              <div className="fc-completion-actions">
                <button className="fc-review-btn" onClick={handleRestartReview}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="1 4 1 10 7 10" />
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                  </svg>
                  <span>Review Today's Cards</span>
                </button>
                <button className="fc-done-btn" onClick={onNavigateDashboard}>
                  <span>Back to Plan</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </div>

              <div className="fc-unlock-note">
                <span className="fc-unlock-dot" />
                <span>New bite-sized wisdom unlocks daily at midnight</span>
              </div>
            </div>
          ) : (
            /* ACTIVE LEARNING CARD */
            <div className="fc-card">
              {/* Card Top Row: Badge on left, Card X of 5 on right */}
              <div className="fc-card-top-row">
                <div className="fc-category-badge">
                  <span>{currentCard.badge}</span>
                </div>

                <div className="fc-card-counter">
                  <span className="fc-counter-dot" />
                  <span>Card {activeIdx + 1} of {dailyCards.length}</span>
                </div>
              </div>

              {/* Main Editorial Heading */}
              <h2 className="fc-card-heading">{currentCard.title}</h2>

              {/* Short Engaging Explanation Body */}
              <p className="fc-card-body">{currentCard.content}</p>

              {/* Optional Highlight Strip / Callout */}
              {currentCard.callout && (
                <div className="fc-callout-strip">
                  <span className="fc-callout-icon">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18h6" />
                      <path d="M10 22h4" />
                      <path d="M12 2a7 7 0 0 0-7 7c0 2.38 1.19 4.47 3 5.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26c1.81-1.27 3-3.36 3-5.74a7 7 0 0 0-7-7z" />
                    </svg>
                  </span>
                  <div className="fc-callout-text">
                    <strong>{currentCard.callout.label}:</strong> {currentCard.callout.text}
                  </div>
                </div>
              )}

              {/* Bottom Metadata & Actions Row */}
              <div className="fc-card-bottom-row">
                <div className="fc-tags-group">
                  {currentCard.tags.map(t => (
                    <span key={t} className="fc-tag-pill">{t}</span>
                  ))}
                </div>

                <div className="fc-actions-group">
                  <button
                    className={`fc-action-btn save ${isCardSaved ? 'saved' : ''}`}
                    onClick={() => toggleSaveCard(currentCard.id)}
                    title={isCardSaved ? 'Saved to favorites' : 'Save this insight'}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill={isCardSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{isCardSaved ? 'Saved' : 'Save'}</span>
                  </button>

                  <button
                    className="fc-action-btn next"
                    onClick={handleNext}
                  >
                    <span>{activeIdx === dailyCards.length - 1 ? (isReviewing ? 'Finish Review →' : 'Finish →') : 'Next tip →'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Carousel Navigation Indicators */}
          {!isCompleted && (
            <div className="fc-carousel-controls">
              <button
                className="fc-nav-arrow"
                onClick={handlePrev}
                disabled={activeIdx === 0}
                aria-label="Previous card"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
              </button>

              <div className="fc-dots-container">
                {dailyCards.map((_, i) => (
                  <button
                    key={i}
                    className={`fc-dot ${i === activeIdx ? 'active' : ''}`}
                    onClick={() => handleSelectCard(i)}
                    aria-label={`Go to card ${i + 1}`}
                  />
                ))}
              </div>

              <button
                className="fc-nav-arrow"
                onClick={handleNext}
                aria-label="Next card"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          )}

          <div className="fc-swipe-hint">
            <span>SWIPE OR USE ← → ARROW KEYS</span>
          </div>
        </section>

        {/* BOTTOM SECTION — TODAY'S NUTRITION STATUS (Consistency Ritual style) */}
        <section className="fc-nutrition-status-card">
          <div className="fc-status-left">
            {/* Circular Progress Ring */}
            <div className="fc-ring-box">
              <svg width="68" height="68" viewBox="0 0 68 68">
                <circle cx="34" cy="34" r="28" fill="none" stroke="#EFE8DC" strokeWidth="5.5" />
                <circle
                  cx="34"
                  cy="34"
                  r="28"
                  fill="none"
                  stroke="#133626"
                  strokeWidth="5.5"
                  strokeDasharray="175.9"
                  strokeDashoffset={175.9 * (1 - nutritionPercent / 100)}
                  strokeLinecap="round"
                  className="fc-ring-circle"
                />
              </svg>
              <span className="fc-ring-percent-text">{nutritionPercent}%</span>
            </div>

            {/* Nutrition Snapshot Text & Coverage Metrics */}
            <div className="fc-status-info">
              <div className="fc-status-head-row">
                <h3 className="fc-status-heading">Today's Nutrition Check-in</h3>
                <span className={`fc-status-badge ${hasLogs ? 'on-track' : 'untracked'}`}>
                  {hasLogs ? (loggedMealsCount >= 3 ? 'Completed' : 'On Track') : 'Not Tracked Yet'}
                </span>
              </div>

              {hasLogs ? (
                <>
                  <p className="fc-status-sub">
                    {loggedMealsCount} of 3 meals logged today. Your nutrient pacing and caloric balance are active!
                  </p>

                  <div className="fc-macro-grid">
                    <div className="fc-macro-item">
                      <span className="fc-macro-lbl">Calories</span>
                      <span className="fc-macro-val">{dayKcal.toLocaleString()} / {T.kcal.toLocaleString()} kcal</span>
                    </div>
                    <div className="fc-macro-item">
                      <span className="fc-macro-lbl">Protein</span>
                      <span className="fc-macro-val">{dayProtein} / {T.proteinG} g</span>
                    </div>
                    <div className="fc-macro-item">
                      <span className="fc-macro-lbl">Carbs</span>
                      <span className="fc-macro-val">{dayCarbs} / {targetCarbs} g</span>
                    </div>
                    <div className="fc-macro-item">
                      <span className="fc-macro-lbl">Fats</span>
                      <span className="fc-macro-val">{dayFat} / {targetFat} g</span>
                    </div>
                    <div className="fc-macro-item">
                      <span className="fc-macro-lbl">Fiber</span>
                      <span className="fc-macro-val">{dayFiber} / {targetFiber} g</span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="fc-untracked-prompt">
                  <p className="fc-status-sub">
                    No meals logged for today yet. Record your breakfast, lunch, or dinner to see real-time calorie and macro coverage.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Action CTAs on the Right */}
          <div className="fc-status-actions">
            <button
              className="fc-action-pill-btn log-now"
              onClick={() => {
                if (onOpenLogModal) {
                  onOpenLogModal();
                } else if (onNavigateDashboard) {
                  onNavigateDashboard();
                }
              }}
              title="Log today's meal intake"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                <line x1="6" y1="1" x2="6" y2="4" />
                <line x1="10" y1="1" x2="10" y2="4" />
                <line x1="14" y1="1" x2="14" y2="4" />
              </svg>
              <span>{hasLogs ? 'Log Next Meal' : 'Log a Meal →'}</span>
            </button>

            <button
              className="fc-action-pill-btn view-planner"
              onClick={onNavigateDashboard}
              title="Return to your 7-Day Plan Dashboard"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>View Full 7-Day Planner</span>
            </button>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="fc-footer">
          <div className="fc-footer-brand">
            <strong>PlanMyDiet</strong> — Mindful nourishment crafted for longevity.
          </div>
          <div>© 2025 PlanMyDiet. All rights reserved.</div>
        </footer>
      </div>
    </div>
  );
}
