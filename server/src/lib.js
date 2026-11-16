import Ajv from 'ajv';import {GoogleGenAI} from '@google/genai';
const AGE={'18-24':21,'25-34':30,'35-49':42,'50+':58},ACT={sedentary:1.2,light:1.375,moderate:1.55,very:1.725};
const SPLIT={breakfast:.25,lunch:.35,dinner:.3};export const SLOTS=Object.keys(SPLIT);
const SHAPES=[['base','main'],['base','main','side'],['complete','side'],['complete','main']];
export const valid=p=>p.weightKg>30&&p.heightCm>100&&ACT[p.activity]&&AGE[p.ageBracket];
export const targets=p=>{const s={male:5,female:-161}[p.sex]??-78,bmr=10*p.weightKg+6.25*p.heightCm-5*AGE[p.ageBracket]+s,tdee=bmr*ACT[p.activity];
 const kcal=Math.round(Math.max(p.sex==='female'?1200:1500,tdee+{lose:-500,maintain:0,gain:400,muscle:250}[p.goal]));
 return{bmr:Math.round(bmr),tdee:Math.round(tdee),kcal,proteinG:Math.round({lose:1.6,maintain:1.2,gain:1.4,muscle:1.8}[p.goal]*p.weightKg)}};
const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Math.round(v*10)/10]));
const nut=d=>{const f=d.servingGrams/100,n=d.per100g;return{kcal:n.kcal*f,proteinG:n.protein*f,carbsG:n.carb*f,fatG:n.fat*f}};
const sum=a=>a.reduce((s,x)=>({kcal:s.kcal+x.kcal,proteinG:s.proteinG+x.proteinG,carbsG:s.carbsG+x.carbsG,fatG:s.fatG+x.fatG}),{kcal:0,proteinG:0,carbsG:0,fatG:0});
const shuffle=a=>[...a].sort(()=>Math.random()-.5);
export function combosFor(dishes, slot, t, preferredDishes = []) {
  const pool = dishes.filter(d => d.courses.includes(slot));
  const prefLower = preferredDishes.map(x => String(x).toLowerCase().trim()).filter(Boolean);
  const R = {};
  for (const r of ['base', 'main', 'side', 'complete']) {
    const roleItems = pool.filter(d => d.role === r);
    const pref = roleItems.filter(d => prefLower.some(p => d.name.toLowerCase().includes(p)));
    const rest = shuffle(roleItems.filter(d => !prefLower.some(p => d.name.toLowerCase().includes(p))));
    R[r] = [...pref, ...rest].slice(0, 16);
  }
  const tk = t.kcal * SPLIT[slot], tp = t.proteinG * SPLIT[slot], all = [];
  for (const shape of SHAPES) {
    const rec = (i, acc) => {
      if (i === shape.length) {
        const tot = sum(acc.map(nut));
        const rawScore = Math.abs(tot.kcal - tk) / tk + 0.5 * Math.abs(tot.proteinG - tp) / tp;
        all.push({ dishes: acc, tot, score: rawScore });
      } else {
        for (const d of R[shape[i]]) rec(i + 1, [...acc, d]);
      }
    };
    rec(0, []);
  }
  if (all.length < 10) {
    for (const d of R.complete) {
      const tot = sum([nut(d)]);
      const rawScore = Math.abs(tot.kcal - tk) / tk + 0.5 * Math.abs(tot.proteinG - tp) / tp;
      all.push({ dishes: [d], tot, score: rawScore });
    }
  }
  const use = {}, out = [];
  for (const c of all.sort((a, b) => a.score - b.score)) {
    if (c.dishes.some(d => (use[d.id] || 0) >= 4)) continue;
    c.dishes.forEach(d => use[d.id] = (use[d.id] || 0) + 1);
    c.id = slot[0] + out.length;
    out.push(c);
    if (out.length === 30) break;
  }
  return out;
}
const ajv=new Ajv(),vPlan=ajv.compile({type:'object',required:['days'],properties:{days:{type:'array',minItems:7,maxItems:7,items:{type:'object',required:['meals'],properties:{theme:{type:'string'},meals:{type:'array',minItems:3,maxItems:3,items:{type:'object',required:['slot','comboId'],properties:{slot:{enum:SLOTS},comboId:{type:'string'}}}}}}}}});
const ask=async p=>{const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY}),r=await ai.models.generateContent({model:process.env.GEMINI_MODEL||'gemini-2.5-flash',contents:p,config:{responseMimeType:'application/json',temperature:.4}});return JSON.parse(r.text)};
export async function arrange(C, t, feedbackContext = {}) {
  const preferred = (feedbackContext.preferredDishes || []).map(x => String(x).toLowerCase().trim()).filter(Boolean);
  const avoid = (feedbackContext.avoidDishes || []).map(x => String(x).toLowerCase().trim()).filter(Boolean);
  const written = String(feedbackContext.userWrittenFeedback || '').trim();
  const sensations = Array.isArray(feedbackContext.sensations) ? feedbackContext.sensations : [];
  const comfort = String(feedbackContext.budgetComfort || '');

  const feedbackNotes = [];
  if (preferred.length) {
    feedbackNotes.push(`Confirmed preferred dishes from Week review (incorporate as candidate meals with natural variety; DO NOT repeat every day): ${preferred.join(', ')}`);
  }
  if (avoid.length) {
    feedbackNotes.push(`Dishes to avoid or swap: ${avoid.join(', ')}`);
  }
  if (written) {
    feedbackNotes.push(`User custom written feedback & instructions: "${written}"`);
  }
  if (sensations.length) {
    feedbackNotes.push(`Weekly review sensations: ${sensations.join(', ')}`);
  }
  if (comfort) {
    feedbackNotes.push(`Budget and pacing comfort: ${comfort}`);
  }
  const feedbackBlock = feedbackNotes.length
    ? `\nUSER WEEKLY REVIEW FEEDBACK (PRIORITIZE ACCORDINGLY):\n${feedbackNotes.map(n => `- ${n}`).join('\n')}\n`
    : '';

  if (process.env.GEMINI_API_KEY) {
    let err = '';
    for (let a = 0; a < 2; a++) {
      try {
        const lines = SLOTS.map(s => s.toUpperCase() + ':\n' + C[s].map(c => `${c.id}|${c.dishes.map(d => d.name).join(' + ')}|${Math.round(c.tot.kcal)}kcal|${Math.round(c.tot.proteinG)}gP`).join('\n')).join('\n');
        const j = await ask(`Plan 7 days for one person (target ${t.kcal} kcal, ${t.proteinG} g protein per day). For each day pick one comboId per slot (breakfast, lunch, dinner) ONLY from the lists. Never reuse a comboId. Vary dishes and give each day a short theme.${feedbackBlock}Return JSON {"days":[{"theme":"","meals":[{"slot":"","comboId":""}]}]}.\n${lines}\n${err}`);
        if (!vPlan(j)) throw new Error(ajv.errorsText(vPlan.errors));
        const used = new Set();
        for (const d of j.days) {
          if (new Set(d.meals.map(m => m.slot)).size !== 3) throw new Error('each day needs one meal per slot');
          for (const m of d.meals) {
            if (!C[m.slot].some(c => c.id === m.comboId) || used.has(m.comboId)) throw new Error('invalid or repeated comboId ' + m.comboId);
            used.add(m.comboId);
          }
        }
        return { days: j.days, usedFallback: false };
      } catch (e) {
        err = 'Previous attempt failed: ' + e.message;
      }
    }
  }

  // Fallback Heuristic Generator: Balanced 7 days with natural variety and review preferences
  const themes = [
    'Energy Rhythm',
    'Comfort Nutrition',
    'Protein Boost',
    'Clean Balance',
    'Hearty Kitchen',
    'Mindful Sustenance',
    'Weekend Recharge'
  ];

  const used = {};
  const dishAppearanceCount = {};
  const prefPatternCount = {};
  preferred.forEach(p => { prefPatternCount[p] = 0; });
  const writtenLower = written.toLowerCase();

  const scoreCombo = (combo) => {
    let score = 0;
    const names = combo.dishes.map(d => d.name.toLowerCase());
    // Boost preferred dishes without repeating more than once or twice across the week
    for (const p of preferred) {
      if (names.some(n => n.includes(p))) {
        const count = prefPatternCount[p] || 0;
        if (count < 1) {
          score += 8;
        } else if (count < 2) {
          score += 2;
        } else {
          // Cap at 2 appearances across the week to enforce meal variety!
          score -= 20;
        }
      }
    }
    // Boost keywords from user written feedback (e.g. paneer, budget, light, quick)
    if (writtenLower) {
      const keywords = writtenLower.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
      for (const kw of keywords) {
        if (names.some(n => n.includes(kw))) score += 4;
      }
    }
    return score;
  };

  const days = [...Array(7)].map((_, i) => {
    const meals = SLOTS.map(s => {
      const available = C[s].filter(x => !used[x.id]);
      // Sort available by score descending
      const ranked = available.slice().sort((a, b) => scoreCombo(b) - scoreCombo(a));
      // Pick top candidate or default
      const c = ranked[0] || available[0] || C[s][i % C[s].length];
      used[c.id] = 1;
      c.dishes.forEach(d => {
        dishAppearanceCount[d.name] = (dishAppearanceCount[d.name] || 0) + 1;
        preferred.forEach(p => {
          if (d.name.toLowerCase().includes(p)) {
            prefPatternCount[p] = (prefPatternCount[p] || 0) + 1;
          }
        });
      });
      return { slot: s, comboId: c.id };
    });
    return {
      theme: themes[i] || 'Balanced day',
      meals
    };
  });

  return { usedFallback: true, days };
}
export const assemble=(C,sel)=>sel.days.map((d,i)=>{const meals=d.meals.map(m=>{const c=C[m.slot].find(x=>x.id===m.comboId);return{slot:m.slot,totals:round(c.tot),items:c.dishes.map(x=>({dishId:String(x.id),name:x.name,role:x.role,servingGrams:x.servingGrams,...round(nut(x))}))}});return{day:i+1,theme:d.theme||'',meals,dayTotals:round(sum(meals.map(m=>m.totals)))}});
export async function grocery(plan){
 const names=new Map();plan.days.forEach(d=>d.meals.forEach(m=>m.items.forEach(i=>names.set(i.dishId,i.name))));let rec=[];
 if(process.env.GEMINI_API_KEY)try{rec=(await ask('For ONE serving of each Indian dish list ingredients with realistic quantities. Units only g, ml, tsp, tbsp, piece. Return JSON {"items":[{"dishId":"","ingredients":[{"name":"","qty":0,"unit":""}]}]}.\n'+[...names].map(([id,n])=>id+'|'+n).join('\n'))).items||[]}catch(e){console.error('grocery AI failed',e.message)}
 const by=Object.fromEntries(rec.map(r=>[r.dishId,r.ingredients||[]])),acc={},norm=n=>String(n).toLowerCase().replace(/\b(chopped|diced|sliced|fresh|small|medium|large|finely|crushed|ground|boiled)\b/g,'').replace(/[^a-z ]/g,'').trim().replace(/s$/,'');
 plan.days.forEach(d=>d.meals.forEach(m=>m.items.forEach(i=>{for(let{name,qty,unit}of by[i.dishId]||[]){if(!(qty>0))continue;if(unit==='kg'){qty*=1000;unit='g'}if(unit==='l'){qty*=1000;unit='ml'}const k=norm(name)+'|'+unit;acc[k]??={name:norm(name),qty:0,unit,meals:0};acc[k].qty+=qty;acc[k].meals++}})));
 const list=Object.values(acc).map(x=>({...x,qty:Math.round(x.qty*10)/10})).sort((a,b)=>a.name.localeCompare(b.name));
 return list.length?list:[...names.values()].map(n=>({name:n,qty:null,unit:'',meals:1}))}
