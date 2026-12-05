"""Every pod in a rendered manifest meets the Pod Security "restricted" level (container fields).

Usage: python3 check-restricted.py rendered.yaml
OpenShift's restricted-v2 SCC and namespaces labelled pod-security.kubernetes.io/enforce=restricted
reject pods without these settings.
"""
import sys
import yaml

errors = []
for doc in yaml.safe_load_all(open(sys.argv[1], encoding="utf-8")):
    if not doc:
        continue
    kind, name = doc.get("kind"), doc.get("metadata", {}).get("name")
    spec = {"Deployment": lambda d: d["spec"]["template"]["spec"],
            "StatefulSet": lambda d: d["spec"]["template"]["spec"],
            "Job": lambda d: d["spec"]["template"]["spec"],
            "CronJob": lambda d: d["spec"]["jobTemplate"]["spec"]["template"]["spec"],
            "Pod": lambda d: d["spec"]}.get(kind)
    if not spec:
        continue
    pod = spec(doc)
    psc = pod.get("securityContext") or {}
    for c in (pod.get("initContainers") or []) + (pod.get("containers") or []):
        sc = c.get("securityContext") or {}
        where = f"{kind}/{name} container {c['name']}"
        if sc.get("allowPrivilegeEscalation") is not False:
            errors.append(f"{where}: allowPrivilegeEscalation must be false")
        if "ALL" not in ((sc.get("capabilities") or {}).get("drop") or []):
            errors.append(f"{where}: capabilities.drop must include ALL")
        # The container's own value wins over the pod's (false there undoes the pod's true).
        nonroot = sc["runAsNonRoot"] if "runAsNonRoot" in sc else psc.get("runAsNonRoot")
        if nonroot is not True:
            errors.append(f"{where}: runAsNonRoot must be true")
        user = sc["runAsUser"] if "runAsUser" in sc else psc.get("runAsUser")
        if user == 0:
            errors.append(f"{where}: runAsUser must not be 0")
        seccomp = (sc.get("seccompProfile") or psc.get("seccompProfile") or {}).get("type")
        if seccomp not in ("RuntimeDefault", "Localhost"):
            errors.append(f"{where}: seccompProfile must be RuntimeDefault")
for e in errors:
    print("x", e)
print("restricted:", "OK" if not errors else f"{len(errors)} problem(s)")
sys.exit(1 if errors else 0)
