# 🎶 Vinyl Tracker

Surveille automatiquement les repressages de vinyles et t'envoie un email dès qu'une annonce est détectée.

## Déploiement sur Railway

### 1. Créer un compte Railway
→ https://railway.app (gratuit pour commencer)

### 2. Créer un nouveau projet
- Clique **New Project** → **Deploy from GitHub repo**
- Pousse ce dossier sur un repo GitHub privé d'abord, puis connecte-le
- OU utilise **Deploy from local** avec la CLI Railway

### 3. Variables d'environnement à configurer dans Railway
Dans ton projet Railway → onglet **Variables** :

| Variable | Description | Exemple |
|---|---|---|
| `ANTHROPIC_API_KEY` | Ta clé API Anthropic (obligatoire) | `sk-ant-...` |
| `CHECK_INTERVAL_HOURS` | Fréquence de vérification | `24` |
| `SMTP_HOST` | Serveur SMTP pour les emails | `smtp.gmail.com` |
| `SMTP_PORT` | Port SMTP | `587` |
| `SMTP_USER` | Ton adresse email | `toi@gmail.com` |
| `SMTP_PASS` | Mot de passe app Gmail | `xxxx xxxx xxxx xxxx` |
| `SMTP_FROM` | Expéditeur affiché | `Vinyl Tracker <toi@gmail.com>` |
| `SMTP_SECURE` | TLS (false pour port 587) | `false` |

> **Gmail** : active les "mots de passe d'application" dans ton compte Google
> (Sécurité → Authentification à 2 facteurs → Mots de passe d'application)

### 4. Gérer tes vinyles
Une fois déployé, Railway te donne une URL publique (ex: `vinyl-tracker.up.railway.app`).
Ouvre-la dans ton navigateur pour accéder à l'interface web.

## Utilisation locale

```bash
npm install
ANTHROPIC_API_KEY=sk-ant-... node index.js
```

## Structure

```
vinyl-tracker/
├── index.js       # Point d'entrée (lance serveur + tracker)
├── server.js      # API REST + interface web
├── tracker.js     # Logique de recherche via Claude
├── public/
│   └── index.html # Interface web
├── data.json      # Données persistées (auto-créé)
└── package.json
```
