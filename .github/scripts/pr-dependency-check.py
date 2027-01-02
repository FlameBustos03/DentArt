#!/usr/bin/env python3
"""Compare OSV findings between the pull request and its base."""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

MANIFESTS = {"package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock"}
SEMGREP_LOCKFILE = ".github/security/requirements-semgrep.txt"
SEMGREP_OSV_CONFIG = ".github/security/osv-scanner.toml"


def manifests(root):
    result = []
    for directory, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in {".git", "node_modules", ".venv", "venv"})
        for name in sorted(files):
            if name in MANIFESTS or (name.startswith("requirements") and name.endswith(".txt")):
                path = Path(directory) / name
                if path.is_file() and not path.is_symlink():
                    result.append(path.relative_to(root).as_posix())
    return sorted(result)


def scan(root, report, config=None, files=None):
    if files is None:
        files = manifests(root)
        if config is not None and SEMGREP_LOCKFILE in files:
            # Apply temporary exceptions only to the Semgrep CI lockfile.
            others = [name for name in files if name != SEMGREP_LOCKFILE]
            return (
                scan(root, report.with_name(report.stem + "-semgrep.json"), config, [SEMGREP_LOCKFILE])
                + scan(root, report, files=others)
            )
    if not files:
        return []
    command = ["scan", "source", "--format", "json", "--verbosity", "error",
               "--output-file", str(report)]
    for name in files:
        kind = "requirements.txt" if Path(name).name.startswith("requirements") else None
        spec = f"{kind}:{root / name}" if kind else str(root / name)
        command.extend(["--lockfile", spec])
    if config is not None:
        command.extend(["--config", str(config)])
    process = subprocess.run(["osv-scanner", *command], cwd=root, check=False, shell=False)
    if process.returncode not in (0, 1):
        raise SystemExit(f"OSV-Scanner failed with exit code {process.returncode}")
    data = json.loads(Path(report).read_text())
    findings = []
    for result in data.get("results") or []:
        source = Path(result["source"]["path"])
        if source.is_absolute():
            source = source.relative_to(root)
        for package in result.get("packages", []):
            info = package["package"]
            for vulnerability in package.get("vulnerabilities") or []:
                findings.append({
                    "source": source.as_posix(),
                    "ecosystem": info.get("ecosystem", ""),
                    "name": info.get("name", ""),
                    "version": info.get("version", ""),
                    "id": vulnerability["id"],
                })
    return findings


def key(finding):
    return (finding["source"], finding["ecosystem"], finding["name"], finding["id"])


def escape(value):
    return str(value).replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")


def main():
    base = sys.argv[1]
    root = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
    with tempfile.TemporaryDirectory(dir=os.environ.get("RUNNER_TEMP")) as temp:
        temp = Path(temp)
        base_root = temp / "base"
        base_root.mkdir()
        tracked_base = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", "-z", base], cwd=root)
        base_files = [name for name in tracked_base.decode().split("\0") if name]
        # Copy committed manifest files only; do not execute project code.
        for name in base_files:
            path = Path(name)
            if path.name in MANIFESTS or (path.name.startswith("requirements") and path.name.endswith(".txt")):
                mode = subprocess.check_output(["git", "ls-tree", base, "--", name], cwd=root, text=True).split()[0]
                if mode not in ("100644", "100755"):
                    continue
                target = base_root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(subprocess.check_output(["git", "show", f"{base}:{name}"], cwd=root))

        head_root = temp / "head"
        head_root.mkdir()
        tracked_head = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0")
        for name in tracked_head:
            if not name:
                continue
            path = Path(name)
            if path.name in MANIFESTS or (path.name.startswith("requirements") and path.name.endswith(".txt")):
                source = root / path
                if source.is_file() and not source.is_symlink():
                    target = head_root / path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(source.read_bytes())

        # Keep scanner configuration outside the manifest snapshots.
        base_config = None
        config_entry = subprocess.check_output(
            ["git", "ls-tree", base, "--", SEMGREP_OSV_CONFIG], cwd=root, text=True
        ).split()
        if config_entry and config_entry[0] in ("100644", "100755"):
            base_config = temp / "base-osv-scanner.toml"
            base_config.write_bytes(subprocess.check_output(
                ["git", "show", f"{base}:{SEMGREP_OSV_CONFIG}"], cwd=root
            ))

        head_config = None
        source_config = root / SEMGREP_OSV_CONFIG
        if (SEMGREP_OSV_CONFIG in tracked_head and source_config.is_file()
                and not source_config.is_symlink()):
            head_config = temp / "head-osv-scanner.toml"
            head_config.write_bytes(source_config.read_bytes())

        current = scan(head_root, temp / "current.json", head_config)
        previous = scan(base_root, temp / "previous.json", base_config)

    previous_keys = {key(f) for f in previous}
    introduced = [f for f in current if key(f) not in previous_keys]
    existing = [f for f in current if key(f) in previous_keys]
    print(f"Dependency vulnerabilities: {len(introduced)} new, {len(existing)} pre-existing.")
    for finding in introduced:
        message = (f"New dependency vulnerability: {finding['source']}: "
                   f"{finding['name']} {finding['version']} https://osv.dev/vulnerability/{finding['id']}")
        print("::error::" + escape(message))

    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        lines = ["## Dependency security review", "",
                 f"New vulnerabilities: **{len(introduced)}**. Pre-existing vulnerabilities: **{len(existing)}**.", "",
                 "Only newly introduced vulnerabilities fail this check. Existing vulnerabilities remain visible below.", ""]
        if current:
            lines += ["| Status | File | Package | Version | Advisory |", "|---|---|---|---|---|"]
            for status, items in (("New", introduced), ("Pre-existing", existing)):
                for f in sorted(items, key=key):
                    values = [status, f["source"], f["name"], f["version"], f["id"]]
                    lines.append("| " + " | ".join(str(v).replace("|", "&#124;").replace("\n", " ") for v in values) + " |")
        with open(summary, "a") as output:
            output.write("\n".join(lines) + "\n")
    return 1 if introduced else 0


if __name__ == "__main__":
    sys.exit(main())
