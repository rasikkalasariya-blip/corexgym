export const routes = {
  '/': ['Build Your Strongest Self', 'Expert coaching, modern equipment and goal-led training at COREXGYM. Explore the gym and reserve your free trial.'],
  '/programs': ['Training Programs', 'Find a training program for strength, muscle gain, conditioning, mobility or one-on-one coaching.'],
  '/free-trial': ['Claim Your Free Trial', 'Reserve a first visit at COREXGYM and get an introduction to the training floor.'],
  '/membership': ['Membership & Pricing', 'Compare Starter, Performance and Elite membership plans, with monthly and annual options.'],
  '/checkout': ['Membership Checkout', 'Review your selected COREXGYM membership and choose your payment method.'],
  '/booking-confirmation': ['Booking Confirmation', 'Review your COREXGYM trial reservation.'],
  '/about': ['About COREXGYM', 'The coaching pillars and training philosophy behind COREXGYM.'],
  '/trainers': ['Trainers & Coaches', 'Meet the coaches and explore strength, conditioning and mobility consultations.'],
  '/schedule': ['Class Schedule', 'Browse group classes by date, discipline and coach.'],
  '/calculators': ['Fitness Calculators', 'Estimate adult resting energy, daily maintenance calories, BMI and macros.'],
  '/facilities': ['Facilities & Zones', 'Tour the barbell floor, cardio deck and functional turf at COREXGYM.'],
  '/transformations': ['Member Transformations', 'Explore examples of what consistent training can look like.'],
  '/blog': ['Training Blog', 'Practical guides on strength, training routines and nutrition from COREXGYM.'],
  '/contact': ['Contact & Location', 'Send COREXGYM a question about your visit, membership or coaching.'],
  '/login': ['Member Login', 'Sign in to your COREXGYM member account.'],
  '/forgot-password': ['Reset Your Password', 'Request a COREXGYM password reset.'],
  '/privacy-policy': ['Privacy Policy', 'Read how COREXGYM uses submitted information and analytics preferences.'],
  '/terms': ['Terms & Conditions', 'Read the terms for trial reservations, classes and membership checkout.'],
  '/member/dashboard': ['Member Dashboard', 'Manage your reservations and view membership activity.'],
  '/admin': ['Administration', 'Manage COREXGYM bookings, pricing and content.'],
} as const;

export const privateRoutes = ['/checkout', '/booking-confirmation', '/login', '/forgot-password', '/member/dashboard', '/admin'];

export const navigation = [
  ['Home', '/'], ['About Us', '/about'], ['Programs', '/programs'], ['Membership', '/membership'],
  ['Trainers', '/trainers'], ['Fitness Tools', '/calculators'], ['Contact', '/contact'],
] as const;

export const programs = [
  { slug: 'weight-loss', name: 'Weight Loss', title: 'Weight Loss & Metabolic Burn', category: 'Fat Loss', image: 'weight-loss', level: 'All levels', description: 'Build stamina, improve conditioning and develop habits you can sustain.', benefit: 'Progressive circuits pair resistance movements with manageable aerobic work. Start at a pace where you can keep good form and add volume as you adapt.', audience: 'Anyone looking for guided conditioning and a regular training routine.' },
  { slug: 'muscle-building', name: 'Muscle Building', title: 'Muscle Building & Hypertrophy', category: 'Muscle Gain', image: 'muscle-building', level: 'All levels', description: 'Train with purpose and build muscle through structured progression.', benefit: 'Use repeatable lifts, track sets and reps, and manage effort across the week so you can recover between sessions.', audience: 'Lifters who want a clear plan to progress beyond a random mix of exercises.' },
  { slug: 'strength-training', name: 'Strength Training', title: 'Strength Training Foundations', category: 'Strength', image: 'strength', level: 'Beginner friendly', description: 'Learn the big lifts and build confidence under the bar.', benefit: 'Practice squat, hinge, push and pull patterns. Begin with comfortable loads and progress once movement is consistent.', audience: 'New lifters and anyone returning after a break.' },
  { slug: 'functional-fitness', name: 'Functional Fitness', title: 'Functional Fitness & Turf', category: 'Conditioning', image: 'functional', level: 'All levels', description: 'Move better and train for everyday athletic performance.', benefit: 'Carries, sled work and controlled intervals challenge strength, balance and work capacity.', audience: 'People who enjoy varied training and want strength that carries over to daily life.' },
  { slug: 'yoga-mobility', name: 'Yoga & Mobility', title: 'Yoga & Athletic Mobility', category: 'Mobility', image: 'mobility', level: 'Beginner friendly', description: 'Build usable range of motion and make space for recovery.', benefit: 'Develop control through comfortable ranges of motion and learn warm-ups you can repeat on your own.', audience: 'Anyone looking to add deliberate movement and recovery to their week.' },
  { slug: 'personal-training', name: 'Personal Training', title: '1-on-1 Personal Training', category: 'Coaching', image: 'personal-training', level: 'All levels', description: 'Work directly with a coach on a plan built around your goals.', benefit: 'Set a baseline, create a schedule you can keep and review your progress with a coach.', audience: 'Anyone who wants individualized instruction, accountability or a focused starting point.' },
];

export const trainers = [
  { slug: 'marcus-vance', name: 'Marcus Vance', image: 'marcus', category: 'Strength', role: 'Strength & Performance', description: 'Focuses on barbell fundamentals, lifting technique and measurable progression.' },
  { slug: 'sofia-alvarez', name: 'Sofia Alvarez', image: 'sofia', category: 'Conditioning', role: 'Conditioning & Mobility', description: 'Pairs conditioning with mobility work to build confidence and improve movement quality.' },
];

export const facilities = [
  { name: 'Strength & Barbell Floor', category: 'Strength', image: 'barbell-floor', description: 'Dedicated racks, platforms and free weights for focused strength work.', equipment: 'Power racks · lifting platforms · dumbbells' },
  { name: 'Endurance & Cardio Deck', category: 'Cardio', image: 'cardio-deck', description: 'Steady aerobic work, intervals and warmups have a dedicated space.', equipment: 'Treadmills · stationary bikes · conditioning machines' },
  { name: 'Functional Turf & Sleds', category: 'Functional', image: 'turf', description: 'An open lane for sleds, loaded carries and athletic movement.', equipment: 'Turf lane · sleds · open training space' },
];

export const articles = [
  { slug: 'strength-training-for-beginners', title: 'Strength Training for Beginners', category: 'Training', image: 'blog-strength', description: 'Build a first strength routine around a handful of movements you can repeat.', sections: [
    ['Choose movements you can control', 'A squat or sit-to-stand, a hinge, a press and a row make a practical starting point. Ask a coach to help you find a variation you can perform comfortably.'],
    ['Repeat, then progress', 'Keep a simple record of the load and reps. Add a small amount of weight or a repetition when the current work feels controlled. Leave time between hard sessions for recovery.'],
  ] },
  { slug: 'calculate-daily-calories', title: 'How to Calculate Your Daily Calories', category: 'Nutrition', image: 'blog-nutrition', description: 'Understand the difference between resting and daily energy estimates.', sections: [
    ['Start with resting energy', 'The Mifflin–St Jeor equation uses weight, height, age and a sex-specific constant to estimate resting energy for adults.'],
    ['Use a range in practice', 'An activity multiplier gives a rough starting point for maintenance. Real energy needs vary with movement and training, so assess patterns over time before changing your routine.'],
  ] },
  { slug: 'sustainable-workout-routine', title: 'Building a Sustainable Workout Routine', category: 'Lifestyle', image: 'functional', description: 'Make a routine that survives a busy week and gets easier to repeat.', sections: [
    ['Choose realistic training days', 'Begin with the times you reliably have available. A shorter session you complete regularly gives you more to work with than an elaborate plan you rarely start.'],
    ['Give each session a purpose', 'Plan a few movements and a clear stopping point. Track what you completed and keep an easy version handy for stressful days.'],
  ] },
  { slug: 'nutrition-for-muscle-recovery', title: 'Nutrition Tips for Muscle Recovery', category: 'Nutrition', image: 'mobility', description: 'Give meals, hydration and sleep a place in your recovery routine.', sections: [
    ['Build balanced meals', 'Include protein sources, carbohydrates, fats and produce across the day. A normal meal after training is a practical way to replenish energy and support recovery.'],
    ['Keep recovery consistent', 'Bring water to training and take regular breaks. Review sleep and overall training volume if you are struggling to recover between sessions.'],
  ] },
  { slug: 'three-day-strength-routine', title: 'How To Build A 3-Day Strength Routine That Sticks', category: 'Training', image: 'blog-strength', description: 'A repeatable weekly structure with time to recover between lifts.', sections: [
    ['Spread the work', 'Leave a rest day between sessions where your schedule allows. Use a squat or hinge and an upper-body push and pull as the foundation for each workout.'],
    ['Review the plan weekly', 'If you keep missing one day, change the time or shorten that session. Use progress you can repeat to decide when to increase the challenge.'],
  ] },
  { slug: 'protein-targets', title: 'Protein Targets Made Simple For Fat Loss', category: 'Nutrition', image: 'blog-nutrition', description: 'Turn nutrition goals into everyday meal choices.', sections: [
    ['Plan around normal meals', 'Choose protein sources you already like and can prepare regularly. Beans, dairy, fish, eggs or meat can fit depending on your preferences.'],
    ['Use estimates as context', 'Nutrition needs vary with age, health, activity and goals. Ask a registered dietitian for an individualized target when needed.'],
  ] },
];

export const plans = [
  { slug: 'starter', name: 'Starter', monthly: 79, annual: 67, description: 'The essentials for independent training.', features: ['Open gym access', 'Strength and cardio zones', 'First-visit orientation'], recommended: false },
  { slug: 'performance', name: 'Performance', monthly: 129, annual: 109, description: 'Structured training with room to grow.', features: ['Everything in Starter', 'Group class access', 'Program planning session', 'Progress check-ins'], recommended: true },
  { slug: 'elite', name: 'Elite', monthly: 249, annual: 212, description: 'More individual support from your coaches.', features: ['Everything in Performance', 'One-on-one coaching', 'Priority class booking', 'Nutrition guidance'], recommended: false },
];

export type Plan = typeof plans[number];
export type Billing = 'monthly' | 'annual';
export type ClassSlot = {
  id: string; name: string; category: string; trainer: string;
  date: string; time: string; duration: number; capacity: number;
  available: number; demo: boolean;
};

export const faqs = [
  ['Can beginners join the gym?', 'Yes. Start with an orientation, explore a beginner-friendly program and ask a coach to help you choose an approachable first session.'],
  ['Is a free trial available?', 'Yes. Reserve a visit using the free trial form and bring the confirmation reference with you.'],
  ['What is included in the membership?', 'Starter covers the training floor. Performance adds group classes and program support. Elite adds more individual coaching. Compare details on the membership page.'],
  ['Are personal trainers available?', 'Yes. Explore the coach profiles and request a consultation through the free trial form.'],
  ['Can I freeze or cancel my membership?', 'Contact the gym to review the terms that apply to your membership. The terms you accept during checkout apply to that purchase.'],
  ['Do you offer nutrition guidance?', 'Coaches can discuss general training nutrition. For personalized medical nutrition advice, speak with a registered dietitian.'],
  ['What should I bring on my first day?', 'Bring clean training shoes, comfortable clothes, a water bottle and your booking reference.'],
  ['Are there separate group fitness classes?', 'Yes. See the schedule for the session type, coach, duration and current booking status.'],
];

export const goals = ['General fitness', 'Weight loss', 'Muscle building', 'Strength', 'Conditioning', 'Mobility', 'Coach consultation'];
export const trialTimes = ['07:00', '09:00', '12:00', '17:00', '18:30', '19:30'];

export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(date + 'T12:00:00Z'));
}

export function money(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

