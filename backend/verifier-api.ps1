\xef\xbb\xbf# Vérifie que l'API CoWorkTN répond. À lancer dans un SECOND terminal pendant que "npm run dev" tourne :
#   powershell -ExecutionPolicy Bypass -File .\verifier-api.ps1
$api = "http://localhost:5000/api"

try {
    $h = Invoke-RestMethod "$api/health" -TimeoutSec 5
    Write-Host "OK : l'API répond ($($h.salles) salles en base)." -ForegroundColor Green

    $salles = Invoke-RestMethod "$api/salles" -TimeoutSec 5
    Write-Host "OK : GET /api/salles -> $($salles.Count) salles (ex. $($salles[0].nom))." -ForegroundColor Green

    $abos = Invoke-RestMethod "$api/abonnements" -TimeoutSec 5
    Write-Host "OK : GET /api/abonnements -> $(($abos | ForEach-Object { $_.nom }) -join ', ')." -ForegroundColor Green

    Write-Host ""
    Write-Host "Swagger UI : http://localhost:5000/swagger"
    Write-Host "Le frontend (http://localhost:4200) peut maintenant se connecter."
}
catch {
    Write-Host "ERREUR : l'API ne répond pas sur http://localhost:5000" -ForegroundColor Red
    Write-Host "  -> Le terminal du backend est-il ouvert avec 'npm run dev' ?"
    Write-Host "  -> Ce terminal doit afficher 'API CoWorkTN : http://localhost:5000' sans message d'erreur."
    Write-Host ""
    Write-Host "Programme qui occupe le port 5000 (s'il y en a un) :"
    netstat -ano | findstr ":5000"
}
