# Container and Kubernetes deployment

These manifests are templates. Supply your own container registry, Kubernetes cluster, domain, Ingress controller, TLS certificate and secrets.

## Build and push images

From the repository root, replace DOCKERHUB_USERNAME with your Docker Hub account:

~~~bash
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=api-gateway --build-arg SERVICE_WORKSPACE=api-gateway -t DOCKERHUB_USERNAME/sameedops-api-gateway:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=user-service --build-arg SERVICE_WORKSPACE=user-service -t DOCKERHUB_USERNAME/sameedops-user-service:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=product-service --build-arg SERVICE_WORKSPACE=product-service -t DOCKERHUB_USERNAME/sameedops-product-service:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=order-service --build-arg SERVICE_WORKSPACE=order-service -t DOCKERHUB_USERNAME/sameedops-order-service:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=payment-service --build-arg SERVICE_WORKSPACE=payment-service -t DOCKERHUB_USERNAME/sameedops-payment-service:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=inventory-service --build-arg SERVICE_WORKSPACE=inventory-service -t DOCKERHUB_USERNAME/sameedops-inventory-service:latest backend
docker build -f backend/Dockerfile.service --build-arg SERVICE_DIR=notification-service --build-arg SERVICE_WORKSPACE=notification-service -t DOCKERHUB_USERNAME/sameedops-notification-service:latest backend
docker build --build-arg VITE_API_GATEWAY_URL=/ -t DOCKERHUB_USERNAME/sameedops-frontend:latest frontend
~~~

Push the images with docker push and replace the image values in k8s/apps.yaml with your real registry paths.

## Local Docker Compose

1. Copy backend/.env.example to backend/.env.
2. Set POSTGRES_PASSWORD, SESSION_SECRET (at least 32 characters) and SERVICE_AUTH_TOKEN to private random values. Keep .env out of Git.
3. Stop any manually running API Gateway/User Service processes to free ports 4000–4006. From backend/, run:

~~~bash
docker compose up --build -d
docker compose ps
~~~

Compose starts PostgreSQL, API Gateway and all six backend services. Host service ports bind only to 127.0.0.1. Run the frontend separately with npm run dev.

Stop the backend stack with docker compose down. Do not add -v if you want to retain the PostgreSQL volume.

## Kubernetes deployment (local Kind cluster)

The repository's Kubernetes manifests are configured for local HTTP testing on the existing Kind cluster. The Ingress host is `localhost`; use port-forwarding to access it from Windows. This local profile uses `NODE_ENV=development` so HTTP-only local testing can use session cookies. Do not use these settings for a public production deployment.

Prerequisites: a Kubernetes cluster with a default StorageClass and an NGINX Ingress controller. This project has been tested at the manifest/build level; run the commands below to validate it on your cluster.

1. Pull the latest repository changes and apply namespace and configuration:

~~~powershell
git pull origin main
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
~~~

2. Create private Kubernetes credentials. Generate your own values and do not commit them:

~~~powershell
$postgresPassword = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
$sessionSecret = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
$serviceAuthToken = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
kubectl create secret generic sameedops-secrets -n sameedops --from-literal="postgres-password=$postgresPassword" --from-literal="session-secret=$sessionSecret" --from-literal="service-auth-token=$serviceAuthToken"
~~~

3. Deploy PostgreSQL and wait for its persistent volume and pod:

~~~powershell
kubectl apply -f k8s/postgres.yaml
kubectl rollout status statefulset/postgres -n sameedops
~~~

4. Deploy the API Gateway, six microservices and frontend:

~~~powershell
kubectl apply -f k8s/apps.yaml
kubectl rollout status deployment/api-gateway -n sameedops
kubectl rollout status deployment/user-service -n sameedops
kubectl rollout status deployment/product-service -n sameedops
kubectl rollout status deployment/order-service -n sameedops
kubectl rollout status deployment/payment-service -n sameedops
kubectl rollout status deployment/inventory-service -n sameedops
kubectl rollout status deployment/notification-service -n sameedops
kubectl rollout status deployment/frontend -n sameedops
~~~

5. Apply the local Ingress:

~~~powershell
kubectl apply -f k8s/ingress.yaml
kubectl get ingress -n sameedops
~~~

6. In a separate PowerShell terminal, check the controller Service name and port-forward it:

~~~powershell
kubectl get services -n ingress-nginx
kubectl port-forward -n ingress-nginx service/ingress-nginx-controller 8080:80
~~~

If the controller Service has a different name, use that exact name in the port-forward command. Keep this terminal open and browse to `http://localhost:8080`.

7. Verify the deployed resources:

~~~powershell
kubectl get pods,services,ingress,pvc -n sameedops
~~~

## Moving from local testing to public production

Before exposing the application publicly, change `NODE_ENV` to `production`, set `CORS_ORIGIN` to the real HTTPS frontend origin, configure a real DNS hostname in `k8s/ingress.yaml`, provision a trusted TLS certificate and its Kubernetes TLS Secret, and enable the Ingress TLS section. Do not use the local HTTP cookie configuration on a public site.

## Operational notes

- PostgreSQL uses a 5Gi PersistentVolumeClaim; availability depends on the cluster StorageClass.
- Only the frontend and Gateway are exposed through Ingress. Internal microservices remain ClusterIP-only.
- User Service requires SESSION_SECRET. Order, Payment, Inventory and Notification internal calls require SERVICE_AUTH_TOKEN.
- The sample CORS origin is a placeholder; set it to the real frontend origin in k8s/configmap.yaml.
- Payment is a demo record only; no provider integration or real payment execution is included.
- Notifications are in-app records only; email and SMS delivery are not configured.
- For private image repositories, configure imagePullSecrets on the deployments.
- Before production, add NetworkPolicies, managed backups, TLS to PostgreSQL, secrets management, observability and tested recovery procedures.
