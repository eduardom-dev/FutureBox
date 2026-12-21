// An in-memory design demo. It never creates an account or saves anything.
const day = 86400000;
export function makeSample() {
  const start = Date.now();
  const samples = [
    [
      "A little reminder",
      "peach",
      -1,
      -1,
      false,
      "I hope you remember to celebrate the small things, too. The early train you caught, the class you finished, the text you sent just to say hi. They all count.\n\nTake a walk today. Leave your headphones at home.",
    ],
    [
      "One year from today",
      "lilac",
      -2,
      363,
      false,
      "What surprised you this year? I hope you took a chance on something new.",
    ],
    [
      "After graduation",
      "mint",
      -13,
      102,
      false,
      "You made it. Remember everyone who stayed up late helping you get here.",
    ],
    ["A promise to myself", "pink", -63, 28, false, "Make more time for the people who matter."],
    [
      "The places we’ll go",
      "sky",
      -93,
      -25,
      true,
      "I wrote this on the ferry. The whole city was shining after the rain. Where are you reading it?",
    ],
    [
      "Before the next chapter",
      "butter",
      -190,
      -56,
      true,
      "Some days it’s enough to take the next step. What did you learn about yourself this season?",
    ],
  ];
  let rows = samples.map(([title, paper, written, opens, opened, message], i) => ({
    id: String(i + 1),
    title,
    paper,
    opened,
    message,
    created_at: new Date(start + written * day).toISOString(),
    unlock_at: new Date(start + opens * day + 5.5 * 3600000).toISOString(),
  }));
  function metadata({ message, ...cover }) {
    return cover;
  }
  return {
    async list() {
      return { letters: rows.map(metadata), now: new Date().toISOString() };
    },
    async create(input) {
      const letter = {
        ...input,
        id: String(Date.now()),
        created_at: new Date().toISOString(),
        opened: false,
      };
      rows = [letter, ...rows];
      return metadata(letter);
    },
    async edit(id, cover) {
      const letter = rows.find((row) => row.id === id);
      Object.assign(letter, cover);
      return metadata(letter);
    },
    async remove(id) {
      rows = rows.filter((row) => row.id !== id);
      return { id };
    },
    async open(id) {
      const letter = rows.find((row) => row.id === id);
      if (Date.parse(letter.unlock_at) > Date.now()) throw new Error("That letter is still sealed.");
      letter.opened = true;
      return { ...letter };
    },
  };
}
