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

## Kubernetes deployment

Prerequisites: a cluster with a default StorageClass, ingress-nginx or another compatible Ingress controller, DNS, TLS certificate and images pushed to a registry accessible by the cluster.

1. Edit k8s/configmap.yaml and k8s/ingress.yaml to use your real domain. Edit image values in k8s/apps.yaml.
2. Apply namespace and configuration:

~~~bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
~~~

3. Create a Kubernetes Secret using your own values. Never commit this Secret:

~~~bash
kubectl create secret generic sameedops-secrets -n sameedops --from-literal=postgres-password='REPLACE_WITH_A_LONG_RANDOM_PASSWORD' --from-literal=session-secret='REPLACE_WITH_A_PRIVATE_RANDOM_VALUE_AT_LEAST_32_CHARACTERS' --from-literal=service-auth-token='REPLACE_WITH_A_DIFFERENT_PRIVATE_RANDOM_TOKEN'
~~~

4. Deploy PostgreSQL and wait until it is ready:

~~~bash
kubectl apply -f k8s/postgres.yaml
kubectl rollout status statefulset/postgres -n sameedops
~~~

5. Apply application deployments and services:

~~~bash
kubectl apply -f k8s/apps.yaml
~~~

6. Create the TLS secret and apply Ingress:

~~~bash
kubectl create secret tls sameedops-tls -n sameedops --cert=path/to/tls.crt --key=path/to/tls.key
kubectl apply -f k8s/ingress.yaml
~~~

7. Verify:

~~~bash
kubectl get pods,services,ingress -n sameedops
~~~

Install/configure the Ingress controller separately if your cluster does not already have one. The TLS secret is required for the HTTPS host in the Ingress template.

## Operational notes

- PostgreSQL uses a 5Gi PersistentVolumeClaim; availability depends on the cluster StorageClass.
- Only the frontend and Gateway are exposed through Ingress. Internal microservices remain ClusterIP-only.
- User Service requires SESSION_SECRET. Order, Payment, Inventory and Notification internal calls require SERVICE_AUTH_TOKEN.
- The sample CORS origin is a placeholder; set it to the real frontend origin in k8s/configmap.yaml.
- Payment is a demo record only; no provider integration or real payment execution is included.
- Notifications are in-app records only; email and SMS delivery are not configured.
- For private image repositories, configure imagePullSecrets on the deployments.
- Before production, add NetworkPolicies, managed backups, TLS to PostgreSQL, secrets management, observability and tested recovery procedures.
