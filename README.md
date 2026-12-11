# Boutique — Frontend

Test technique · Interface de consultation du catalogue, panier, commandes et
administration des produits.

**Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4**

API associée : [abdou-test-backend](https://github.com/abdouchirac2024/abdou-test-backend)

---

## Liens

| | |
|---|---|
| Application | _à compléter après déploiement_ |
| API | _à compléter après déploiement_ |
| Swagger | _à compléter après déploiement_ |

### Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| ADMIN | `admin@example.com` | _communiqué séparément_ |
| USER | à créer via la page d'inscription | — |

> **Démarrage à froid.** L'API est hébergée sur un plan gratuit qui s'arrête après
> 15 minutes sans trafic. Le tout premier chargement peut prendre environ une minute,
> le temps que le conteneur redémarre. Les suivants sont immédiats.

---

## Lancer le projet

Le backend doit tourner au préalable (voir son README : `docker compose up --build`).

```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8080
npm install
npm run dev
```

L'application est sur `http://localhost:3000`.

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | build de production |
| `npm start` | sert le build de production |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | vérification des types |

### Variable d'environnement

Une seule, documentée dans [`.env.example`](.env.example) :

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL de l'API Spring Boot |

Le préfixe `NEXT_PUBLIC_` est nécessaire pour que la valeur soit lisible depuis le
navigateur. Aucun secret ne transite par le frontend : le jeton est obtenu à la
connexion et stocké dans le navigateur de l'utilisateur.

---

## Pages

| Route | Accès | Contenu |
|---|---|---|
| `/` | public | redirige vers `/products` |
| `/products` | public | catalogue paginé, recherche par nom, filtres de prix |
| `/cart` | public | panier, validation de la commande |
| `/login`, `/register` | public | connexion, inscription |
| `/orders` | connecté | « Mes commandes » avec statut et annulation |
| `/admin/products` | ADMIN | création, modification, suppression des produits |

---

## Choix techniques

### Composants serveur par défaut

Les pages qui ne font qu'afficher des données de l'API sont des **composants
serveur** : catalogue, commandes, administration. Elles appellent l'API depuis le
serveur Next.js et n'envoient au navigateur que le HTML résultant.

Seuls les éléments réellement interactifs sont des composants client, et ils sont
volontairement petits : le bouton « Ajouter au panier », le bouton d'annulation,
le formulaire de produit, les filtres. Moins de JavaScript part au navigateur, et
les pages s'affichent sans attendre un premier appel réseau côté client.

Conséquence concrète : les pages protégées lisent le jeton dans un **cookie**, le
`localStorage` n'existant pas côté serveur. Le jeton est donc écrit aux deux
endroits à la connexion — cookie pour le serveur et le proxy, `localStorage` pour
le client API dans le navigateur.

### Pourquoi `proxy.ts` et pas `middleware.ts`

Le sujet mentionne `middleware.ts`. **Next.js 16 a renommé cette convention en
`proxy`**, le terme « middleware » prêtant à confusion avec celui d'Express. C'est
la même fonctionnalité au même endroit, avec une fonction exportée `proxy()`.

Le proxy protège `/orders` et `/admin` : sans lui, la page commençait à être rendue
puis se redirigeait depuis le serveur, ce qui renvoyait un `200` et laissait
apparaître brièvement sa coquille. La redirection est maintenant immédiate et vaut
un vrai `307`.

Il ne vérifie **que la présence et la date d'expiration** du jeton, pas sa
signature : il n'a pas le secret, et ce n'est pas son rôle. Un jeton forgé
franchirait cette barrière mais serait rejeté par l'API dès la première requête.
**Le frontend ne fait que masquer des pages ; la sécurité réelle est côté backend.**

### Session et panier : `useSyncExternalStore`

La session et le panier vivent dans le `localStorage`, donc **hors de React**.
Les lire dans un `useEffect` puis appeler `setState` est le réflexe courant, mais
ESLint le refuse à juste titre (`react-hooks/set-state-in-effect`) et cela
provoquait un bref affichage « déconnecté » à chaque chargement.

Les deux sont donc exposés en **store observable** lu par `useSyncExternalStore`,
l'outil prévu pour ça. L'instantané serveur vaut `undefined`, ce qui donne
exactement la sémantique de « chargement » : le rendu serveur et l'hydratation
voient la même valeur, donc aucune divergence. L'abonnement écoute aussi
l'événement `storage`, si bien qu'une déconnexion ou un ajout au panier dans un
onglet se reflète dans les autres.

### Stockage du jeton : un compromis assumé

Le jeton est écrit dans le `localStorage` **et** dans un cookie lisible par
JavaScript. C'est le point faible connu de cette architecture : **une faille XSS
permettrait de le voler**. La référence en la matière serait un cookie `HttpOnly`,
posé par le backend et inaccessible au JavaScript.

Pourquoi ce choix malgré tout : l'API et le frontend sont sur **deux domaines
différents** (Render et Vercel). Un cookie `HttpOnly` imposerait alors
`SameSite=None; Secure`, du CORS avec `credentials`, et le retour d'une protection
CSRF — qui n'a aujourd'hui pas lieu d'être puisque l'authentification passe par un
en-tête `Authorization` que le navigateur n'ajoute jamais de lui-même.

Ce qui est fait pour limiter la casse : `SameSite=Lax`, `Secure` automatique en
HTTPS, durée de vie alignée sur celle du jeton, et aucune donnée sensible dans le
jeton lui-même — il ne contient que l'email, le rôle et le nom.

### Un seul client API

Tous les appels passent par `lib/api.ts`. Il joint le jeton, traduit le format
d'erreur de l'API en exception typée portant le code (`INSUFFICIENT_STOCK`,
`PRODUCT_IN_USE`…) et les champs refusés par la validation, et **vide la session
sur `401`** en levant `SessionExpiredError`. Centraliser cette logique évite qu'une
page oublie de gérer l'expiration.

Un jeton dont la date d'expiration est dépassée est écarté **avant** l'appel, qui
récolterait de toute façon un `401`.

### L'état des filtres vit dans l'URL

Recherche, bornes de prix et numéro de page sont des paramètres d'URL, pas un état
de composant. Une recherche est ainsi partageable par lien, et les boutons
Précédent / Suivant du navigateur la rejouent correctement. La pagination est faite
de liens pour la même raison, et conserve les filtres en cours.

### Fraîcheur des données

Les appels au catalogue et aux commandes passent en `cache: "no-store"`. Sans cela,
une route prérendue au build figerait le stock à la date du déploiement. Vérifié en
production : modifier un stock via l'API se reflète au rechargement suivant.

Après une écriture (commande annulée, produit créé ou modifié), `router.refresh()`
fait relire la page au serveur : l'état affiché est celui que l'API vient de
confirmer, pas une supposition du navigateur.

### Erreurs et chargement

Chaque route a son `loading.tsx`, servi comme repli Suspense pendant que le serveur
interroge l'API. Les erreurs de l'API sont interceptées et affichées dans la page,
qui reste utilisable : avec l'API éteinte, le catalogue affiche « Impossible de
joindre le serveur » plutôt qu'une page blanche. Une frontière d'erreur globale
rattrape le reste et propose de réessayer.

---

## Ce qui n'est pas fait

- **Aucun test automatisé côté frontend.** C'était un bonus facultatif du sujet et
  j'ai préféré consacrer le temps disponible aux tests du backend, où se trouve la
  logique métier. Le parcours complet a été vérifié manuellement, page par page.
- **Pas de reprise de session silencieuse.** Quand le jeton expire, l'utilisateur
  est renvoyé vers la connexion ; un *refresh token* éviterait cette coupure, mais
  il suppose un stockage et une révocation côté serveur, absents du backend.
- **Le jeton reste accessible au JavaScript**, pour la raison détaillée plus haut.
  Sur une application destinée à la production, je mettrais l'API et le frontend
  derrière le même domaine afin de pouvoir utiliser un cookie `HttpOnly`.
- **Pas de page « mot de passe oublié »** : elle suppose un envoi de courriels, que
  le backend ne gère pas.
- **Le panier ne revalide pas les prix.** Il garde le prix connu au moment de
  l'ajout. Si l'ADMIN change le prix entre-temps, c'est le prix réel de l'API qui
  s'applique à la commande — l'écart n'est pas signalé à l'utilisateur.
- **Pas de page de détail produit.** Le catalogue suffit au parcours demandé.
- **Pas de passage au statut `PAYEE`.** L'API expose le statut mais aucune route de
  paiement, donc aucun écran correspondant.
- **Pas d'images de produits.** L'API ne les gère pas.
- **Accessibilité partielle.** Labels, `role="alert"` et libellés de boutons sont
  en place, mais aucun audit complet n'a été fait.

---

## Historique Git

Les commits suivent la convention [Conventional Commits](https://www.conventionalcommits.org/),
avec le type en anglais et la description en français :

```
feat(panier): ajouter le panier et la validation de commande
```
