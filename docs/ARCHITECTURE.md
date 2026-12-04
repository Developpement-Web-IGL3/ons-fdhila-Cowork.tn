# Architecture de CoWorkTN

## Vue d'ensemble
CoWorkTN est une application de réservation de salles de coworking composée d'un frontend Angular, d'un backend Node.js et d'une base de données.

## Structure du code
- `backend/` : API REST (Node.js / Express)
- `frontend/` : interface Angular
- `tools/generer-donnees-salles/` : génération des données des salles
- `docs/` : documentation

## Base de données
[Décrivez les tables ou collections principales : utilisateurs, salles, réservations, abonnements.]

## Sécurité
- Authentification par jeton JWT ajouté par un interceptor côté Angular.
- Routes protégées par les guards `authGuard` et `roleGuard`.
