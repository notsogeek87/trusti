// Règle unique pour choisir "l'" alternative recommandée par défaut quand
// plusieurs apps de meilleur grade remplacent la même app (ex: Facebook a
// souvent plusieurs alternatives A/B dans la même catégorie). Utilisée
// partout où une seule alternative doit être mise en avant : "Mes Apps"
// (useAppManagement), l'onboarding et le scan (OnboardingApps).
//
// Priorité : meilleur grade d'abord (A > B > C), puis la plus populaire à
// grade égal (popularity = rang, plus petit = plus populaire). Choisir
// simplement "la première trouvée dans le tableau" n'est pas déterministe :
// l'ordre dépend de la pagination/du chargement de la liste d'apps.
export const GRADE_PRIORITY = { A: 1, B: 2, C: 3, D: 4, E: 5 };

function byGradeAndPopularity(a, b) {
  return (GRADE_PRIORITY[a.grade] || 999) - (GRADE_PRIORITY[b.grade] || 999)
    || (a.popularity ?? Infinity) - (b.popularity ?? Infinity)
    || String(a.id).localeCompare(String(b.id), 'en');
}

export function compareAlternatives(a, b) {
  return Number(Boolean(b.isTeamPick)) - Number(Boolean(a.isTeamPick)) || byGradeAndPopularity(a, b);
}

export function pickBestAlternative(candidates) {
  return candidates?.slice().sort(byGradeAndPopularity)[0];
}

// Alternative mise en avant par défaut : le « choix de l'équipe » s'il fait
// partie des candidates (toutes mieux notées que l'app à remplacer), sinon la
// règle ci-dessus. Utilisée par « Mes Apps » et la migration guidée.
export function pickRecommendedAlternative(candidates) {
  if (!candidates || candidates.length === 0) return undefined;
  return candidates.slice().sort(compareAlternatives)[0];
}

// true si `a` a un grade strictement meilleur que `b` (A < B < ... au sens priorité)
export function isStrictlyBetterGrade(a, b) {
  return (GRADE_PRIORITY[a] || 999) < (GRADE_PRIORITY[b] || 999);
}
