# EA-Hub

EA-Hub is a self-hosted enterprise-architecture hub. It has its own PostgreSQL 16, daily backups, and an admin console.

**Before you install: storage.** EA-Hub needs three volumes (database, uploads, backups). The cluster must have a default StorageClass (Storage > StorageClasses, marked Default), or pick one in the Storage section of the form. With none, the volumes stay Pending, nothing starts, and the install fails after a long wait. A cluster with no StorageClass at all (one node, trials) can get one with local-path-provisioner:

```
kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.38/deploy/local-path-storage.yaml
kubectl annotate storageclass local-path storageclass.kubernetes.io/is-default-class=true
```

**Site address.** Enter the address people will open, then turn on **Ingress** with that host name. Or leave it empty for an automatic public link (`https://<words>.trycloudflare.com`, for trials: it changes when the tunnel pod restarts).

**First admin.** At the end of the install, the release notes show how to read the **setup code**. Open the site's `/setup` page and enter it to create the first admin account.

Guides: https://github.com/E20E-Tools/ea-hub-selfhost/tree/main/docs/en
