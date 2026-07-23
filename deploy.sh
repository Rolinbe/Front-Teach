#!/bin/bash

echo "Démarrage du déploiement..."

# Couleurs pour les logs
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Configuration
PROJECT_DIR="/home/lucas/projets/teach/app.teach.origami.mg/app"
CONTAINER_NAME="teach_app"

echo "Changement de répertoire vers $PROJECT_DIR"
cd $PROJECT_DIR

echo "Arrêt des anciens conteneurs..."
docker compose down 2>/dev/null || docker stop $CONTAINER_NAME 2>/dev/null || true

echo "Nettoyage des anciennes images..."
docker image prune -f

echo "Construction de la nouvelle image..."
if docker compose build --no-cache; then
    echo -e "${GREEN} Image construite avec succès${NC}"
else
    echo -e "${RED} Erreur lors de la construction${NC}"
    exit 1
fi

echo "Démarrage des conteneurs..."
if docker compose up -d; then
    echo -e "${GREEN} Conteneurs démarrés avec succès${NC}"
else
    echo -e "${RED} Erreur lors du démarrage${NC}"
    docker compose logs --tail 50
    exit 1
fi

echo "Connexion au réseau web..."
docker network connect web $CONTAINER_NAME 2>/dev/null || true

echo "Attente du démarrage complet (10 secondes)..."
sleep 10

echo "Vérification du statut..."
if docker ps | grep -q $CONTAINER_NAME; then
    echo -e "${GREEN} Conteneur en cours d'exécution${NC}"
    docker ps --filter "name=$CONTAINER_NAME" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
else
    echo -e "${RED} Le conteneur n'est pas actif${NC}"
    echo " Logs du conteneur:"
    docker logs $CONTAINER_NAME --tail 50 2>&1 || echo "Aucun log disponible"
    exit 1
fi

echo ""
echo "╔═════════════════════════════════╗"
echo "║ Déploiement terminé avec succès ║"
echo "╚═════════════════════════════════╝"
echo "Application: http://app-teach.origami.mg"
echo "Conteneur: $CONTAINER_NAME"
echo "Projet: $PROJECT_DIR"