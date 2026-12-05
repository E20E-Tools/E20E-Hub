"""Repository checks for the commands users copy from the docs.

1. A script the docs run directly (./setup.sh, selfhost/scripts/x.sh …, not "sh x" / "bash x")
   must be executable in git, or it fails with "Permission denied" after a clone.
2. Every tracked *.sh file starts with a shebang.
3. deploy/helm/ea-hub/Chart.yaml is not older than the latest release tag: installing the chart
   from a clone must not pair new templates with an older image.
"""
import pathlib
import re
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parents[2]
git = lambda *a: subprocess.run(["git", *a], cwd=root, capture_output=True, text=True, check=True).stdout

modes = {}
for line in git("ls-files", "-s").splitlines():
    meta, path = line.split("\t", 1)
    modes[path] = meta.split()[0]

errors = []
docs = [p for p in modes if p.endswith(".md")]
# A path to a script at the start of a command: line start, after "$ ", "&& ", "; ", "| sudo ",
# "sudo ", "cd … && ", or inside `backticks`. "sh path" and "bash path" do not need the bit.
direct = re.compile(r"(?:^|[`;&|(]\s*|^\s*(?:sudo\s+)?|\bsudo\s+)((?:\./|selfhost/|deploy/)[\w./-]+\.sh)\b")
for doc in docs:
    for n, line in enumerate((root / doc).read_text(encoding="utf-8").splitlines(), 1):
        for m in direct.finditer(line):
            before = line[: m.start(1)]
            if re.search(r"\b(?:ba)?sh\s+$", before):
                continue
            script = m.group(1)
            base = pathlib.PurePosixPath(doc).parent
            candidates = [script.removeprefix("./"), str(base / script.removeprefix("./"))]
            # Bundles and READMEs refer to files next to them (e.g. ./load.sh in selfhost/airgap).
            found = next((c for c in candidates if c in modes), None)
            if found is None:
                continue  # a file the user creates, or one outside this repository
            if modes[found] != "100755":
                errors.append(f"{doc}:{n}: runs {script} directly, but {found} is not executable "
                              f"(git update-index --chmod=+x {found})")

for path, mode in modes.items():
    if path.endswith(".sh"):
        first = (root / path).read_text(encoding="utf-8").split("\n", 1)[0]
        if not first.startswith("#!"):
            errors.append(f"{path}: no shebang line")

chart = (root / "deploy/helm/ea-hub/Chart.yaml").read_text(encoding="utf-8")
app = re.search(r'^appVersion:\s*"?([0-9.]+)"?', chart, re.M).group(1)
ver = re.search(r"^version:\s*([0-9.]+)", chart, re.M).group(1)
tags = [t for t in git("tag", "-l", "v*").split() if re.fullmatch(r"v\d+\.\d+\.\d+", t)]
key = lambda v: tuple(int(x) for x in v.split("."))
if tags:
    latest = max((t[1:] for t in tags), key=key)
    for name, value in (("version", ver), ("appVersion", app)):
        if key(value) < key(latest):
            errors.append(f"Chart.yaml {name} {value} is older than the latest release {latest}: "
                          "a chart installed from a clone would run an old image")

# local-path-provisioner, offered to a cluster without storage: install.sh's LOCAL_PATH_VERSION is
# the one version; every other mention (Rancher's app readme, the guides) must name the same.
lp = re.search(r"^LOCAL_PATH_VERSION=(v[0-9.]+)", (root / "deploy/install.sh").read_text(encoding="utf-8"), re.M)
if lp:
    for path in modes:
        if not path.endswith((".md", ".yaml", ".yml", ".sh", ".txt")):
            continue
        text = (root / path).read_text(encoding="utf-8", errors="replace")
        for n, line in enumerate(text.splitlines(), 1):
            for v in re.findall(r"rancher/local-path-provisioner/(v[0-9.]+)/", line):
                if v != lp.group(1):
                    errors.append(f"{path}:{n}: local-path-provisioner {v}, but install.sh's LOCAL_PATH_VERSION "
                                  f"is {lp.group(1)}: name the same version")

for e in errors:
    print("x", e)
print(f"checked {len(docs)} docs, {sum(p.endswith('.sh') for p in modes)} scripts: "
      f"{'OK' if not errors else str(len(errors)) + ' problem(s)'}")
sys.exit(1 if errors else 0)
