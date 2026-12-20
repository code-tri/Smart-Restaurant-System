export const ENGAGEMENT_SETTINGS_ID = 'engagement-settings';

export type QuizQuestionSeed = {
  _key: string;
  _type: 'quizQuestion';
  question: string;
  options: string[];
  correctIndex: number;
  points: number;
};

export const DEFAULT_QUIZ_QUESTIONS: QuizQuestionSeed[] = [
  {
    _key: 'q1',
    _type: 'quizQuestion',
    question: 'Which chili is usually the mildest?',
    options: ['Habanero', 'Bell pepper', 'Ghost pepper', 'Scotch bonnet'],
    correctIndex: 1,
    points: 5,
  },
  {
    _key: 'q2',
    _type: 'quizQuestion',
    question: 'What does “al dente” describe?',
    options: [
      'A very spicy sauce',
      'Pasta cooked firm to the bite',
      'A dessert wine',
      'Food served raw',
    ],
    correctIndex: 1,
    points: 5,
  },
  {
    _key: 'q3',
    _type: 'quizQuestion',
    question: 'Which spice is the main heat in a classic curry paste?',
    options: ['Cinnamon', 'Chili', 'Vanilla', 'Saffron'],
    correctIndex: 1,
    points: 5,
  },
];

export const DEFAULT_ENGAGEMENT_SETTINGS = {
  _id: ENGAGEMENT_SETTINGS_ID,
  _type: 'engagementSettings' as const,
  wifiName: 'SmartQR-Guest',
  wifiPassword: 'bistro-guest',
  bankName: 'Habib Bank',
  accountTitle: 'Smart QR Bistro',
  accountNumber: 'PK00SMAR0000001234567890',
  pointsPerUnit: 1,
  quizQuestions: DEFAULT_QUIZ_QUESTIONS,
};

export type EngagementSettingsDoc = {
  _id: string;
  wifiName?: string | null;
  wifiPassword?: string | null;
  bankName?: string | null;
  accountTitle?: string | null;
  accountNumber?: string | null;
  pointsPerUnit?: number | null;
  quizQuestions?: Array<{
    _key?: string;
    question?: string | null;
    options?: string[] | null;
    correctIndex?: number | null;
    points?: number | null;
  }> | null;
};
