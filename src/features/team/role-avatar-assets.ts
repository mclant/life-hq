import chiefOfStaffAvatar from "@/assets/role-avatars/chief-of-staff.svg";
import financialAdvisorAvatar from "@/assets/role-avatars/financial-advisor.svg";
import careerCoachAvatar from "@/assets/role-avatars/career-coach.svg";
import healthCoachAvatar from "@/assets/role-avatars/health-coach.svg";
import relationshipCoachAvatar from "@/assets/role-avatars/relationship-coach.svg";
import learningCoachAvatar from "@/assets/role-avatars/learning-coach.svg";
import travelAgentAvatar from "@/assets/role-avatars/travel-agent.svg";
import homeManagerAvatar from "@/assets/role-avatars/home-manager.svg";
import projectManagerAvatar from "@/assets/role-avatars/project-manager.svg";
import personalAssistantAvatar from "@/assets/role-avatars/personal-assistant.svg";
import legalAgentAvatar from "@/assets/role-avatars/legal-agent.svg";
import shoppingAgentAvatar from "@/assets/role-avatars/shopping-agent.svg";
import parentingAgentAvatar from "@/assets/role-avatars/parenting-agent.svg";
import mealPlannerAvatar from "@/assets/role-avatars/meal-planner.svg";
import investmentAgentAvatar from "@/assets/role-avatars/investment-agent.svg";
import startupAdvisorAvatar from "@/assets/role-avatars/startup-advisor.svg";
import personalHistorianAvatar from "@/assets/role-avatars/personal-historian.svg";
import decisionAdvisorAvatar from "@/assets/role-avatars/decision-advisor.svg";

import type { Role } from "@/types/database";

const roleAvatarByKey: Record<string, string> = {
  "chief-of-staff": chiefOfStaffAvatar,
  "financial-advisor": financialAdvisorAvatar,
  "career-coach": careerCoachAvatar,
  "health-coach": healthCoachAvatar,
  "relationship-coach": relationshipCoachAvatar,
  "learning-coach": learningCoachAvatar,
  "travel-agent": travelAgentAvatar,
  "home-manager": homeManagerAvatar,
  "project-manager": projectManagerAvatar,
  "personal-assistant": personalAssistantAvatar,
  "legal-agent": legalAgentAvatar,
  "shopping-agent": shoppingAgentAvatar,
  "parenting-agent": parentingAgentAvatar,
  "meal-planner": mealPlannerAvatar,
  "investment-agent": investmentAgentAvatar,
  "startup-advisor": startupAdvisorAvatar,
  "personal-historian": personalHistorianAvatar,
  "decision-advisor": decisionAdvisorAvatar,
  chief_of_staff: chiefOfStaffAvatar,
  financial_advisor: financialAdvisorAvatar,
  career_coach: careerCoachAvatar,
  health_coach: healthCoachAvatar,
  relationship_coach: relationshipCoachAvatar,
  learning_coach: learningCoachAvatar,
  travel_agent: travelAgentAvatar,
  home_manager: homeManagerAvatar,
  project_manager: projectManagerAvatar,
  personal_assistant: personalAssistantAvatar,
  legal_agent: legalAgentAvatar,
  shopping_agent: shoppingAgentAvatar,
  parenting_agent: parentingAgentAvatar,
  meal_planner: mealPlannerAvatar,
  investment_agent: investmentAgentAvatar,
  startup_advisor: startupAdvisorAvatar,
  personal_historian: personalHistorianAvatar,
  decision_advisor: decisionAdvisorAvatar,
};

export function getRoleAvatarSrcByKey(key?: string | null) {
  const normalizedKey = key?.trim();
  if (!normalizedKey) return undefined;

  return roleAvatarByKey[normalizedKey];
}

export function getRoleAvatarSrc(role: Role) {
  const avatarUrl = role.avatar_url?.trim();
  if (avatarUrl) return avatarUrl;

  return (
    getRoleAvatarSrcByKey(role.avatar_key) ??
    getRoleAvatarSrcByKey(role.template_id)
  );
}
