export type Question = {
  readonly id: string
  readonly question: string
  readonly answer: string
  /** One mono line of facts beside the answer. */
  readonly facts: string
}

export const questions: readonly Question[] = [
  {
    id: "training",
    question: "How much training will I need?",
    answer:
      "Twelve weeks, most of it from home. A coach visits for fitness work and your flight-suit fitting; the last ten days are at our training centre, with a centrifuge run, a parabolic flight and two full mission rehearsals. No experience is needed.",
    facts: "12 weeks · 10 days on site",
  },
  {
    id: "health",
    question: "Do I need to be in perfect health?",
    answer:
      "No. You need a medical clearance, not an athlete’s body. Our flight surgeons review your history, run a standard panel and a cardiac stress test, and stay with you from the first session to a week after landing. Most conditions that are well managed on the ground are fine in orbit.",
    facts: "Clearance · flight surgeon throughout",
  },
  {
    id: "safety",
    question: "How safe is it?",
    answer:
      "The capsule carries a launch escape system that can pull you clear at any moment from the pad to orbit. The station keeps a docked return vehicle with a seat for every guest, and two professional crew fly every mission. We publish a full report after each one.",
    facts: "Escape system · 2 crew per flight",
  },
  {
    id: "packing",
    question: "What should I pack?",
    answer:
      "Very little. Each guest has 8 kg of personal allowance: photographs, a book, something to wear for dinner. Flight suits, sleepwear, toiletries and cameras wait in your cabin, sized from your fitting.",
    facts: "8 kg per guest",
  },
  {
    id: "connectivity",
    question: "Can I stay connected?",
    answer:
      "If you want to. A laser link gives every cabin broadband, enough for a video call home. Quiet hours are set at your request, and most guests ask for more of them as the week goes on.",
    facts: "Laser link · quiet hours on request",
  },
  {
    id: "cancellation",
    question: "What if I need to cancel?",
    answer:
      "Your deposit is fully refundable until 90 days before launch. After that, you can move to any later flight at no charge. If we postpone a flight, for weather or any other reason, you choose: a new date or a full refund.",
    facts: "Refundable to T-90 days",
  },
  {
    id: "launch-site",
    question: "Where do we launch from?",
    answer:
      "Most missions fly from Mojave, California. Some leave from Kourou, Cape Canaveral or Mahia, depending on the season’s launch windows, and your reservation names yours. You and one companion stay at the launch-site lodge for the final four days.",
    facts: "Mojave · 35.05° N 118.15° W",
  },
  {
    id: "age",
    question: "Is there an age limit?",
    answer:
      "Every guest must be 18 or older on launch day. There is no upper limit: medical clearance, not age, decides who flies.",
    facts: "18+ · no upper limit",
  },
]

/** FAQPage structured data, from the same copy. */
export const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
} as const
