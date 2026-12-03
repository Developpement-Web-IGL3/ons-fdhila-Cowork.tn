#!/usr/bin/env bash
# Vérifie le déploiement Docker (à lancer après : docker compose up --build)
API="http://localhost:5000"; WEB="http://localhost:4200"; ok=0; ko=0
test_() { if [ "$2" = "$3" ]; then echo "OK  : $1"; ok=$((ok+1)); else echo "ERREUR : $1 (obtenu $2, attendu $3)"; ko=$((ko+1)); fi; }
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

test_ "API /api/health"        "$(code $API/api/health)" 200
test_ "Swagger UI"             "$(code $API/swagger/)"   200
test_ "Page d'accueil (Nginx)" "$(code $WEB/)"           200
test_ "Route Angular /salles (try_files)" "$(code $WEB/salles)" 200

login() { curl -s -X POST $API/api/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"motDePasse\":\"$2\"}"; }
tok() { sed -n 's/.*"token":"\([^"]*\)".*/\1/p'; }
ADMIN=$(login admin@coworktn.tn 'Admin123!' | tok)
MEMBRE=$(login sarra@example.tn 'Membre123!' | tok)
[ -n "$ADMIN" ]  && test_ "Connexion admin" ok ok  || test_ "Connexion admin" echec ok
[ -n "$MEMBRE" ] && test_ "Connexion membre" ok ok || test_ "Connexion membre" echec ok
test_ "Liste des membres refusée à un membre (403)" "$(code $API/api/membres -H "Authorization: Bearer $MEMBRE")" 403
test_ "Liste des membres autorisée à l'admin (200)" "$(code $API/api/membres -H "Authorization: Bearer $ADMIN")" 200
echo; echo "Résultat : $ok réussis, $ko en échec"; [ $ko -eq 0 ]
