/**
 * The sample memory world used by "Try Dearly AI". Every person, place and event here is
 * invented. It is the only material the demo may send to the AI. It is plain data:
 * nothing here is read from, or written to, the database.
 */
import type { DiaryEntry } from "@/features/companion/core/diary-store";
import type { CardItem, EventItem, ReminderItem } from "@/features/companion/core/planner-tools";

/** The sample world has its own "today", so questions about "coming up" stay meaningful. */
export const SAMPLE_TODAY = "2026-11-20";

const page = (id: string, entry_date: string, title: string, mood: string | null, tags: string[], body_text: string): DiaryEntry =>
  ({ id, entry_date, title, mood, tags, body_text });

/** Mira's private diary. Only the Personal Agent demo reads this. */
export const PRIVATE_PAGES: readonly DiaryEntry[] = [
  page("sample-d01", "2026-01-04", "A year for brave things", "hopeful", ["goals", "art"],
    "I wrote three promises on the first page: apply to the Lakeside School of Art, learn Nani's cardamom bread properly, and stop hiding my sketchbook from people. Noor made me read them out loud on the phone."),
  page("sample-d02", "2026-01-19", "Biscuit arrives", "happy", ["biscuit", "home", "hana"],
    "Hana came home with a ginger kitten inside her coat. Ammi said no for almost four minutes. We named him Biscuit because he is the exact colour of one. He slept on my sketchbook."),
  page("sample-d03", "2026-02-08", "Cardamom bread, attempt one", "amused", ["nani", "baking"],
    "Nani says the dough tells you when it is ready. The dough did not tell me anything. The bread came out like a brick. Nani ate two slices anyway and said her first one was worse."),
  page("sample-d04", "2026-02-27", "The portfolio fear", "anxious", ["art", "portfolio"],
    "Twelve pieces for the Lakeside portfolio and I only like four. I keep comparing myself to everyone. Noor said to pick the ones that feel like me, not the ones that look impressive."),
  page("sample-d05", "2026-03-14", "Painting the old market", "calm", ["art", "market", "noor"],
    "Sat with Noor on the steps by the old clock market and painted the flower sellers. Noor read aloud from a terrible detective novel the whole time. This one is going in the portfolio."),
  page("sample-d06", "2026-03-30", "Portfolio sent", "relieved", ["art", "portfolio", "milestone"],
    "Sent it at 11:41 pm. The old market painting is first. I felt sick and then I felt light."),
  page("sample-d07", "2026-04-18", "Nani's 70th birthday", "grateful", ["nani", "birthday", "family"],
    "Seventy candles was a fire risk so we did seven. Hana played the song Nani used to sing to us, badly, on the keyboard. I gave Nani a small painting of her kitchen window and she cried and then told me the curtains were the wrong blue."),
  page("sample-d08", "2026-05-09", "The letter came", "overjoyed", ["art", "lakeside", "milestone"],
    "I got in. Lakeside School of Art said yes. I read it four times, then rang Noor before I told anyone in the house, and she screamed so loudly her neighbour knocked."),
  page("sample-d09", "2026-05-11", "What I have not told Noor", "worried", ["noor", "lakeside"],
    "Lakeside is nine hours away by bus. I am happy and I am scared that Noor and I will turn into birthday messages. I have not said this to her. I do not want to make the good news heavy."),
  page("sample-d10", "2026-06-21", "Hunza, first morning", "wonder", ["hunza", "trip", "noor"],
    "Woke up to the whole mountain pink. Noor and I walked to the old fort before breakfast. She dropped her camera cap down the steps and we spent half an hour finding it. I have never been this quiet and this happy."),
  page("sample-d11", "2026-06-24", "Apricots and rain", "joyful", ["hunza", "trip", "noor"],
    "A family on the path gave us a bag of apricots. It started to rain and we ate all of them under a shop awning. Noor said we should do one trip every year, no excuses."),
  page("sample-d12", "2026-07-15", "Cardamom bread, attempt six", "proud", ["nani", "baking", "milestone"],
    "It rose. It actually rose. Nani tore a piece, smelled it, and nodded. She gave me the old tin measuring cup she has had since she was married."),
  page("sample-d13", "2026-08-02", "Hana and the keyboard", "tender", ["hana", "family"],
    "Hana has been practising at night with headphones. She wants to audition for the youth orchestra and asked me not to tell anyone yet. I promised."),
  page("sample-d14", "2026-08-29", "Packing", "sad", ["lakeside", "home", "biscuit"],
    "Biscuit keeps climbing into the suitcase. Ammi folded the same sweater three times. I packed the tin measuring cup in my socks."),
  page("sample-d15", "2026-09-03", "Leaving day", "bittersweet", ["lakeside", "noor", "milestone"],
    "Noor came to the bus station at six in the morning with a blue notebook, the first half filled with letters to open later. I could not speak. First open letter: 'for your first bad day'."),
  page("sample-d16", "2026-09-22", "First bad day", "lonely", ["lakeside", "noor"],
    "The critique was brutal and I ate dinner alone. I opened Noor's letter. She wrote that bad days mean I am somewhere new, and to draw one ugly thing on purpose. I drew an ugly pigeon. It helped."),
  page("sample-d17", "2026-10-10", "Studio friends", "content", ["lakeside", "zayn"],
    "Zayn from the printmaking room showed me how to pull a linocut. We made eleven bad prints and one good one. I think I might have people here."),
  page("sample-d18", "2026-10-26", "Hana got a place", "proud", ["hana", "orchestra", "milestone"],
    "Hana rang: she is in the youth orchestra. Her first concert is on 12 December and she wants me in the front row."),
  page("sample-d19", "2026-11-06", "First exhibition slot", "excited", ["art", "exhibition", "lakeside"],
    "My linocut of Nani's hands was picked for the first-year exhibition on 4 December. I want to send Nani a photo but I want her to see it for real more."),
  page("sample-d20", "2026-11-15", "Missing home", "homesick", ["home", "nani", "biscuit"],
    "Made cardamom bread in the hostel kitchen with the tin cup. The whole floor came out to see. It smelled like Sunday at home. Rang Nani and held the phone over it, which she said was silly."),
];

const shared = (id: string, date: string, author: string, title: string, body: string): DiaryEntry =>
  ({ id, entry_date: date, title: `@${author}'s page: ${title}`, mood: null, tags: [author], body_text: body });

/** "Our Diary" of Mira and Noor: pages both chose to share. The Shared Memory Agent reads only this. */
export const SHARED_PAGES: readonly DiaryEntry[] = [
  shared("sample-s01", "2026-03-14", "noor_sample", "The market steps",
    "Official record: Mira painted the flower sellers while I performed chapter six of the worst detective novel ever written. The gardener did it. I am sure."),
  shared("sample-s02", "2026-03-14", "mira_sample", "The market steps",
    "Noor's detective voices were so bad that a flower seller came to check on us. The painting survived."),
  shared("sample-s03", "2026-05-09", "noor_sample", "SHE GOT IN",
    "Lakeside said yes! I screamed and my neighbour knocked. I am the first person she rang and I will be mentioning this for years."),
  shared("sample-s04", "2026-06-21", "mira_sample", "Hunza fort",
    "Pink mountain, empty fort, one lost camera cap. Found it on the ninth step from the bottom."),
  shared("sample-s05", "2026-06-24", "noor_sample", "The apricot agreement",
    "We ate an entire bag of apricots under an awning in the rain and agreed: one trip every year, no excuses. Next year is the sea. Signed, witnessed by the shopkeeper."),
  shared("sample-s06", "2026-09-03", "noor_sample", "The blue notebook",
    "I filled half of it with letters for later and left the other half empty for you to answer. Do not read ahead."),
  shared("sample-s07", "2026-09-22", "mira_sample", "The ugly pigeon",
    "Opened the first letter. Obeyed instructions. Attached is the ugliest pigeon in the city. Thank you."),
  shared("sample-s08", "2026-10-18", "noor_sample", "Sunday calls",
    "Rule of the house: Sundays at eight, we call, even if there is nothing to say. Especially then."),
  shared("sample-s09", "2026-11-08", "mira_sample", "Come and see it",
    "My linocut is in the first-year exhibition on 4 December. Please come. I will meet you at the bus."),
  shared("sample-s10", "2026-11-09", "noor_sample", "Ticket booked",
    "Booked the night bus for 3 December. Bringing the detective novel. You cannot stop me."),
];

export const SAMPLE_EVENTS: readonly EventItem[] = [
  { title: "First-year exhibition at Lakeside", next: "2026-12-04", time: "17:00", category: "milestone", repeat: "none", location: "Lakeside Gallery", date_basis: "explicit" },
  { title: "Hana's first orchestra concert", next: "2026-12-12", time: "18:30", category: "other", repeat: "none", location: "City Hall", date_basis: "explicit" },
  { title: "Nani's birthday", next: "2027-04-18", time: null, category: "birthday", repeat: "yearly", location: "Home", date_basis: "explicit" },
  { title: "Got into Lakeside School of Art", next: "2027-05-09", time: null, category: "milestone", repeat: "yearly", location: "", date_basis: "explicit" },
];

export const SAMPLE_REMINDERS: readonly ReminderItem[] = [
  { title: "Sunday call with Noor", when: "2026-11-22 20:00", repeat: "weekly", status: "scheduled" },
  { title: "Frame the linocut for the exhibition", when: "2026-11-28 10:00", repeat: "none", status: "scheduled" },
  { title: "Book a bus home for Hana's concert", when: "2026-11-25 09:00", repeat: "none", status: "scheduled" },
];

/** Understanding Cards that Mira and Noor chose to share with each other. */
export const SHARED_CARDS: readonly CardItem[] = [
  { id: "sample-c01", from: "noor_sample", kind: "support", prompt: "When I am stressed, what helps?", answer: "Do not fix it straight away. Ask if I want ideas or company. Usually company.", sharing: "shared with this space" },
  { id: "sample-c02", from: "mira_sample", kind: "support", prompt: "When I go quiet, what should you know?", answer: "I am usually overwhelmed, not upset with you. A small message with no question in it helps.", sharing: "shared with this space" },
  { id: "sample-c03", from: "noor_sample", kind: "appreciation", prompt: "What makes me feel remembered?", answer: "When someone brings up a small thing I said weeks ago.", sharing: "shared with this space" },
];
