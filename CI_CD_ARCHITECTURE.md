# Schéma d’architecture de la chaîne CI/CD

Ce schéma synthétise la chaîne décrite dans `ARCHITECTURE.md` (§3.2 à §3.7). La chaîne est automatisée jusqu’à la publication des bundles dans GitHub, puis le déploiement vers Google Apps Script est manuel, car `clasp` n’est pas disponible.

```mermaid
flowchart LR
    DEV["Développeur<br/>VS Code — poste personnel"]

    subgraph REPO["Monorepo TypeScript — GitHub"]
        SRC["Sources<br/>packages/core<br/>packages/rag<br/>packages/backlog<br/>packages/planner"]
        CFG["Configuration versionnée<br/>appsscript.json<br/>build.mjs"]
    end

    subgraph CI["Intégration continue — GitHub Actions"]
        TRIGGER["Push sur main"]
        CHECKOUT["Checkout + Node.js 20"]
        INSTALL["npm ci"]
        TYPECHECK["npm run typecheck<br/>tsc --noEmit — strict"]
        TEST["npm run test<br/>vitest — fonctions pures hors GAS"]
        BUILD["npm run build<br/>esbuild — IIFE / ES2019"]
        ARTIFACTS["3 bundles autonomes<br/>rag.gs<br/>backlog.gs<br/>planner.gs"]
        COMMIT["Commit automatique des bundles<br/>build: bundles [skip ci]"]
        RAW["URLs GitHub Raw stables"]
    end

    subgraph CD["Déploiement manuel — poste professionnel"]
        COPY["Ouvrir l’URL Raw<br/>et copier le bundle"]
        PASTE["Coller dans l’éditeur<br/>Apps Script puis enregistrer"]
        MANIFEST["Recopier si nécessaire<br/>appsscript.json + ScriptProperties"]
        VERSION["Créer une nouvelle<br/>version de déploiement"]
    end

    subgraph GAS["Google Workspace — 3 projets Apps Script standalone"]
        RAG["rag<br/>scan Drive/Gmail<br/>webapp de contrôle"]
        BACKLOG["backlog<br/>webapp actions"]
        PLANNER["planner<br/>webapp GANTT"]
    end

    USERS["Utilisateurs / triggers Workspace"]

    DEV -->|"commit + push"| SRC
    CFG --> SRC
    SRC --> TRIGGER --> CHECKOUT --> INSTALL --> TYPECHECK --> TEST --> BUILD
    TYPECHECK -->|"échec"| STOP["Pipeline bloqué"]
    TEST -->|"échec"| STOP
    BUILD -->|"échec"| STOP
    BUILD -->|"succès"| ARTIFACTS --> COMMIT --> RAW

    RAW -. "frontière manuelle" .-> COPY --> PASTE
    MANIFEST --> PASTE
    PASTE --> VERSION
    VERSION --> RAG
    VERSION --> BACKLOG
    VERSION --> PLANNER

    RAG --> USERS
    BACKLOG --> USERS
    PLANNER --> USERS

    classDef manual fill:#fff3cd,stroke:#b58105,color:#3d3100;
    classDef automated fill:#dbeafe,stroke:#2563eb,color:#172554;
    classDef runtime fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef failure fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;

    class TRIGGER,CHECKOUT,INSTALL,TYPECHECK,TEST,BUILD,ARTIFACTS,COMMIT,RAW automated;
    class COPY,PASTE,MANIFEST,VERSION manual;
    class RAG,BACKLOG,PLANNER,USERS runtime;
    class STOP failure;
```

## Points structurants

- `core` n’est pas déployé séparément : il est intégré par esbuild dans chacun des trois bundles.
- Chaque bundle contient le code serveur et l’UI sous forme de texte, afin de ne coller qu’un fichier par module.
- Le `banner` du bundle embarque le SHA Git et la date du build ; la fonction `version()` expose ces informations dans Apps Script.
- Les fonctions appelées par une webapp, un trigger ou `google.script.run` sont exposées par le `footer` du build.
- `appsscript.json` et les `ScriptProperties` ne sont pas transportés par le copier/coller et restent une étape de configuration manuelle.
- Le flux est strictement à sens unique : dépôt GitHub → bundle généré → éditeur Apps Script. Une modification faite directement dans Apps Script sera écrasée au déploiement suivant.
- **`pr-checks.yml`** (2026-08-09) : le même `typecheck`/`test`/`build` que `build.yml`, mais déclenché sur `pull_request` plutôt que sur le push vers `main`, et sans l'étape de commit des bundles. Donne un check visible/requis sur chaque PR — humaine ou ouverte par le workflow agentique `claude.yml` (`.github/workflows/claude.yml`, déclenché par mention `@claude`) — *avant* la fusion, plutôt qu'un simple constat après coup une fois la PR mergée dans `main`.

## Artefacts déployables

| Module | Artefact | Cible |
|---|---|---|
| `rag` | `packages/rag/dist/rag.gs` | Projet Apps Script standalone `rag` |
| `backlog` | `packages/backlog/dist/backlog.gs` | Projet Apps Script standalone `backlog` |
| `planner` | `packages/planner/dist/planner.gs` | Projet Apps Script standalone `planner` |
