# Vérifie le déploiement Docker. Lancer après « docker compose up --build » :
#   powershell -ExecutionPolicy Bypass -File .\verifier-deploiement.ps1
$api = "http://localhost:5000"; $web = "http://localhost:4200"; $ok = 0; $ko = 0
function Code($url, $headers = @{}) {
    try { (Invoke-WebRequest $url -Headers $headers -UseBasicParsing -TimeoutSec 5).StatusCode }
    catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 } }
}
function Verifier($nom, $obtenu, $attendu) {
    if ($obtenu -eq $attendu) { Write-Host "OK     : $nom" -ForegroundColor Green; $script:ok++ }
    else { Write-Host "ERREUR : $nom (obtenu $obtenu, attendu $attendu)" -ForegroundColor Red; $script:ko++ }
}
function Connexion($email, $mdp) {
    try { (Invoke-RestMethod "$api/api/auth/login" -Method Post -ContentType "application/json" `
        -Body (@{ email = $email; motDePasse = $mdp } | ConvertTo-Json)).token } catch { $null }
}
Verifier "API /api/health" (Code "$api/api/health") 200
Verifier "Swagger UI" (Code "$api/swagger/") 200
Verifier "Page d'accueil (Nginx)" (Code "$web/") 200
Verifier "Route Angular /salles (try_files)" (Code "$web/salles") 200
$admin = Connexion "admin@coworktn.tn" "Admin123!"
$membre = Connexion "sarra@example.tn" "Membre123!"
Verifier "Connexion admin" ([bool]$admin) $true
Verifier "Connexion membre" ([bool]$membre) $true
Verifier "Liste des membres refusee a un membre (403)" (Code "$api/api/membres" @{ Authorization = "Bearer $membre" }) 403
Verifier "Liste des membres autorisee a l'admin (200)" (Code "$api/api/membres" @{ Authorization = "Bearer $admin" }) 200
Write-Host ""; Write-Host "Resultat : $ok reussis, $ko en echec"
