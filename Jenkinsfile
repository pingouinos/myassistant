// Vérifie chaque branche et chaque merge request (typecheck, tests, build)
// et archive le bundle à coller dans Apps Script.
// Prévu pour un job « Multibranch Pipeline » pointant sur le dépôt GitLab.
// Il faut un agent Linux avec Node.js 20 ou plus (ici via Docker) et un
// accès à registry.npmjs.org ou au miroir npm interne (.npmrc).
pipeline {
  agent {
    // Sans Docker sur l'agent : remplacer par `agent { label '<agent avec Node 20>' }`
    // ou utiliser l'outil NodeJS de Jenkins (`tools { nodejs 'node20' }`).
    docker { image 'node:20' }
  }
  environment {
    npm_config_cache = "${env.WORKSPACE}/.npm"
  }
  options {
    buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '10'))
    disableConcurrentBuilds()
  }
  stages {
    stage('Install')   { steps { sh 'npm ci --prefer-offline --no-audit --no-fund' } }
    stage('Typecheck') { steps { sh 'npm run typecheck' } }
    stage('Test')      { steps { sh 'npm test' } }
    stage('Build')     { steps { sh 'npm run build' } }
  }
  post {
    success {
      archiveArtifacts artifacts: 'packages/projects/dist/projects.gs, packages/projects/appsscript.json', fingerprint: true
    }
  }
}
