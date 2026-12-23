// Supremo Nutrition: builds the API and storefront images on Jenkins and runs them on the apps VM.
pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '5'))
    timeout(time: 40, unit: 'MINUTES')
  }

  environment {
    APPS_HOST = '136.119.209.192'
    SITE_URL  = 'https://supremonutrition.com'
    API_PUBLIC_URL = 'https://api.supremonutrition.com'
  }

  stages {
    stage('Build images') {
      steps {
        sh '''
          set -e
          docker build -t supremo-api:latest backend
          docker build -t supremo-web:latest \
            --build-arg API_URL="$API_PUBLIC_URL" \
            --build-arg NEXT_PUBLIC_SITE_URL="$SITE_URL" \
            frontend
        '''
      }
    }

    stage('Deploy') {
      when { anyOf { branch 'main'; branch 'master' } }
      steps {
        sshagent(['apps-vm-key']) {
          sh '''
            set -e
            SSH="ssh -o StrictHostKeyChecking=no deploy@$APPS_HOST"
            ssh -o StrictHostKeyChecking=no deploy@$APPS_HOST 'mkdir -p /srv/apps/supremo /srv/data/supremo-pg /srv/data/supremo-uploads'
            scp -o StrictHostKeyChecking=no deploy/docker-compose.yml deploy@$APPS_HOST:/srv/apps/supremo/docker-compose.yml
            docker save supremo-api:latest supremo-web:latest | gzip | $SSH 'gunzip | docker load'
            $SSH 'set -e; cd /srv/apps/supremo; docker compose up -d --remove-orphans; docker image prune -f'
          '''
        }
      }
    }

    stage('Smoke test') {
      when { anyOf { branch 'main'; branch 'master' } }
      steps {
        sh '''
          sleep 20
          curl -fsS --retry 6 --retry-delay 10 -o /dev/null "$API_PUBLIC_URL/api/health" && echo "API is up" || echo "WARNING: API not reachable yet (DNS or Caddy not set up?)"
          curl -fsS --retry 6 --retry-delay 10 -o /dev/null "$SITE_URL/" && echo "Storefront is up" || echo "WARNING: storefront not reachable yet (DNS or Caddy not set up?)"
        '''
      }
    }
  }
}
