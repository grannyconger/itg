// Lesson content: Investing vs Trading vs Gambling
// Everything students read lives here so it can be edited in one place.
// Pre-test and post-test answer keys are NOT here. They are a secret on the Worker.
// If you change scenarios s7 to s12, the CER prompts, or the rubric, the Worker copy (itg-content.js) must change too.
window.LESSON = {
  id: "itg-2026-11-24",
  title: "Invest, Trade, or Bet?",
  classCodes: ["2B", "4B"],

  // Day 2 of the lesson. Class state written on day 1 has no day field, so every page treats its open sections as closed.
  day: 2,

  // Only these sections save to the database. The question of the day sends one guess per student.
  saved: ["pre", "crypto", "cer", "sort", "post"],

  // Day 2, 25 minutes. Day 1 ran pre, hook, table, lab. Their content stays below so old work still reads.
  phases: [
    { id: "crypto", name: "Question of the day", minutes: 3 },
    { id: "review", name: "Three ways to grow money", minutes: 5 },
    { id: "cer", name: "CER practice", minutes: 6 },
    { id: "sort", name: "Scenario sorter", minutes: 5 },
    { id: "post", name: "Post-test", minutes: 5 },
    { id: "done", name: "Wrap up", minutes: 1 }
  ],

  // What students do in each section, shown on both projector pages.
  projectorSteps: {
    pre: ["Work on your own. This is not graded.", "Make your best guess.", "Write all three parts: Claim, Evidence, Reasoning."],
    hook: ["Pick your guess, then press Confirm.", "Write the real number on your notes sheet."],
    table: ["Watch the video.", "Fill in your notes sheet.", "Finish the quick check."],
    lab: ["Write your prediction first.", "Jordan: use the S&P 500 calculator.", "Casey: run 10 years, 5 times.", "Write your results on your notes sheet."],
    crypto: ["Type your guess in dollars.", "Press Send my guess.", "Wait for the reveal."],
    review: ["Read the table.", "Copy two key numbers to your notes sheet."],
    cer: ["Finish the 4 required items.", "Done early? Try the bonus items.", "Ask: can I point to it, or does it explain why?"],
    sort: ["Round 1: pick the label.", "Round 2: scenarios 7, 8, and 9. Add evidence and reasoning.", "Use the coach, then revise."],
    post: ["Work on your own. This is graded.", "Use a number from your notes sheet.", "Submit all three parts."],
    done: ["Turn in your notes sheet.", "Make sure your post-test is submitted."]
  },

  // ---------- DAY 2 QUESTION OF THE DAY ----------
  crypto: {
    q: "In 2010, someone bought 2 pizzas using 10,000 Bitcoin (worth about $30). How much is 10,000 Bitcoin worth today?",
    coins: 10000,
    followUp: "What emotion do you think the pizza buyer feels now?"
  },

  // ---------- DAY 2 REVIEW ----------
  review: {
    rows: [
      { label: "What it is", investing: "Buying and holding something that can grow, for years", trading: "Buying and selling fast to profit from short-term price swings", gambling: "Betting money on an outcome where the house sets the odds" },
      { label: "Time frame", investing: "Years to decades", trading: "Minutes to weeks", gambling: "Seconds to one game" },
      { label: "Who has the odds?", investing: "Over long periods, the odds have favored you", trading: "Hard to call, most short-term traders lose to the market", gambling: "The house, every time" },
      { label: "Example", investing: "$300 a month into an S&P 500 index fund", trading: "Buying a stock at 9:45 am and selling at 2 pm", gambling: "A $10 sports bet or a $2 Powerball ticket" }
    ],
    numbers: [
      { value: "$9 vs $10", label: "A $10 bet that wins pays $9. A loss costs $10." },
      { value: "House edge", label: "That missing $1 is the sportsbook's built-in cut" },
      { value: "About 53%", label: "Wins needed just to break even" },
      { value: "1 in 292 million", label: "Odds of winning the Powerball jackpot" },
      { value: "$109 billion", label: "Spent on lottery tickets in the U.S. in 2025" }
    ],
    // Shown when the class has no saved lab results
    labDefaults: { casey: "about -$1,800", jordan: "about double the $36,000 put in" },
    note: "Use these numbers on your notes sheet and in your CER."
  },

  // ---------- PRE-TEST ----------
  pre: {
    mc: [
      {
        id: "pre1",
        q: "Kayla checks crypto prices all day and buys and sells within a few hours, hoping to profit from price swings. Which statement BEST describes her approach?",
        choices: [
          "She is investing, because she owns crypto",
          "She is trading, which carries more risk because it depends on correctly predicting short-term price moves",
          "She is investing, because crypto grows about 7% per year",
          "She is trading, which lowers her risk because she never holds anything for long"
        ],
        tag: "trading"
      },
      {
        id: "pre2",
        q: "All of the following are true about investing in an S&P 500 index fund, EXCEPT...",
        choices: [
          "You own small pieces of hundreds of companies",
          "It guarantees you will never lose money",
          "Its value can go down in the short term",
          "It has historically grown over long periods of time"
        ],
        tag: "investing"
      },
      {
        id: "pre3",
        q: "Ava invests $1,000 at age 20. Ben invests $1,000 at age 45. Neither adds more money, and both earn the same average return until age 65. Which statement BEST explains the outcome?",
        choices: [
          "Ava ends with more money because her money had more years to grow",
          "Ava ends with more money because younger people earn a higher rate of return",
          "Ben ends with more money because his money had less time to lose value",
          "They end with the same amount because they each invested $1,000"
        ],
        tag: "time"
      },
      {
        id: "pre4",
        q: "A sports bettor places $10 bets. A win pays $9 and a loss costs $10. If he wins exactly half of his bets, what happens over many bets?",
        choices: [
          "He breaks even",
          "He slowly loses money",
          "He slowly makes money",
          "He doubles his money"
        ],
        tag: "house-edge"
      },
      {
        id: "pre5",
        q: "Why do lotteries offer lots of small $4 and $7 prizes?",
        choices: [
          "Because the law requires every player to win something",
          "To keep players feeling like they are winning, while paying out very little",
          "Because small prizes cost the lottery more money than the jackpot",
          "To make the jackpot easier to win"
        ],
        tag: "gambling"
      }
    ],
    cer: {
      id: "preCER",
      prompt: "Your friend says buying $20 of lottery tickets every week is a smart way to get rich. Is she right? Write a Claim, Evidence, and Reasoning.",
      factBox: [
        "Odds of winning the Powerball jackpot: about 1 in 292 million",
        "Odds of winning ANY Powerball prize: about 1 in 25, and most prizes are $4 or $7",
        "Americans spent about $109 billion on lottery tickets in 2025",
        "$20 a week is $1,040 a year"
      ]
    }
  },

  // ---------- POST-TEST ----------
  post: {
    mc: [
      {
        id: "post1",
        q: "Marcus checks stock prices several times a day and often buys and sells shares within the same week, hoping to profit from price swings. Which statement BEST describes his approach?",
        choices: [
          "He is investing, because he is putting his money into the stock market",
          "He is trading, which carries more risk because it depends on correctly predicting short-term price movements",
          "He is investing, because he is counting on the market's long-term average growth of about 7% per year",
          "He is trading, which lowers his risk because he never holds any single stock for long"
        ],
        tag: "trading", source: "NGPF exit ticket"
      },
      {
        id: "post2",
        q: "All of the following are reasons to invest, EXCEPT...",
        choices: [
          "To minimize the impact of inflation on purchasing power",
          "To earn a consistent rate of return with lower risk than typical savings accounts",
          "To build wealth by reinvesting your returns and letting them grow",
          "To earn higher average rates of return than you would in a typical savings account"
        ],
        tag: "investing", source: "NGPF exit ticket"
      },
      {
        id: "post3",
        q: "James and Tomas each invest $2,000 and never add more money. James invests at age 25, and Tomas invests at age 40. Both earn the same average annual return of 7% until age 65. Which statement BEST explains the outcome?",
        choices: [
          "James ends with more money because his investment had more years to grow",
          "James ends with more money because early investments earn a higher rate of return",
          "Tomas ends with more money because his investment had less time to lose value",
          "They end with the same amount because they each invested the same amount"
        ],
        tag: "time", source: "NGPF exit ticket"
      },
      {
        id: "post4",
        q: "Casey bets $10 a day. A win pays $9 and a loss costs $10. To break even, about what percent of bets does he need to win?",
        choices: ["45%", "50%", "About 53%", "75%"],
        tag: "house-edge"
      },
      {
        id: "post5",
        q: "Which of these is gambling?",
        choices: [
          "Putting $100 a month into an index fund for 30 years",
          "Betting $25 on a game where the sportsbook keeps a cut of every bet",
          "Buying a stock in the morning and selling it in the afternoon",
          "Putting money in a savings account"
        ],
        tag: "gambling"
      }
    ],
    cer: {
      id: "postCER",
      prompt: "Your cousin wants to get rich by betting $10 a day on sports. Should he? Write a Claim, Evidence, and Reasoning. Use at least one number from your notes sheet.",
      // The class lab results are added below these on the student page.
      factBox: [
        "A $10 bet that wins pays $9. A loss costs $10.",
        "That missing $1 is the house edge, the sportsbook's built-in cut",
        "You need to win about 53% of bets just to break even",
        "Odds of winning the Powerball jackpot: about 1 in 292 million",
        "Americans spent about $109 billion on lottery tickets in 2025"
      ]
    }
  },

  // ---------- HOOK ----------
  hook: {
    q: "How much do Americans spend on lottery tickets each year?",
    choices: ["$1 billion", "$12 billion", "$55 billion", "$109 billion"],
    answer: 3,
    reveal: "About $109 billion in 2025 (Statista)."
  },

  // ---------- 3-COLUMN TABLE ----------
  table: {
    rows: [
      { label: "What you do", investing: "Buy and hold something that can grow", trading: "Buy and sell fast to profit from price swings", gambling: "Bet money on an outcome" },
      { label: "Time frame", investing: "Years to decades", trading: "Minutes to weeks", gambling: "Seconds to one game" },
      { label: "Who has the odds?", investing: "Over long periods, the odds have favored you", trading: "Hard to call, most short-term traders lose to the market", gambling: "The house, every time" },
      { label: "Everyday analogy", investing: "Planting an orchard", trading: "Flipping sneakers", gambling: "A carnival game" }
    ],
    blanks: [
      { id: "t1", text: "Investing is about the ____ term.", answers: ["long"] },
      { id: "t2", text: "Trading depends on predicting ____-term price moves.", answers: ["short"] },
      { id: "t3", text: "In gambling, the ____ always has the edge.", answers: ["house", "casino", "sportsbook"] }
    ]
  },

  // ---------- SIM LAB ----------
  lab: {
    jordan: {
      url: "https://dqydj.com/sp-500-periodic-reinvestment-calculator-dividends/",
      steps: [
        "Open the S&P 500 calculator (button below).",
        "Set the starting month to November 2016.",
        "Set the ending month to the newest month it allows.",
        "Starting amount: $0. Monthly investment: $300.",
        "Leave everything else alone. Click Calculate.",
        "Type the Final Portfolio Value below."
      ],
      invested: 36000
    },
    casey: { dailyBet: 10, winPays: 9, lossCosts: 10, winRate: 0.5, monthlyDeposit: 300, years: 10, runs: 5 },
    powerball: { ticket: 2, budgets: [100, 1000, 10000] }
  },

  // ---------- CER PRACTICE ----------
  cer: {
    // Each part of a CER answers one question. Students see these questions everywhere they write.
    parts: {
      C: { name: "Claim", q: "What is your answer?", help: "One sentence that answers the question. It can start with Yes or No." },
      E: { name: "Evidence", q: "What is your proof?", help: "A fact, a number, or something that happened. Something you can point to." },
      R: { name: "Reasoning", q: "Why does your proof show your answer is right?", help: "Connect your proof to your answer. Use because, so, or this means." }
    },
    detective: "Evidence is the clue. Reasoning is the detective explaining what the clue means.",
    tests: {
      C: "What is your answer? One sentence.",
      E: "What is your proof? A fact or number you can point to.",
      R: "Why does your proof show your answer is right? Use because, so, or this means."
    },
    dailyLife: [
      { topic: "Weather", C: "I should bring a jacket today.", E: "My weather app says it will be 41 degrees at 3 pm.", R: "41 degrees is cold enough that I'll be freezing walking to my car, so a jacket keeps me comfortable." },
      { topic: "Phone", C: "I need to charge my phone before practice.", E: "My battery is at 12%.", R: "12% won't last the 3 hours I'll be gone, so my phone will die before I can call for a ride." },
      { topic: "Food", C: "This milk has gone bad.", E: "The date says Nov 10 and it smells sour.", R: "Milk two weeks past its date that smells sour has spoiled, so drinking it could make me sick." },
      { topic: "Sports", C: "Coach should start Jayden at quarterback.", E: "Jayden completed 70% of his passes in the last 3 games.", R: "Completing more passes means fewer turnovers, which gives the team a better chance to win." },
      { topic: "Shopping", C: "The 2-pack is the better deal.", E: "One costs $3. The 2-pack costs $5.", R: "The 2-pack works out to $2.50 each, so I save 50 cents on every one." },
      { topic: "Gaming", C: "The Wi-Fi is making my game lag.", E: "My ping jumped from 30 to 250 when my brother started streaming.", R: "A higher ping means a slower connection, and it spiked right when he started using the internet." }
    ],
    openers: {
      C: ["I think...", "I believe...", "My answer is...", "Yes, ___ should...", "No, ___ should not...", "___ is an example of (investing / trading / gambling).", "The better choice is..."],
      E: ["The data shows...", "In the simulation, ...", "According to my notes, ...", "I saw that...", "For example, ...", "___ out of ___ times, ...", "The number ___ shows that..."],
      R: ["This shows that... because...", "This matters because...", "This means...", "Because of the house edge, ...", "Over a long time, this means...", "This proves my claim because...", "If this keeps happening, ..."]
    },
    // Day 2 practice. New ids (p1 to p8) so answers to the day 1 items (c1 to c8, in git history) do not count here.
    // Students must finish these four. The rest are bonus.
    required: ["p2", "p3", "p7", "p8"],
    items: [
      {
        id: "p1", type: "match", title: "Match: the phone plan",
        prompt: "Match each sentence to the question it answers.",
        sentences: [
          { text: "My plan costs $65 a month, and I only use 3 GB of data.", answer: "E" },
          { text: "I should switch to a cheaper phone plan.", answer: "C" },
          { text: "I am paying for much more data than I use, so a smaller plan would save me money every month.", answer: "R" }
        ]
      },
      {
        id: "p2", type: "label", title: "Label it: the pizza Bitcoin",
        prompt: "Pick Claim, Evidence, or Reasoning for each sentence.",
        sentences: [
          { text: "Keeping the 10,000 Bitcoin would have been a better choice than buying the pizzas.", answer: "C" },
          { text: "The 10,000 Bitcoin were worth about $30 in 2010.", answer: "E" },
          { text: "Today those same coins are worth hundreds of millions of dollars.", answer: "E" },
          { text: "Because the price of Bitcoin rose so much over 15 years, the coins became worth far more than the pizzas.", answer: "R" }
        ]
      },
      {
        id: "p3", type: "mc", title: "Spot the mistake",
        prompt: "Maya wrote this CER.\n\nClaim: Sports betting is a bad way to make money.\nEvidence: A $10 bet that wins only pays $9.\nReasoning: Sports betting is risky and you can lose money.\n\nWhat is wrong with her Reasoning?",
        choices: [
          "Nothing. It is strong reasoning.",
          "It never explains how the $9 payout makes bettors lose money over time.",
          "It is a number, so it is really Evidence.",
          "It disagrees with her Claim."
        ],
        answer: 1,
        explain: "Her reasoning does not use her proof. Strong reasoning connects them: a win pays $9 but a loss costs $10, so even winning half your bets slowly drains your money."
      },
      {
        id: "p4", type: "fill", title: "Fill in the blank",
        prompt: "Complete the Reasoning: \"Jordan's money grew because he left it invested for many ______, so his gains had time to keep growing.\"",
        answers: ["years", "year", "decades"],
        hint: "Hint: it is a unit of time. Investing is about the long term.",
        explain: "Time is what made Jordan's money grow. Investing is about the long term."
      },
      {
        id: "p5", type: "label", title: "Label it: the day trader",
        prompt: "Pick Claim, Evidence, or Reasoning for each sentence.",
        sentences: [
          { text: "Day trading is not a reliable way for Riley to build wealth.", answer: "C" },
          { text: "Riley made 40 trades last month and ended the month down $220.", answer: "E" },
          { text: "Each trade is a guess about a short-term price move, so every extra trade is another chance to guess wrong.", answer: "R" }
        ]
      },
      {
        id: "p6", type: "mc", title: "Pick the best evidence",
        prompt: "Claim: The index fund was a better choice than sports betting.\nWhich sentence is the BEST proof?",
        choices: [
          "Index funds are just better.",
          "Jordan put in $36,000 and ended with about double that, while Casey lost money in most of his runs.",
          "This means time helps your money grow.",
          "My cousin says betting is fun."
        ],
        answer: 1,
        explain: "Evidence is proof you can point to, like the numbers from the lab. \"This means...\" is reasoning. \"Just better\" and \"my cousin says\" are opinions."
      },
      {
        id: "p7", type: "mc", title: "Pick the best reasoning",
        prompt: "Claim: Buying a lottery ticket every week is a poor plan to get rich.\nEvidence: The odds of winning the Powerball jackpot are about 1 in 292 million.\nWhich sentence is the BEST reasoning?",
        choices: [
          "The lottery is a waste of money.",
          "The odds are about 1 in 292 million.",
          "With odds that small, a person could buy a ticket every week for their whole life and almost surely never win, so nearly all the money is lost.",
          "I would never play the lottery."
        ],
        answer: 2,
        explain: "C connects the proof to the answer and explains why. B only repeats the evidence. A and D are opinions."
      },
      {
        id: "p8", type: "short", title: "Write the Reasoning",
        prompt: "Claim: Lena should not put all her savings into a meme coin.\nEvidence: The coin's price dropped 60% in one week last month.\nWrite ONE Reasoning sentence. It answers: why does the proof show the answer is right?",
        model: "This shows the price can swing wildly in just days, so if it drops again right after she buys, she could lose most of her savings.",
        keywords: ["because", "so", "means", "shows", "since", "therefore"]
      }
    ]
  },

  // ---------- SCENARIO SORTER ----------
  sorter: {
    // Day 2: round 1 plus these from round 2. The rest of round 2 is bonus.
    required2: ["s7", "s8", "s9"],
    round1: [
      { id: "s1", text: "Maya puts $50 a month into an S&P 500 index fund and plans to leave it until she's 60.", answer: "investing", why: "Long time frame and she owns pieces of hundreds of companies." },
      { id: "s2", text: "Devon buys a hyped stock at 9:45 am and sells it at 2 pm to grab a quick jump.", answer: "trading", why: "Bought and sold the same day to profit from a price swing." },
      { id: "s3", text: "Jalen puts $20 on a 4-team parlay for Sunday's games.", answer: "gambling", why: "A bet on game outcomes where the sportsbook sets the odds." },
      { id: "s4", text: "Aria spends $100 on scratch-offs hoping to hit $10,000.", answer: "gambling", why: "The lottery pays out less than it takes in. The house has the edge." },
      { id: "s5", text: "The market drops 20%, and Sam keeps adding $100 a month to his index fund.", answer: "investing", why: "He holds through a short-term drop because he's in it for the long term." },
      { id: "s6", text: "Priya buys shares of a company the day before it reports earnings and plans to sell the next morning.", answer: "trading", why: "A one-day bet on a price move. Short time frame." }
    ],
    round2: [
      { id: "s7", text: "Chris buys a meme coin because TikTok says it will \"moon\" this week. He plans to sell Friday.", answer: "trading", accept: ["trading", "gambling"], why: "Short time frame on a price swing. It's so hype-driven it acts a lot like gambling, so either label works with strong reasoning." },
      { id: "s8", text: "Elijah's grandma gives him $500. He puts it in a retirement fund and won't touch it for 40 years.", answer: "investing", why: "Very long time frame, money stays invested to grow." },
      { id: "s9", text: "Nia plays $5 hands of online blackjack on her phone.", answer: "gambling", why: "A casino game where the house has a built-in edge." },
      { id: "s10", text: "Owen uses an app to buy and sell Tesla shares about 15 times a week.", answer: "trading", why: "Frequent buying and selling to catch short-term price moves." },
      { id: "s11", text: "Bella buys 10 Super Bowl squares at $10 each.", answer: "gambling", why: "Money on a game outcome decided by chance." },
      { id: "s12", text: "Leo researches 3 companies, buys their shares, and plans to hold them for 10+ years.", answer: "investing", why: "Owns businesses he researched for the long term." }
    ]
  },

  rubric: {
    4: "Clear claim. Specific evidence with a number. Reasoning explains WHY using an idea from class (house edge, time, owning companies).",
    3: "All three parts. Reasoning is there but general.",
    2: "A part is missing, or evidence and reasoning are mixed up.",
    1: "Claim only, or off topic."
  }
};
