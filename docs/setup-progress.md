# Avancement de la mise en place agentique

Niveau visé : 2, vérification. Branche : `agentic-setup`. L'audit détaillé est privé (`docs/internal/audits/`, non versionné).

| Étape | Statut | Preuve |
|---|---|---|
| Phase 1. Audit | Terminé | Rapport privé |
| 0. Rendre la base verte | Terminé | `pnpm audit --prod --audit-level high` en code 0, 88/88 tâches lint, types et tests, `git hook run pre-push` lance les tests |
| 1. Sécurité | À faire | |
| 2. Contexte | À faire | |
| 3. Vérification de base | À faire | |
| 4. Garde-fous automatiques | À faire | |
| 5. Pilotage et revue | À faire | |
| 6. Orchestration et CI d'agents | Hors périmètre au niveau 2 | |
| Vérification finale | À faire | |

## Décisions prises

1. Outils visés : Claude Code et Codex.
2. `entitlement.test.ts` simule l'écriture de l'état OAuth dans Redis. Ses assertions n'ont pas changé.
3. Télémétrie : désactivée par défaut, activée seulement avec consentement.
4. L'audit reste privé.

## Suites hors de ce chantier

- Aligner Sentry côté web sur la décision 3.
