# Avancement de la mise en place agentique

Niveau visé : 2, vérification. Branche : `agentic-setup`. L'audit détaillé est privé (`docs/internal/audits/`, non versionné).

| Étape | Statut | Preuve |
|---|---|---|
| Phase 1. Audit | Terminé | Rapport privé |
| 0. Rendre la base verte | Terminé | `pnpm audit --prod --audit-level high` en code 0, 88/88 tâches lint, types et tests, `git hook run pre-push` lance les tests |
| 1. Sécurité | Terminé | Session Claude Code réelle : faux fichier d'environnement, force push, `reset --hard` et suppression récursive refusés. Sous sandbox, Vite reçoit `EPERM` sur son fichier d'environnement et 88/88 tâches passent |
| 2. Contexte | Terminé | `AGENTS.md` : 142 à 52 lignes. Une seule source de règles par app (`.claude/rules/`). Cursor retiré. ADR 019 et 020 |
| 3. Vérification de base | Terminé | `./test.sh` : code 0 en 13 s, 8 s avec cache. Code 1 avec trois défauts introduits exprès (facturation, `state` OAuth, format Rust), puis annulés. 17 tests de facturation et 15 de connexion mobile |
| 4. Garde-fous automatiques | Terminé | 45 cas testés pour la garde Bash. Hook `Stop` : code 2 sur un test cassé, arrêt au 3e échec, 1 s si rien n'a changé. Nouvelle paire circulaire refusée par `lint` |
| 5. Pilotage et revue | Terminé | Skill `dev-loop`, agent `reviewer` (lecture seule), gabarit de PR, `docs/journal-steering.md`. Le relecteur a trouvé un bug de facturation introduit exprès et le test modifié pour le cacher |
| 6. Orchestration et CI d'agents | Hors périmètre au niveau 2 | |
| Vérification finale | Terminé | `./test.sh` en code 0. Lecture d'un fichier d'environnement et `git -C … reset --hard` refusés. Test cassé : session renvoyée au travail deux fois |

## Décisions prises

1. Outils visés : Claude Code et Codex.
2. `entitlement.test.ts` simule l'écriture de l'état OAuth dans Redis. Ses assertions n'ont pas changé.
3. Télémétrie : désactivée par défaut, activée seulement avec consentement.
4. L'audit reste privé.
5. Cursor n'est plus pris en charge : `.cursor/` est supprimé, ses règles utiles sont dans `AGENTS.md` et `.claude/rules/`.

## Limites connues

- `guard-bash.mjs` bloque les commandes destructrices, y compris sous `git -C`, `/bin/rm` ou `sh -c`. Une commande cachée dans un script ou une variable lui échappe : c'est un garde-fou contre les erreurs, pas une barrière de sécurité.
- Les fichiers de contrôle sont protégés en écriture sous sandbox. Changer pour une branche où ils diffèrent peut donc échouer depuis l'agent : faites-le vous-même.
- Le build web lit son fichier d'environnement, il est donc exclu de la sandbox. `docker compose` et `gh` aussi.
- Un binaire desktop compilé par l'agent n'embarque pas la configuration Auth0, car `build.rs` ne peut plus lire le fichier d'environnement.
- Codex a les mêmes hooks (`.codex/hooks.json`) et son propre profil de permissions (`.codex/config.toml`). Chaque personne doit approuver les hooks une fois avec `/hooks`, puis à chaque changement. Ses fichiers de secrets sont listés un par un : en ajouter un demande une ligne de plus.
- L'agent peut toujours modifier un test existant ou `package.json`. `test.sh` signale les tests et contrôles modifiés depuis `main` (`REVIEW:`), à une personne de juger.

## Suites hors de ce chantier

- Décider si `checkout` doit refuser un espace déjà abonné : aujourd'hui il ouvre un second paiement, un test fige ce comportement.
- Aligner Sentry côté web, le mode développement du desktop et les événements d'affiliation de l'API sur la décision 3 (ADR 019).
