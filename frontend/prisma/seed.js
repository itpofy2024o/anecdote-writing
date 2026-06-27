const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

async function newUserRegister() {
  const hashedPasswordAdmin = await bcrypt.hash(
    "iopjklbnm111!!!", 10
  );

  await prisma.admin.create({
    data: {
      display: "bestFartToday",
      username: "bananaisnotripe",
      password: hashedPasswordAdmin,
    },
  });

  await prisma.question.create({
    data: {
      question: "Which one film that you will watch at least once a year?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What transport do you take mostly?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What kind of wedding cake you like it to be?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Whose songs you love to indulge into when you are sad?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Whose songs you love to indulge into when you are bored?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Whose songs you love to indulge into when you are delighted?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Why this job?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What childhood dream that you discarded?"
    }
  });
  await prisma.question.create({
    data: {
      question: "How would you like the world to be?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Should you meet your role model, what will do you then?"
    }
  });
  await prisma.question.create({
    data: {
      question: "If you have a trendy youtube channel, what content will be your focus?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Best subject at school being?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Nickname of your close friend and why?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Do you think advancing into workplace without college is great?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Particular meaning of your given name?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Any motto or quote from you or from others that you find aspirational?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What are your mbti and horoscope type?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Linux vs Mac vs Windows?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Pop vs R&B vs Country vs Classical?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What history you would like to change?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Favorite genre of films?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Most brilliant actor or actress in your opinion is?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Do you like Young Sheldon or Sheldon from BBT?"
    }
  });
  await prisma.question.create({
    data: {
      question: "If you have a painting as a gift, what content will that be?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Any habbit you will like to develop?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Coffee vs Tea vs Fruit Juice?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Show me your best rizz?"
    }
  });
  await prisma.question.create({
    data: {
      question: "What languages do you know?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Are you religious?"
    }
  });
  await prisma.question.create({
    data: {
      question: "Rocket Sport vs Contact Sport?"
    }
  });

  await prisma.plan.create({
    data: {
      name: "Free",
      price: 0.0,
      preColLim: 0,//read
      preColUp: 4,
      ownColLim: 1,//# writing
      ownColUp: 4,
      ownWdLim: 10000,
      ownWdUp: 4,// up 10k
    },
  });

  await prisma.plan.create({
    data: {
      name: 'Basic',
      price: 12.99,
      preColLim: 3,
      preColUp: 3,
      ownColLim: 3,
      ownColUp: 3,
      ownWdLim: 20000,
      ownWdUp: 3,
    },
  });

  await prisma.plan.create({
    data: {
      name: 'Standard',
      price: 29.99,
      preColLim: 6,
      preColUp: 2,
      ownColLim: 7,
      ownColUp: 2,
      ownWdLim: 50000,
      ownWdUp: 2,
    },
  }); 
  
  await prisma.plan.create({
    data: {
      name: 'Exclusive',
      price: 69.99,
      preColLim: 9,
      preColUp: 1.5,
      ownColLim: null,
      ownColUp: 0,
      ownWdLim: 100000,
      ownWdUp: 1.5,
    },
  });
}

async function main() {
  await newUserRegister();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });