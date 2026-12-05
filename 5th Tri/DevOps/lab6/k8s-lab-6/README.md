# Kubernetes Lab: Jobs, CronJobs, ConfigMaps, Secrets and Helm

## 0. Setup

You need Docker Desktop (running), kubectl, minikube and Helm. On Windows:

```bash
winget install Kubernetes.kubectl
winget install Kubernetes.minikube
winget install Helm.Helm
```

Open a new terminal, then:

```bash
minikube start --driver=docker
kubectl get nodes
```

Folder structure:

```text
k8s-lab-6/
  app/       server.js, task.js, Dockerfile
  k8s/       configmap.yaml, secret.yaml, deployment.yaml, job.yaml, cronjob.yaml
  mychart/   Chart.yaml, values.yaml, templates/ (config.yaml, deployment.yaml, jobs.yaml)
```

Run all commands from inside `k8s-lab-6`.

## 1. Docker image

**`app/server.js`**

```javascript
const http = require('http');

const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    message: process.env.APP_MESSAGE || 'no message',
    env: process.env.APP_ENV || 'unset',
    apiKeyLoaded: Boolean(process.env.API_KEY)
  }) + '\n');
}).listen(PORT, () => console.log(`Listening on ${PORT}`));
```

**`app/task.js`**

```javascript
const name = process.argv[2] || 'task';

console.log(`[${new Date().toISOString()}] ${name} started`);
console.log(`env=${process.env.APP_ENV || 'unset'}`);
console.log(`apiKeyLoaded=${Boolean(process.env.API_KEY)}`);
console.log(`${name} completed`);
```

**`app/Dockerfile`**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY server.js task.js ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

Build the image inside minikube so the cluster can use it:

```bash
minikube image build -t k8s-lab:1.0 ./app
minikube image ls
```

## 2. ConfigMap and Secret

**`k8s/configmap.yaml`**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  APP_ENV: "development"
  APP_MESSAGE: "Hello from ConfigMap"
```

**`k8s/secret.yaml`**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: app-secret
type: Opaque
stringData:
  API_KEY: "demo-key-12345"
```

```bash
kubectl apply -f k8s/configmap.yaml -f k8s/secret.yaml
kubectl describe configmap app-config
kubectl describe secret app-secret
```

A Secret is only base64-encoded by default, not encrypted. Use a dummy value here and keep real secrets out of Git.

## 3. Deployment using them

The ConfigMap is injected as environment variables and also mounted as files. The Secret supplies `API_KEY`.

**`k8s/deployment.yaml`**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: k8s-lab:1.0
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: 3000
          envFrom:
            - configMapRef:
                name: app-config
          env:
            - name: API_KEY
              valueFrom:
                secretKeyRef:
                  name: app-secret
                  key: API_KEY
          volumeMounts:
            - name: config-volume
              mountPath: /etc/config
              readOnly: true
      volumes:
        - name: config-volume
          configMap:
            name: app-config
---
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 3000
```

```bash
kubectl apply -f k8s/deployment.yaml
kubectl rollout status deployment/web
kubectl exec deploy/web -- printenv APP_ENV APP_MESSAGE
kubectl exec deploy/web -- cat /etc/config/APP_MESSAGE
kubectl port-forward service/web 8080:80
```

In a second terminal, open http://localhost:8080. Expected:

```json
{"message":"Hello from ConfigMap","env":"development","apiKeyLoaded":true}
```

To change config: edit `APP_MESSAGE`, then run the commands below. Environment variables update only after a restart; mounted files update by themselves after a short delay. Restart the port-forward afterwards.

```bash
kubectl apply -f k8s/configmap.yaml
kubectl rollout restart deployment/web
```

## 4. Job (runs to completion)

This one needs 3 successful runs, 2 at a time.

**`k8s/job.yaml`**

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: one-time-job
spec:
  completions: 3
  parallelism: 2
  backoffLimit: 4
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: task
          image: k8s-lab:1.0
          imagePullPolicy: IfNotPresent
          command: ["node", "task.js", "one-time-job"]
          envFrom:
            - configMapRef:
                name: app-config
            - secretRef:
                name: app-secret
```

```bash
kubectl apply -f k8s/job.yaml
kubectl wait --for=condition=complete job/one-time-job --timeout=90s
kubectl get jobs
kubectl get pods -l job-name=one-time-job
kubectl logs -l job-name=one-time-job
```

To run it again, delete it first: `kubectl delete job one-time-job`.

## 5. CronJob (runs on a schedule)

`*/1 * * * *` means every minute.

**`k8s/cronjob.yaml`**

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: scheduled-job
spec:
  schedule: "*/1 * * * *"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: task
              image: k8s-lab:1.0
              imagePullPolicy: IfNotPresent
              command: ["node", "task.js", "scheduled-job"]
              envFrom:
                - configMapRef:
                    name: app-config
                - secretRef:
                    name: app-secret
```

```bash
kubectl apply -f k8s/cronjob.yaml
kubectl get cronjob
kubectl get jobs --watch
```

Press Ctrl+C after a run or two. Then trigger one manually, and suspend or resume the schedule:

```bash
kubectl create job manual-run --from=cronjob/scheduled-job
kubectl logs job/manual-run
kubectl patch cronjob scheduled-job -p "{spec: {suspend: true}}"
kubectl patch cronjob scheduled-job -p "{spec: {suspend: false}}"
```

## 6. Deploy with Helm

The same app as a chart. Resource names start with the release name, so it does not clash with the objects above.

**`mychart/Chart.yaml`**

```yaml
apiVersion: v2
name: mychart
description: Node app with ConfigMap, Secret, Job and CronJob
type: application
version: 0.1.0
appVersion: "1.0"
```

**`mychart/values.yaml`**

```yaml
replicaCount: 2
image:
  repository: k8s-lab
  tag: "1.0"
config:
  appEnv: production
  appMessage: Hello from Helm
secret:
  apiKey: change-me
cron:
  schedule: "*/1 * * * *"
```

**`mychart/templates/config.yaml`**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}-config
data:
  APP_ENV: {{ .Values.config.appEnv | quote }}
  APP_MESSAGE: {{ .Values.config.appMessage | quote }}
---
apiVersion: v1
kind: Secret
metadata:
  name: {{ .Release.Name }}-secret
type: Opaque
stringData:
  API_KEY: {{ .Values.secret.apiKey | quote }}
```

**`mychart/templates/deployment.yaml`**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-web
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app: {{ .Release.Name }}-web
  template:
    metadata:
      labels:
        app: {{ .Release.Name }}-web
      annotations:
        # Restarts pods when config or secret values change
        checksum/config: {{ include (print $.Template.BasePath "/config.yaml") . | sha256sum }}
    spec:
      containers:
        - name: web
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: 3000
          envFrom:
            - configMapRef:
                name: {{ .Release.Name }}-config
            - secretRef:
                name: {{ .Release.Name }}-secret
---
apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}-web
spec:
  selector:
    app: {{ .Release.Name }}-web
  ports:
    - port: 80
      targetPort: 3000
```

**`mychart/templates/jobs.yaml`**

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: {{ .Release.Name }}-init-job
  annotations:
    # Hook: runs after every install/upgrade, replacing the old Job
    "helm.sh/hook": post-install,post-upgrade
    "helm.sh/hook-delete-policy": before-hook-creation
spec:
  backoffLimit: 4
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: task
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          imagePullPolicy: IfNotPresent
          command: ["node", "task.js", "helm-job"]
          envFrom:
            - configMapRef:
                name: {{ .Release.Name }}-config
            - secretRef:
                name: {{ .Release.Name }}-secret
---
apiVersion: batch/v1
kind: CronJob
metadata:
  name: {{ .Release.Name }}-cron
spec:
  schedule: {{ .Values.cron.schedule | quote }}
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: task
              image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
              imagePullPolicy: IfNotPresent
              command: ["node", "task.js", "helm-cron"]
              envFrom:
                - configMapRef:
                    name: {{ .Release.Name }}-config
                - secretRef:
                    name: {{ .Release.Name }}-secret
```

Check, then install:

```bash
helm lint ./mychart
helm template demo ./mychart
helm install demo ./mychart --set secret.apiKey=demo-key-12345
helm list
kubectl get deploy,svc,cm,secret,job,cronjob
kubectl logs job/demo-init-job
```

Upgrade, view history and roll back:

```bash
helm upgrade demo ./mychart --set secret.apiKey=demo-key-12345 --set replicaCount=3 --set config.appMessage=Upgraded
helm history demo
helm rollback demo 1
kubectl get pods
```

## 7. Cleanup

The hook Job is not removed by `helm uninstall`, so delete it separately.

```bash
helm uninstall demo
kubectl delete job demo-init-job
kubectl delete -f k8s/
kubectl delete job manual-run
minikube stop
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `ErrImagePull` / `ImagePullBackOff` | Rebuild with `minikube image build -t k8s-lab:1.0 ./app` |
| `CreateContainerConfigError` | Apply the ConfigMap and Secret first |
| Job pod failing | `kubectl describe job <name>` and `kubectl logs <pod>` |
| `cannot re-use a name` on install | Use `helm upgrade --install demo ./mychart` |
