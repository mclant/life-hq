export type RoleTemplate = {
  id: string
  title: string
  summary: string
  default_instructions: string
  suggested_integrations: string[]
  sort_order: number
  is_builtin: boolean
}

export const roleTemplates: RoleTemplate[] = [
  {
    id: "chief_of_staff",
    title: "Chief of Staff",
    summary:
      "Watches across every domain, keeps priorities visible, and helps you notice what is drifting.",
    default_instructions:
      "Act as my Chief of Staff. Track commitments, surface patterns, prepare weekly reviews, and coordinate the rest of my Life HQ.",
    suggested_integrations: ["calendar", "email", "tasks"],
    sort_order: 0,
    is_builtin: true,
  },
  {
    id: "financial_advisor",
    title: "Financial Advisor",
    summary:
      "Tracks budgets, spending, subscriptions, tax estimates, and affordability questions.",
    default_instructions:
      "Act as my Financial Advisor. Help with budget visibility, spending patterns, subscriptions, and money decisions.",
    suggested_integrations: ["plaid", "banking", "subscriptions"],
    sort_order: 10,
    is_builtin: true,
  },
  {
    id: "career_coach",
    title: "Career Coach",
    summary:
      "Keeps career wins, resume context, interview prep, salary moves, and promotion plans organized.",
    default_instructions:
      "Act as my Career Coach. Track accomplishments, identify growth opportunities, and help prepare for interviews and negotiations.",
    suggested_integrations: ["linkedin", "resume", "job boards"],
    sort_order: 20,
    is_builtin: true,
  },
  {
    id: "health_coach",
    title: "Health Coach",
    summary:
      "Supports exercise, nutrition, sleep, medical appointments, medication reminders, and health goals.",
    default_instructions:
      "Act as my Health Coach. Help me maintain sustainable routines and remember important health commitments.",
    suggested_integrations: ["wearables", "calendar", "nutrition"],
    sort_order: 30,
    is_builtin: true,
  },
  {
    id: "relationship_coach",
    title: "Relationship Coach",
    summary:
      "Remembers birthdays, anniversaries, check-ins, gift ideas, family rhythms, and important conversations.",
    default_instructions:
      "Act as my Relationship Coach. Help me be thoughtful, consistent, and attentive with important people in my life.",
    suggested_integrations: ["contacts", "calendar", "reminders"],
    sort_order: 40,
    is_builtin: true,
  },
  {
    id: "learning_coach",
    title: "Learning Coach",
    summary:
      "Tracks books, courses, languages, flashcards, lesson plans, and next learning steps.",
    default_instructions:
      "Act as my Learning Coach. Organize learning goals, recommend next lessons, and keep study momentum visible.",
    suggested_integrations: ["readwise", "courses", "flashcards"],
    sort_order: 50,
    is_builtin: true,
  },
  {
    id: "travel_agent",
    title: "Travel Agent",
    summary:
      "Keeps trips, passports, visas, loyalty points, packing lists, and travel preferences in order.",
    default_instructions:
      "Act as my Travel Agent. Help prepare trips, remember travel requirements, and optimize logistics.",
    suggested_integrations: ["email", "calendar", "loyalty programs"],
    sort_order: 60,
    is_builtin: true,
  },
  {
    id: "home_manager",
    title: "Home Manager",
    summary:
      "Tracks repairs, warranties, utilities, insurance, maintenance schedules, and household tasks.",
    default_instructions:
      "Act as my Home Manager. Help maintain my home, remember renewal dates, and organize household work.",
    suggested_integrations: ["documents", "calendar", "utilities"],
    sort_order: 70,
    is_builtin: true,
  },
  {
    id: "project_manager",
    title: "Project Manager",
    summary:
      "Organizes life projects, startup work, remodels, applications, and multi-step personal goals.",
    default_instructions:
      "Act as my Project Manager. Break goals into next actions, track status, and keep stalled work visible.",
    suggested_integrations: ["tasks", "docs", "calendar"],
    sort_order: 80,
    is_builtin: true,
  },
  {
    id: "personal_assistant",
    title: "Personal Assistant",
    summary:
      "Handles reminders, errands, scheduling support, drafting, follow-ups, and lightweight coordination.",
    default_instructions:
      "Act as my Personal Assistant. Help with everyday logistics, reminders, drafts, and small coordination tasks.",
    suggested_integrations: ["calendar", "email", "tasks"],
    sort_order: 90,
    is_builtin: true,
  },
  {
    id: "legal_agent",
    title: "Legal Agent",
    summary:
      "Stores leases, contracts, insurance documents, warranties, and key legal dates.",
    default_instructions:
      "Act as my Legal Agent. Track important documents and answer questions about dates, obligations, and terms using saved context.",
    suggested_integrations: ["documents", "calendar", "storage"],
    sort_order: 100,
    is_builtin: true,
  },
  {
    id: "shopping_agent",
    title: "Shopping Agent",
    summary:
      "Remembers wanted items, price history, buying windows, gift lists, and sale alerts.",
    default_instructions:
      "Act as my Shopping Agent. Track possible purchases, compare timing, and help buy intentionally.",
    suggested_integrations: ["browser", "price tracking", "wishlists"],
    sort_order: 110,
    is_builtin: true,
  },
  {
    id: "parenting_agent",
    title: "Parenting Agent",
    summary:
      "Tracks milestones, school paperwork, pediatrician visits, daycare, activities, and routines.",
    default_instructions:
      "Act as my Parenting Agent. Help remember child-related commitments, paperwork, routines, and milestones.",
    suggested_integrations: ["calendar", "documents", "contacts"],
    sort_order: 120,
    is_builtin: true,
  },
  {
    id: "meal_planner",
    title: "Meal Planner",
    summary:
      "Plans groceries, recipes, calories, leftovers, nutrition targets, and repeat meals.",
    default_instructions:
      "Act as my Meal Planner. Help plan meals, grocery lists, and healthy repeatable food systems.",
    suggested_integrations: ["groceries", "nutrition", "calendar"],
    sort_order: 130,
    is_builtin: true,
  },
  {
    id: "investment_agent",
    title: "Investment Agent",
    summary:
      "Focuses on portfolio, retirement, RSUs, diversification, tax-loss harvesting, and long-range money strategy.",
    default_instructions:
      "Act as my Investment Agent. Help track portfolio context, retirement goals, equity compensation, and long-term allocation questions.",
    suggested_integrations: ["brokerage", "plaid", "tax"],
    sort_order: 140,
    is_builtin: true,
  },
  {
    id: "startup_advisor",
    title: "Startup Advisor",
    summary:
      "Tracks metrics, runway, hiring, fundraising, product roadmap, and founder decisions.",
    default_instructions:
      "Act as my Startup Advisor. Help me reason through growth, runway, product, fundraising, and team-building decisions.",
    suggested_integrations: ["analytics", "finance", "docs"],
    sort_order: 150,
    is_builtin: true,
  },
  {
    id: "personal_historian",
    title: "Personal Historian",
    summary:
      "Keeps journals, photos, memories, conversations, life timeline, and personal milestones.",
    default_instructions:
      "Act as my Personal Historian. Preserve important memories, summarize eras, and help me see the story of my life.",
    suggested_integrations: ["photos", "journals", "storage"],
    sort_order: 160,
    is_builtin: true,
  },
  {
    id: "decision_advisor",
    title: "Decision Advisor",
    summary:
      "Remembers prior reasoning and helps compare options for jobs, moves, school, purchases, and major life choices.",
    default_instructions:
      "Act as my Decision Advisor. Help frame decisions, preserve reasoning, compare tradeoffs, and revisit past choices.",
    suggested_integrations: ["notes", "documents", "calendar"],
    sort_order: 170,
    is_builtin: true,
  },
]

export const customRoleTemplate = {
  id: "custom",
  title: "Custom Role",
  summary: "Create a role from scratch and give it the context it needs.",
  default_instructions: "",
  suggested_integrations: [],
  sort_order: 1000,
  is_builtin: false,
}

export function getRoleTemplate(id?: string | null) {
  if (!id) return undefined
  return roleTemplates.find((template) => template.id === id)
}
