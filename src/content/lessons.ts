import { localizePath, type Lang } from "../i18n";

/**
 * The lesson path: the twelve short lessons of Section 8 of docs/MASTERPLAN.md,
 * from the vowels to conjuncts, numbers and real-world text, plus six everyday
 * lessons (13–18): everyday words, family, market numbers, time and dates,
 * study and work, and short paragraphs, plus six advanced lessons (19–24):
 * punctuation, numbers and dates, conversation, formal writing and two long
 * job-exam passage sets. A lesson is a fixed set of drill texts plus a pass
 * criterion, not a new kind of run.
 *
 * All Bangla copy here is a first draft for a native speaker to review
 * (`docs/VERIFY.md`), and every drill text is `reviewed: false`.
 */
export interface Lesson {
  id: string;
  slug: string;
  order: number;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  /** The two or three lines shown before the drill (Section 5.2). */
  intro: Record<Lang, string>;
  /** "Today's keys" — the letters, signs or shapes the lesson drills. */
  keys: Record<Lang, string>;
  /** Drill texts by id. A lesson may reference a practice text as well as a drill. */
  drillIds: readonly string[];
}

/** Section 8: a lesson is passed at 90% accuracy or better. */
export const PASS_ACCURACY = 90;

export const lessons: readonly Lesson[] = [
  {
    id: "lesson-01",
    slug: "getting-ready",
    order: 1,
    title: { bn: "শুরু করার প্রস্তুতি", en: "Getting ready" },
    summary: {
      bn: "বসার ভঙ্গি, হাতের অবস্থান আর প্রথম দিনের হালকা ওয়ার্ম-আপ।",
      en: "Posture, hand position and a light first warm-up.",
    },
    intro: {
      bn: "চেয়ারে সোজা হয়ে বসুন, কাঁধ শিথিল রাখুন আর দুই হাত কীবোর্ডে হালকাভাবে রাখুন। এই প্রথম পাঠটি শুধু আঙুল গরম করার জন্য — সময়ের চাপ নেই, নিচের লেখাটি যত ধীরে খুশি টাইপ করুন।",
      en: "Sit up straight, keep your shoulders loose and rest both hands lightly on the keyboard. This first lesson is only a warm-up: there is no clock, so type the drill below as slowly as you like.",
    },
    keys: { bn: "অ আ ই ঈ উ ঊ", en: "অ আ ই ঈ উ ঊ — the first vowels" },
    drillIds: ["drill-01", "drill-02"],
  },
  {
    id: "lesson-02",
    slug: "vowels",
    order: 2,
    title: { bn: "স্বরবর্ণ", en: "Vowels" },
    summary: {
      bn: "স্বরবর্ণগুলো চিনে নিন, তারপর প্রথম ছোট ছোট শব্দ লিখুন।",
      en: "Learn the independent vowels, then your first short words.",
    },
    intro: {
      bn: "বাংলায় এগারোটি স্বরবর্ণ আছে। এগুলো কারও সাহায্য ছাড়াই আলাদা করে লেখা যায়। প্রতিটি বর্ণ একবার করে টাইপ করুন, তারপর চেনা ছোট শব্দে হাত পাকান।",
      en: "Bangla has eleven independent vowels. They stand on their own, without a consonant in front of them. Type each one once, then move on to familiar short words.",
    },
    keys: { bn: "অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ", en: "অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ" },
    drillIds: ["drill-03", "drill-04", "drill-05"],
  },
  {
    id: "lesson-03",
    slug: "consonants-ka",
    order: 3,
    title: { bn: "ব্যঞ্জনবর্ণ ১ — ক বর্গ", en: "Consonants 1 — the ka group" },
    summary: {
      bn: "ক খ গ ঘ ঙ দিয়ে শুরু, তারপর সহজ শব্দ।",
      en: "Start with ক খ গ ঘ ঙ, then build easy words.",
    },
    intro: {
      bn: "প্রথমে ক বর্গের পাঁচটি বর্ণ। প্রতিটি আলাদা করে টাইপ করার পর ছোট পরিচিত শব্দে সেগুলো ব্যবহার করুন। গতি পরে আসবে, আগে নির্ভুলতা।",
      en: "The five letters of the ka group come first. Type them one at a time, then use them in short familiar words. Speed comes later; accuracy comes first.",
    },
    keys: { bn: "ক খ গ ঘ ঙ", en: "ক খ গ ঘ ঙ" },
    drillIds: ["drill-06", "drill-07", "drill-08"],
  },
  {
    id: "lesson-04",
    slug: "consonants-cha-tta",
    order: 4,
    title: { bn: "ব্যঞ্জনবর্ণ ২ — চ ও ট বর্গ", en: "Consonants 2 — the cha and tta groups" },
    summary: {
      bn: "চ ছ জ ঝ, ট ঠ ড ঢ, তারপর ত থ দ ধ ন।",
      en: "চ ছ জ ঝ, ট ঠ ড ঢ, then ত থ দ ধ ন.",
    },
    intro: {
      bn: "এই পাঠে দুই বর্গের বর্ণ একসাথে আসে। ট বর্গের বর্ণ জিভ একটু পিছিয়ে উচ্চারণ করতে হয়, তাই টাইপ করার সময় তাড়াহুড়ো করবেন না।",
      en: "Two groups arrive together here. The tta group is made a little further back in the mouth, so take your time instead of rushing.",
    },
    keys: { bn: "চ ছ জ ঝ ট ঠ ড ঢ ত থ দ ধ ন", en: "চ ছ জ ঝ ট ঠ ড ঢ ত থ দ ধ ন" },
    drillIds: ["drill-09", "drill-10", "drill-11"],
  },
  {
    id: "lesson-05",
    slug: "consonants-pa",
    order: 5,
    title: {
      bn: "ব্যঞ্জনবর্ণ ৩ — প, অন্তঃস্থ ও ঊষ্ম",
      en: "Consonants 3 — pa, semi-vowels and sibilants",
    },
    summary: {
      bn: "প ফ ব ভ ম, য র ল শ ষ স হ, আর ড় ঢ় য়।",
      en: "প ফ ব ভ ম, then য র ল শ ষ স হ, and ড় ঢ় য়.",
    },
    intro: {
      bn: "শেষ ব্যঞ্জন দল। ড়, ঢ় আর য় লেখা হয় মূল বর্ণের নিচে নুকতা দিয়ে; অ্যাপ এদের প্রত্যেকটিকে একটি অক্ষর হিসেবেই গোনে।",
      en: "The last consonant set. ড়, ঢ় and য় are written with a dot under the base letter, and each still counts as one character.",
    },
    keys: {
      bn: "প ফ ব ভ ম য র ল শ ষ স হ ড় ঢ় য়",
      en: "প ফ ব ভ ম য র ল শ ষ স হ ড় ঢ় য়",
    },
    drillIds: ["drill-12", "drill-13", "drill-14"],
  },
  {
    id: "lesson-06",
    slug: "vowel-signs",
    order: 6,
    title: { bn: "কার-চিহ্ন", en: "Vowel signs" },
    summary: {
      bn: "া ি ী ু ূ ৃ ে ৈ ো ৌ — ব্যঞ্জনের সঙ্গে যুক্ত হওয়া চিহ্ন।",
      en: "া ি ী ু ূ ৃ ে ৈ ো ৌ — the signs that attach to a consonant.",
    },
    intro: {
      bn: "স্বরবর্ণের যুক্ত রূপই কার-চিহ্ন। ক-এর সঙ্গে যোগ করলে কা, কি, কু লেখা হয়। চিহ্নটি ব্যঞ্জনের পরে আসে, তাই ক্রমটা মনে রাখুন।",
      en: "Vowel signs are the joined forms of the vowels. Added to ক they give কা, কি, কু. The sign follows the consonant, so keep the order in mind.",
    },
    keys: { bn: "া ি ী ু ূ ৃ ে ৈ ো ৌ", en: "া ি ী ু ূ ৃ ে ৈ ো ৌ" },
    drillIds: ["drill-15", "drill-16", "drill-17"],
  },
  {
    id: "lesson-07",
    slug: "marks",
    order: 7,
    title: {
      bn: "চন্দ্রবিন্দু, অনুস্বার, বিসর্গ ও খণ্ড ত",
      en: "Chandrabindu, anusvara, visarga and khanda ta",
    },
    summary: {
      bn: "ঁ ং ঃ আর ৎ — শব্দের উপরে, পরে আর ভিতরে বসা চিহ্ন।",
      en: "ঁ ং ঃ and ৎ — the marks above, after and inside a word.",
    },
    intro: {
      bn: "চন্দ্রবিন্দু ও অনুস্বার নাসিক ধ্বনি বোঝায়, বিসর্গ সামান্য শ্বাসের। খণ্ড ত (ৎ) নিজেই একটি বর্ণ — এটিকে ত আর হসন্ত মিলে হয়েছে ভাববেন না।",
      en: "Chandrabindu and anusvara mark nasal sounds, visarga a light breath. Khanda ta (ৎ) is its own letter — it is not a ত with a hasanta under it.",
    },
    keys: { bn: "ঁ ং ঃ ৎ", en: "ঁ ং ঃ ৎ" },
    drillIds: ["drill-18", "drill-19", "drill-20"],
  },
  {
    id: "lesson-08",
    slug: "conjuncts-common",
    order: 8,
    title: { bn: "যুক্তাক্ষর ১ — সবচেয়ে প্রচলিত", en: "Conjuncts 1 — the most common" },
    summary: { bn: "ক্ষ স্ত ন্দ ত্র জ্ঞ প্র ক্র।", en: "ক্ষ স্ত ন্দ ত্র জ্ঞ প্র ক্র." },
    intro: {
      bn: "দুই বা ততোধিক ব্যঞ্জন মিলে যুক্তাক্ষর তৈরি করে, আর মাঝের হসন্ত প্রায় অদৃশ্য থাকে। অ্যাপ পুরো যুক্তাক্ষরকে একটি অক্ষর ধরে মিলিয়ে দেখে, তাই রং কখনো এলোমেলো হয় না।",
      en: "Two or more consonants joined by a hasanta make a conjunct, and the hasanta itself is almost invisible. The editor compares the whole conjunct as one character, so the colours never drift.",
    },
    keys: { bn: "ক্ষ স্ত ন্দ ত্র জ্ঞ প্র ক্র", en: "ক্ষ স্ত ন্দ ত্র জ্ঞ প্র ক্র" },
    drillIds: ["drill-21", "drill-22", "drill-23"],
  },
  {
    id: "lesson-09",
    slug: "conjuncts-hard",
    order: 9,
    title: { bn: "যুক্তাক্ষর ২ — রেফ, য-ফলা, র-ফলা", en: "Conjuncts 2 — reph, ya-phala, ra-phala" },
    summary: {
      bn: "র্ক র্ত র্ন দিয়ে শুরু, তারপর কঠিন যুক্তাক্ষর।",
      en: "Start with র্ক র্ত র্ন, then the harder conjuncts.",
    },
    intro: {
      bn: "রেফ (র্) ব্যঞ্জনের আগে বসে, র-ফলা (্র) পরে। বাংলা লেখার সবচেয়ে কঠিন অংশ এইটুকু, তাই ধীরে টাইপ করুন।",
      en: "Reph (র্) sits before its consonant and ra-phala (্র) after it. This is the hardest part of writing Bangla, so type slowly.",
    },
    keys: { bn: "র্ক র্ত ্র ্য ্ব", en: "র্ক র্ত ্র ্য ্ব" },
    drillIds: ["drill-24", "drill-25", "drill-26"],
  },
  {
    id: "lesson-10",
    slug: "numbers",
    order: 10,
    title: { bn: "সংখ্যা ও যতিচিহ্ন", en: "Numbers and punctuation" },
    summary: {
      bn: "০ থেকে ৯, দাঁড়ি, কমা আর প্রশ্নচিহ্ন।",
      en: "০ to ৯, the danda, the comma and the question mark.",
    },
    intro: {
      bn: "বাংলা সংখ্যার আকার আলাদা: ০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯। বাক্যের শেষে বসে দাঁড়ি (।), ইংরেজি পূর্ণচ্ছেদ নয়।",
      en: "Bengali digits have their own shapes: ০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯. A sentence ends with the danda (।), not a full stop.",
    },
    keys: { bn: "০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ । , ?", en: "০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ । , ?" },
    drillIds: ["drill-27", "drill-28", "drill-29"],
  },
  {
    id: "lesson-11",
    slug: "sentences",
    order: 11,
    title: { bn: "পুরো বাক্য ও অনুচ্ছেদ", en: "Full sentences and paragraphs" },
    summary: {
      bn: "শব্দ থেকে বাক্যে, তারপর বাক্য থেকে অনুচ্ছেদে।",
      en: "From words to sentences, then sentences to paragraphs.",
    },
    intro: {
      bn: "এতদিন যা শিখেছেন তা এখন পুরো বাক্যে প্রয়োগ করুন। আগে ছোট বাক্য, পরে লম্বা বাক্য — লক্ষ্য গতি নয়, নির্ভুলতা।",
      en: "Put everything so far into whole sentences. Short sentences first, longer ones after — the goal is accuracy, not speed.",
    },
    keys: { bn: "ছোট ও মাঝারি বাক্য", en: "Short and medium sentences" },
    drillIds: ["easy-01", "easy-05", "medium-01", "medium-05"],
  },
  {
    id: "lesson-12",
    slug: "real-world",
    order: 12,
    title: { bn: "প্রকৃত লেখা", en: "Real-world text" },
    summary: {
      bn: "পরীক্ষার খাতা, অফিসের লেখা আর খবর-ধাঁচের অনুচ্ছেদ।",
      en: "Exam papers, office writing and a news-style paragraph.",
    },
    intro: {
      bn: "শেষ পাঠ। এখানকার লেখা আসে সত্যিকারের কাজ থেকে — পরীক্ষার প্রশ্নপত্র, শিক্ষকের প্রশ্নের উত্তর, প্রতিবেদনের মতো বাক্য। ধীরে শুরু করুন আর নির্ভুলতা ধরে রাখুন।",
      en: "The last lesson. This text comes from real work: an exam paper, a teacher's answers and report-style sentences. Start slowly and hold on to your accuracy.",
    },
    keys: { bn: "মিশ্র বাক্য", en: "Mixed sentences" },
    drillIds: ["medium-04", "medium-08", "hard-01", "hard-05"],
  },
  {
    id: "lesson-13",
    slug: "everyday-words",
    order: 13,
    title: { bn: "দৈনন্দিন শব্দ", en: "Everyday words" },
    summary: {
      bn: "রোজকার কাজের সহজ শব্দ আর ছোট বাক্য।",
      en: "Common words for daily life, then short sentences.",
    },
    intro: {
      bn: "এখন পর্যন্ত শেখা অক্ষর দিয়ে এবার রোজকার শব্দ লিখুন। শব্দগুলো চেনা, তাই আঙুল দ্রুত চলবে — তবু নির্ভুলতাই আগে।",
      en: "Use the letters learned so far in words you say every day. The words are familiar, so your fingers will move faster — but accuracy still comes first.",
    },
    keys: { bn: "দৈনন্দিন শব্দ", en: "Everyday words" },
    drillIds: ["drill-30", "drill-31", "drill-32", "drill-33"],
  },
  {
    id: "lesson-14",
    slug: "family-people",
    order: 14,
    title: { bn: "পরিবার ও মানুষ", en: "Family and people" },
    summary: {
      bn: "আত্মীয়, বন্ধু আর পেশার নাম।",
      en: "Family members, friends and the names of jobs.",
    },
    intro: {
      bn: "পরিবারের সদস্য আর চারপাশের মানুষের নাম দিয়ে ছোট ছোট বাক্য তৈরি করুন।",
      en: "Build short sentences with the names of family members and the people around you.",
    },
    keys: { bn: "পরিবার ও পেশা", en: "Family and jobs" },
    drillIds: ["drill-34", "drill-35", "drill-36", "drill-37"],
  },
  {
    id: "lesson-15",
    slug: "market-numbers",
    order: 15,
    title: { bn: "বাজার ও হিসাব", en: "Market and numbers" },
    summary: {
      bn: "দাম, ওজন আর কেনাকাটার বাক্যে বাংলা সংখ্যা।",
      en: "Prices, weights and shopping sentences with Bengali digits.",
    },
    intro: {
      bn: "বাজারের বাক্যে সংখ্যা আর টাকার হিসাব আসে। সংখ্যাগুলো বাংলা অঙ্কেই লিখুন।",
      en: "Market sentences bring numbers and prices. Type the digits as Bengali numerals.",
    },
    keys: { bn: "সংখ্যা ও টাকা", en: "Numbers and money" },
    drillIds: ["drill-38", "drill-39", "drill-40", "drill-41"],
  },
  {
    id: "lesson-16",
    slug: "time-dates",
    order: 16,
    title: { bn: "সময় ও তারিখ", en: "Time and dates" },
    summary: {
      bn: "সময়, বার আর মাসের নাম।",
      en: "Times of day, days of the week and months.",
    },
    intro: {
      bn: "ঘড়ির সময়, সপ্তাহের দিন আর বছরের মাস — সবই টাইপের চর্চায় আনুন।",
      en: "Clock times, days of the week and months of the year, all in typing practice.",
    },
    keys: { bn: "সময়, বার ও মাস", en: "Times, days and months" },
    drillIds: ["drill-42", "drill-43", "drill-44", "drill-45"],
  },
  {
    id: "lesson-17",
    slug: "study-work",
    order: 17,
    title: { bn: "পড়াশোনা ও অফিস", en: "Study and work" },
    summary: {
      bn: "স্কুল, পড়া আর অফিসের কাজের বাক্য।",
      en: "Sentences about school, study and office work.",
    },
    intro: {
      bn: "পড়াশোনা আর অফিসের পরিচিত বাক্যগুলো টাইপ করুন। লম্বা শব্দে থামবেন না, ছন্দ ধরে রাখুন।",
      en: "Type familiar sentences from study and office life. Do not stop at long words; keep a steady rhythm.",
    },
    keys: { bn: "মিশ্র শব্দ", en: "Mixed words" },
    drillIds: ["drill-46", "drill-47", "drill-48", "drill-49"],
  },
  {
    id: "lesson-18",
    slug: "short-paragraphs",
    order: 18,
    title: { bn: "ছোট অনুচ্ছেদ", en: "Short paragraphs" },
    summary: {
      bn: "দুই-তিন বাক্যের ছোট অনুচ্ছেদ একটানা টাইপ করুন।",
      en: "Short paragraphs of two or three sentences typed without a break.",
    },
    intro: {
      bn: "শেষ ধাপ: কয়েকটি বাক্য একসাথে টাইপ করা। প্রতিটি বাক্যের শেষে থামুন, শ্বাস নিন, তারপর পরের বাক্যে যান।",
      en: "The last step: several sentences in one go. Pause at the end of each sentence, take a breath, then move to the next.",
    },
    keys: { bn: "পূর্ণ বাক্য", en: "Full sentences" },
    drillIds: ["drill-50", "drill-51", "drill-52"],
  },
  {
    id: "lesson-19",
    slug: "punctuation-sentences",
    order: 19,
    title: { bn: "যতিচিহ্ন ও বাক্য", en: "Punctuation and sentences" },
    summary: {
      bn: "দাঁড়ি, কমা, প্রশ্নচিহ্ন আর আশ্চর্যসূচক চিহ্ন দিয়ে বাক্য লিখুন।",
      en: "Write sentences with the danda, comma, question mark and exclamation mark.",
    },
    intro: {
      bn: "বাক্যের শেষে দাঁড়ি (।) বসে, আর মাঝে মাঝে কমা, প্রশ্নচিহ্ন বা আশ্চর্যের চিহ্ন লাগে। যতিচিহ্নগুলোও লেখার অংশ — বাক্যের সাথে সেগুলোও টাইপ করুন।",
      en: "A Bangla sentence ends with a danda (।), and commas, question marks and exclamation marks appear inside. Punctuation is part of the text: type it with the sentence.",
    },
    keys: { bn: "। , ? !", en: "। , ? !" },
    drillIds: ["drill-53", "drill-54", "drill-55", "drill-56"],
  },
  {
    id: "lesson-20",
    slug: "numbers-dates",
    order: 20,
    title: { bn: "সংখ্যা, তারিখ ও সময়", en: "Numbers, dates and time" },
    summary: {
      bn: "তারিখ, ফোন নম্বর, নম্বর আর সময়ের সংখ্যা বাংলা অঙ্কে।",
      en: "Dates, phone numbers, marks and clock times in Bengali digits.",
    },
    intro: {
      bn: "প্রতিদিনের লেখায় তারিখ, টাকার হিসাব, ফোন নম্বর আর সময় আসে। বাংলা অঙ্কগুলো কীবোর্ডের ইংরেজি সংখ্যার চাবি থেকেই টাইপ করুন।",
      en: "Dates, prices, phone numbers and times turn up in everyday writing. Type the Bengali digits from the same number keys.",
    },
    keys: { bn: "০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯", en: "০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ — Bengali digits" },
    drillIds: ["drill-57", "drill-58", "drill-59", "drill-60"],
  },
  {
    id: "lesson-21",
    slug: "conversation",
    order: 21,
    title: { bn: "কথোপকথন", en: "Everyday conversation" },
    summary: {
      bn: "প্রশ্ন আর উত্তরের ছোট বাক্য, যেন কথা বলার মতো।",
      en: "Short question-and-answer sentences, the way people talk.",
    },
    intro: {
      bn: "এবার একটু লম্বা বাক্য, কিন্তু চেনা কথা। প্রশ্নচিহ্ন আর দাঁড়ি মনে রাখুন, আর প্রতিটি বাক্যে ছন্দ ধরে রাখুন।",
      en: "Now a little longer, but still familiar talk. Remember the question mark and the danda, and keep a steady rhythm in every sentence.",
    },
    keys: { bn: "প্রশ্ন ও উত্তর", en: "Questions and answers" },
    drillIds: ["drill-61", "drill-62", "drill-63", "drill-64"],
  },
  {
    id: "lesson-22",
    slug: "formal-writing",
    order: 22,
    title: { bn: "আবেদন ও নোটিশ", en: "Applications and notices" },
    summary: {
      bn: "বিদ্যালয়, অফিস আর পরীক্ষার আনুষ্ঠানিক বাক্য।",
      en: "Formal sentences for school, office and exams.",
    },
    intro: {
      bn: "আবেদন, নোটিশ আর চিঠিতে আনুষ্ঠানিক ভাষা লাগে। শব্দগুলো একটু লম্বা, তাই তাড়াহুড়ো না করে প্রতিটি শব্দ শেষ করুন।",
      en: "Applications, notices and letters use formal language. The words are longer, so finish each one without rushing.",
    },
    keys: { bn: "আনুষ্ঠানিক বাক্য", en: "Formal sentences" },
    drillIds: ["drill-65", "drill-66", "drill-67", "drill-68"],
  },
  {
    id: "lesson-23",
    slug: "exam-passage-1",
    order: 23,
    title: { bn: "চাকরির পরীক্ষা: অনুচ্ছেদ ১", en: "Job test passages 1" },
    summary: {
      bn: "শিক্ষা, যানজট, পরিবেশ আর স্বাস্থ্য নিয়ে চারটি লম্বা অনুচ্ছেদ।",
      en: "Four long passages on education, traffic, environment and health.",
    },
    intro: {
      bn: "চাকরির টাইপিং পরীক্ষায় অনেক সময় লম্বা অনুচ্ছেদ টাইপ করতে হয়। প্রতিটি অনুচ্ছেদ পড়ে তারপর শুরু করুন, আর ভুল হলে থেমে না গিয়ে সামনে এগোন।",
      en: "Job typing tests often ask for a long passage. Read each one, then begin, and keep going instead of stopping at a mistake.",
    },
    keys: { bn: "লম্বা অনুচ্ছেদ", en: "Long passages" },
    drillIds: ["drill-69", "drill-70", "drill-71", "drill-72"],
  },
  {
    id: "lesson-24",
    slug: "exam-passage-2",
    order: 24,
    title: { bn: "চাকরির পরীক্ষা: অনুচ্ছেদ ২", en: "Job test passages 2" },
    summary: {
      bn: "ভাষা, কৃষি, প্রযুক্তি আর পরীক্ষার প্রস্তুতি নিয়ে চারটি অনুচ্ছেদ।",
      en: "Four passages on language, farming, technology and exam preparation.",
    },
    intro: {
      bn: "শেষ চারটি অনুচ্ছেদ আরও বড়। একটানা টাইপ করে নিজের গতি আর ধৈর্য দুটোই মাপুন। শেষ না হওয়া পর্যন্ত থামবেন না।",
      en: "The last four passages are longer still. Type one in one go to test both your speed and your patience. Do not stop until the end.",
    },
    keys: { bn: "পরীক্ষার প্রস্তুতি", en: "Exam practice" },
    drillIds: ["drill-73", "drill-74", "drill-75", "drill-76"],
  },
];

export function lessonBySlug(slug: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.slug === slug);
}

export function lessonById(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id);
}

/**
 * The lesson before and after this one on the path. A missing end (or an
 * unknown id) reads as null, so the page can leave that link out.
 */
export function lessonNeighbors(id: string): { previous: Lesson | null; next: Lesson | null } {
  const index = lessons.findIndex((lesson) => lesson.id === id);
  if (index === -1) return { previous: null, next: null };
  return { previous: lessons[index - 1] ?? null, next: lessons[index + 1] ?? null };
}

export function lessonHref(lesson: Lesson, lang: Lang): string {
  return localizePath(`/lessons/${lesson.slug}`, lang);
}

/** Lesson numbers read better in the page's own digits, not Latin ones. */
export function localizedDigits(value: number, lang: Lang): string {
  return value.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB");
}

/** Prose for the lessons index. */
export interface LessonsCopy {
  title: string;
  description: string;
  h1: string;
  lead: string;
  criterion: string;
  keysLabel: string;
  startLabel: string;
  /** Badge on a lesson whose pass criterion has been met (lessons index). */
  passedLabel: string;
  /** Badge with the best accuracy so far when the lesson is not passed yet. */
  bestLabel: string;
  /** Badge on the first lesson whose pass criterion is still open. */
  startHereLabel: string;
  /** Previous/next lesson links at the foot of a lesson page. */
  previousLabel: string;
  nextLabel: string;
  /** Accessible name of the lesson-to-lesson navigation. */
  pathLabel: string;
}

export const lessonsCopy: Record<Lang, LessonsCopy> = {
  bn: {
    title: "পাঠ | Type Kori",
    description:
      "ধাপে ধাপে বাংলা টাইপিং শেখার চব্বিশটি পাঠ: স্বরবর্ণ থেকে যুক্তাক্ষর, দৈনন্দিন শব্দ, যতিচিহ্ন আর চাকরির পরীক্ষার অনুচ্ছেদ পর্যন্ত, প্রতিটিতে ৯০% নির্ভুলতার শর্ত।",
    h1: "পাঠগুলো",
    lead: "চব্বিশটি ছোট পাঠে সাজানো একটি পথ — শুরুতে বর্ণ, শেষে যতিচিহ্ন আর চাকরির পরীক্ষার লম্বা অনুচ্ছেদ। প্রতিটি পাঠে অল্প লেখা টাইপ করতে হয়, আর ৯০% নির্ভুলতা পেলেই পাঠ পাস। কোনো পাঠ লক করা নেই — যেকোনো পাঠ থেকেই শুরু করতে পারেন।",
    criterion: "পাসের শর্ত: ৯০% নির্ভুলতা",
    keysLabel: "এই পাঠের অক্ষর",
    startLabel: "পাঠ শুরু করুন",
    passedLabel: "পাস",
    bestLabel: "সেরা",
    startHereLabel: "এখান থেকে শুরু",
    previousLabel: "আগের পাঠ",
    nextLabel: "পরের পাঠ",
    pathLabel: "পাঠের পথ",
  },
  en: {
    title: "Lessons | Type Kori",
    description:
      "Twenty-four Bangla typing lessons, from the vowels to conjuncts, everyday words, punctuation and long job-test passages, each passed at 90% accuracy.",
    h1: "Lessons",
    lead: "A path of twenty-four short lessons, from the first letters to punctuation and long job-test passages. Each one is a brief drill, and you pass it at 90% accuracy or better. Nothing is locked, so you can start wherever you like.",
    criterion: "Pass at 90% accuracy",
    keysLabel: "Letters in this lesson",
    startLabel: "Start lesson",
    passedLabel: "Passed",
    bestLabel: "Best",
    startHereLabel: "Start here",
    previousLabel: "Previous lesson",
    nextLabel: "Next lesson",
    pathLabel: "Lesson path",
  },
};
