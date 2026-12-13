"use client";

import { useMemo, useState } from "react";
import {
  Activity, Apple, ArrowDownRight, ArrowUpRight, Bell, CalendarDays,
  ChevronDown, ChevronRight, CircleHelp, Droplets, Flame, Footprints,
  Heart, Home, Leaf, Plus, Search, Settings, Sparkles, Target, TrendingUp,
  Utensils, Weight, Zap
} from "lucide-react";

const week = [
  { day: "M", date: "08", value: 72 }, { day: "T", date: "09", value: 55 },
  { day: "W", date: "10", value: 82 }, { day: "T", date: "11", value: 64 },
  { day: "F", date: "12", value: 92 }, { day: "S", date: "13", value: 45 },
  { day: "S", date: "14", value: 0 }
];

const meals = [
  { name: "Breakfast", detail: "Moi moi · 2 wraps", kcal: 280, time: "08:30 AM", icon: "🥣" },
  { name: "Lunch", detail: "Jollof rice · Grilled chicken", kcal: 560, time: "01:15 PM", icon: "🍛" },
  { name: "Snack", detail: "Watermelon · 1 bowl", kcal: 90, time: "03:40 PM", icon: "🍉" }
];

export default function Dashboard() {
  const [water, setWater] = useState(4);
  const [active, setActive] = useState("Overview");
  const [showMeal, setShowMeal] = useState(false);
  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [extraMeals, setExtraMeals] = useState<{name:string;detail:string;kcal:number;time:string;icon:string}[]>([]);
  const total = useMemo(() => 930 + extraMeals.reduce((sum, meal) => sum + meal.kcal, 0), [extraMeals]);
  const remaining = Math.max(0, 1850 - total);
  const nav = [
    { label: "Overview", icon: Home }, { label: "Nutrition", icon: Apple },
    { label: "Activity", icon: Activity }, { label: "Progress", icon: TrendingUp }
  ];

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="hidden w-[238px] shrink-0 flex-col border-r border-line bg-[#FBFBF7] px-6 py-8 lg:flex">
          <div className="mb-14 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white"><Leaf size={21}/></div>
            <div><p className="text-[15px] font-semibold tracking-tight text-ink">myfit<span className="text-forest">.</span></p><p className="text-[10px] tracking-[.18em] text-muted">COMPANION</p></div>
          </div>
          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#A1AAA1]">Workspace</p>
          <nav className="space-y-1">
            {nav.map(({label,icon:Icon}) => <button key={label} onClick={()=>setActive(label)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] transition ${active===label ? "bg-[#EAF0E8] font-semibold text-forest" : "text-[#778279] hover:bg-[#F1F3ED]"}`}><Icon size={17}/>{label}{active===label && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest"/>}</button>)}
          </nav>
          <p className="mb-4 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-[#A1AAA1]">Personal</p>
          <button className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#778279]"><Target size={17}/>My goals</button>
          <button className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#778279]"><CalendarDays size={17}/>My routine</button>
          <div className="mt-auto rounded-2xl bg-[#EFF3EC] p-4">
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-forest"><Sparkles size={16}/></div>
            <p className="text-[12px] font-semibold text-forest">Small steps count.</p>
            <p className="mt-1 text-[11px] leading-5 text-[#738176]">Consistency is built one thoughtful choice at a time.</p>
          </div>
          <button className="mt-5 flex items-center gap-3 px-3 text-[12px] text-muted"><Settings size={16}/> Settings</button>
        </aside>

        <section className="min-w-0 flex-1 px-5 pb-12 pt-6 sm:px-8 lg:px-10 lg:pt-9">
          <header className="mb-9 flex items-center justify-between">
            <div className="flex items-center gap-3 lg:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white"><Leaf size={19}/></div><span className="font-semibold">myfit<span className="text-forest">.</span></span></div>
            <div className="hidden lg:block"><p className="text-[12px] text-muted">Sunday, December 13, 2026</p><h1 className="mt-1 text-[25px] font-semibold tracking-[-.04em] text-ink">Your wellness overview</h1></div>
            <div className="flex items-center gap-3"><button aria-label="Search" className="hidden h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-muted sm:flex"><Search size={17}/></button><button aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-muted"><Bell size={17}/><span className="absolute right-[9px] top-[8px] h-1.5 w-1.5 rounded-full bg-[#D58D63]"/></button><button className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E7EDE4] text-[11px] font-semibold text-forest">N</span><span className="hidden text-[12px] font-medium sm:block">My profile</span><ChevronDown size={14} className="text-muted"/></button></div>
          </header>

          <div className="mb-7 lg:hidden"><p className="text-[12px] text-muted">Sunday, December 13, 2026</p><h1 className="mt-1 text-[24px] font-semibold tracking-[-.04em]">Your wellness overview</h1></div>
          <div className="mb-8 flex items-end justify-between"><div><p className="text-[13px] text-muted">Good evening 👋</p><h2 className="mt-1 text-[22px] font-semibold tracking-[-.04em] sm:text-[25px]">A little progress, every day.</h2><p className="mt-2 text-[12px] text-muted">Here’s how you’re taking care of yourself today.</p></div><button className="hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[11px] font-medium text-[#647168] sm:flex"><CalendarDays size={14}/> Today <ChevronDown size={13}/></button></div>

          <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
            <div className="rounded-[22px] bg-forest p-5 text-white shadow-soft sm:p-7">
              <div className="flex items-start justify-between"><div><p className="text-[12px] text-[#C6D5C9]">Your daily energy</p><p className="mt-2 text-[34px] font-semibold tracking-[-.05em]">{total.toLocaleString()} <span className="text-[13px] font-normal text-[#C6D5C9]">kcal eaten</span></p></div><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10"><Flame size={19}/></div></div>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#C4D7B9]" style={{width:`${Math.min(100,total/1850*100)}%`}}/></div>
              <div className="mt-3 flex justify-between text-[11px] text-[#C6D5C9]"><span>0 kcal</span><span>Daily target · 1,850 kcal</span></div>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/15 pt-5"><div><p className="text-[21px] font-semibold">{remaining.toLocaleString()}</p><p className="mt-1 text-[10px] text-[#C6D5C9]">Remaining</p></div><div><p className="text-[21px] font-semibold">62g</p><p className="mt-1 text-[10px] text-[#C6D5C9]">Protein</p></div><div><p className="text-[21px] font-semibold">84g</p><p className="mt-1 text-[10px] text-[#C6D5C9]">Carbs</p></div></div>
            </div>
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between"><div><p className="text-[12px] text-muted">Hydration</p><h3 className="mt-1 text-[19px] font-semibold tracking-tight">Water intake</h3></div><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF4F5] text-[#6D9CA3]"><Droplets size={19}/></div></div>
              <div className="mt-5 flex items-end gap-2"><span className="text-[34px] font-semibold tracking-[-.05em]">{water * 250 / 1000}</span><span className="mb-1 text-[12px] text-muted">/ 2.5 L</span></div>
              <div className="mt-4 flex gap-1.5">{Array.from({length:10},(_,i)=><div key={i} className={`h-2 flex-1 rounded-full ${i<water ? "bg-[#86B3B5]" : "bg-[#E9EFED]"}`}/>)}</div>
              <div className="mt-5 flex items-center justify-between"><p className="text-[11px] text-muted">{water*250} ml logged</p><button onClick={()=>setWater(v=>Math.min(10,v+1))} className="flex items-center gap-1.5 rounded-full bg-[#EDF4F1] px-3 py-2 text-[11px] font-semibold text-forest hover:bg-[#E0EBE4]"><Plus size={14}/> Add glass</button></div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft lg:col-span-2 sm:p-6">
              <div className="flex items-center justify-between"><div><p className="text-[12px] text-muted">Your activity</p><h3 className="mt-1 text-[17px] font-semibold">Movement this week</h3></div><button className="text-[11px] font-medium text-forest">View details <ChevronRight size={13} className="inline"/></button></div>
              <div className="mt-7 flex h-[132px] items-end justify-between gap-3">{week.map((d,i)=><div key={i} className="flex flex-1 flex-col items-center gap-2"><div className="flex h-[100px] w-full items-end justify-center rounded-t-lg bg-[#F4F6F1]"><div className={`w-full max-w-[24px] rounded-t-md ${i===6 ? "bg-[#DDE6DA]" : "bg-[#A9BCA8]"}`} style={{height:`${d.value || 8}%`}}/></div><span className="text-[10px] text-muted">{d.day}</span></div>)}</div>
              <div className="mt-4 flex items-center gap-2 text-[11px] text-muted"><Footprints size={14} className="text-forest"/> Keep finding moments to move. It all adds up.</div>
            </div>
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"><p className="text-[12px] text-muted">Your latest check-in</p><h3 className="mt-1 text-[17px] font-semibold">Weight progress</h3><div className="mt-5 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F0F3EC] text-forest"><Weight size={19}/></div><div><p className="text-[25px] font-semibold tracking-[-.04em]">85.0 <span className="text-[12px] font-normal text-muted">kg</span></p><p className="text-[10px] text-muted">Starting point</p></div></div><div className="mt-5 rounded-xl bg-[#F4F6F1] p-3"><div className="flex items-center gap-2 text-[11px] text-forest"><Target size={14}/> <span className="font-semibold">65 kg goal</span></div><p className="mt-1 text-[10px] text-muted">Your journey is yours. Focus on steady progress.</p></div><button className="mt-4 w-full rounded-xl border border-line py-2.5 text-[11px] font-semibold text-forest">Log today’s weight <Plus size={13} className="ml-1 inline"/></button></div>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between"><div><p className="text-[12px] text-muted">Food diary</p><h3 className="mt-1 text-[17px] font-semibold">Today’s meals</h3></div><button onClick={()=>setShowMeal(v=>!v)} className="flex items-center gap-1.5 rounded-full bg-[#EDF3EB] px-3 py-2 text-[11px] font-semibold text-forest"><Plus size={14}/> Add meal</button></div>
              {showMeal && <form onSubmit={e=>{e.preventDefault();if(!mealName.trim()||!mealCalories)return;setExtraMeals(v=>[...v,{name:mealName,detail:"Added just now",kcal:Number(mealCalories),time:"Just now",icon:"🍽️"}]);setMealName("");setMealCalories("");setShowMeal(false);}} className="mt-4 grid gap-2 rounded-xl bg-[#F6F7F2] p-3 sm:grid-cols-[1fr_110px_auto]"><input value={mealName} onChange={e=>setMealName(e.target.value)} placeholder="Meal or food name" className="min-w-0 rounded-lg border border-line bg-white px-3 py-2 text-[12px] outline-none focus:border-sage"/><input value={mealCalories} onChange={e=>setMealCalories(e.target.value)} type="number" min="0" placeholder="Calories" className="rounded-lg border border-line bg-white px-3 py-2 text-[12px] outline-none focus:border-sage"/><button className="rounded-lg bg-forest px-3 py-2 text-[11px] font-semibold text-white">Save</button></form>}
              <div className="mt-4 divide-y divide-line">{[...meals,...extraMeals].map((m,i)=><div key={i} className="flex items-center gap-3 py-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F5EF] text-[19px]">{m.icon}</div><div className="min-w-0 flex-1"><p className="text-[12px] font-semibold">{m.name}</p><p className="mt-1 truncate text-[10px] text-muted">{m.detail}</p></div><div className="text-right"><p className="text-[12px] font-semibold">{m.kcal} kcal</p><p className="mt-1 text-[10px] text-muted">{m.time}</p></div></div>)}</div>
              <button className="mt-3 text-[11px] font-semibold text-forest">Open food diary <ChevronRight size={13} className="inline"/></button>
            </div>
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"><div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F3EC] text-forest"><Heart size={17}/></div><div><p className="text-[12px] text-muted">A gentle reminder</p><h3 className="text-[15px] font-semibold">Wellness note</h3></div></div><p className="mt-5 text-[14px] leading-6 text-[#526057]">You don’t need a perfect day to make progress. Eat well, move in a way that feels good, stay hydrated and give yourself room to rest.</p><div className="mt-5 flex items-center gap-2 text-[10px] font-medium text-forest"><Sparkles size={13}/> A little consistency goes a long way.</div></div>
          </div>
          <footer className="mt-10 flex items-center justify-between border-t border-line pt-5 text-[10px] text-[#98A198]"><span>MyFit Companion · Your wellness, your pace.</span><span className="hidden sm:block">Made for mindful progress</span></footer>
        </section>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-[#FBFBF8]/95 px-3 py-3 backdrop-blur lg:hidden">{nav.map(({label,icon:Icon})=><button key={label} onClick={()=>setActive(label)} className={`flex flex-col items-center gap-1 text-[9px] ${active===label?"font-semibold text-forest":"text-muted"}`}><Icon size={18}/>{label}</button>)}</nav>
    </main>
  );
}
