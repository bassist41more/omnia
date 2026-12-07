// The Idea Wall — ten build ideas, each framed as a small business missing
// its first tool. Clicking a card loads its full brief into the prompt box.

const IDEAS = [
  {
    tag: 'Make money',
    title: 'Quote-in-a-Minute',
    pitch:
      'Customers answer five questions and get an instant ballpark price — you get the lead before your competitor even calls back.',
    prompt:
      'Build a quote calculator for a painting business: the customer picks rooms, wall condition, and paint quality, and it gives an instant ballpark price range, then shows a form to book the job with their name and phone number.',
  },
  {
    tag: 'Make money',
    title: 'The Flip Decider',
    pitch:
      "Point it at anything you'd resell — books, tools, vinyl — and it tells you buy, haggle, or walk away. Every reseller wishes this lived in their pocket.",
    prompt:
      'Build a resale flip decider: I type what an item costs at the thrift store and what it usually sells for, and it subtracts fees and shipping, then gives me a big BUY, HAGGLE, or WALK AWAY verdict with the profit shown.',
  },
  {
    tag: 'Open a shop',
    title: 'One-Page Storefront',
    pitch:
      "No website, no monthly fees — one page that shows what you're selling, what it costs, and how to pay you. A whole business on a single screen.",
    prompt:
      'Build a one-page storefront for selling used books: a shelf of items with photos drawn as colorful covers, prices, a cart that adds up the total, and a checkout button that shows an order summary.',
  },
  {
    tag: 'Run the crew',
    title: 'Shift-Swap Board',
    pitch:
      'Every workplace has the same group-chat chaos when someone needs a shift covered. This turns it into one board where swaps get claimed, not buried.',
    prompt:
      'Build a shift-swap board for a work crew: people post a shift they want to give up with the date and hours, coworkers tap to claim it, and claimed shifts move to a covered list with the new person\'s name.',
  },
  {
    tag: 'Run the crew',
    title: 'Side-Hustle Ledger',
    pitch:
      "Cash jobs, who owes what, what the materials cost — the stuff that lives in your head and your texts. Put it in one ledger and tax season stops hurting.",
    prompt:
      "Build a side-job money tracker: I add jobs with what I charged, what materials cost, and whether I've been paid yet. It shows total earned, total still owed to me, and profit per job.",
  },
  {
    tag: 'Run the crew',
    title: 'Route & Mileage Log',
    pitch:
      "Every mile you drive for work is money back at tax time, and nobody logs them. One tap to start, one tap to stop — that's the whole product.",
    prompt:
      'Build a work mileage log: a big start trip and end trip button, fields for where I went and why, and a running list of trips with total miles this month calculated automatically.',
  },
  {
    tag: 'Think bigger',
    title: 'Town Hall in a Box',
    pitch:
      'Small towns and clubs run on paper sign-up sheets. A tiny app for meeting agendas, votes, and dues could serve every lodge, church, and league around.',
    prompt:
      'Build a small club manager: a member list with who has paid their dues, a meeting agenda list anyone can add to, and a simple yes/no vote counter for motions.',
  },
  {
    tag: 'Think bigger',
    title: 'The Honest Suggestion Box',
    pitch:
      'Bosses say they want feedback; nobody believes the box on the wall. An anonymous drop box with a public answer board actually gets used.',
    prompt:
      "Build an anonymous suggestion box: people submit a suggestion with no name attached, and there's a board where each suggestion shows a response from the manager once it's been answered.",
  },
  {
    tag: 'Just for fun',
    title: 'Game-Night League HQ',
    pitch:
      "Every game night ends with an argument about who's actually winning this year. Settle it forever with standings, streaks, and a trophy that changes hands.",
    prompt:
      "Build a game-night league tracker: add players, record who won each game night, and show standings with wins, win streaks, and who's holding the trophy right now.",
  },
  {
    tag: 'Just for fun',
    title: 'Settle It Machine',
    pitch:
      'Coin flips are boring. A dramatic wheel of decisions — where to eat, who drives, who picks the movie — turns a stalemate into the best part of the night.',
    prompt:
      'Build a decision wheel: I type in choices like restaurants or chores, tap spin, and a big colorful wheel spins and lands on one with a celebration. Keep a history of what it picked.',
  },
];

module.exports = IDEAS;
