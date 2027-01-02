# Dent Art | Atrévete a Sonreír

VIP smile studio platform for Dent Art in Poza Rica, Veracruz—lime green brand identity, concierge booking, and 24/7 emergency care.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npx tsc --noEmit
npm run build
```

## Secret scanning

Pre-commit scans staged changes with Gitleaks and rejects tracked environment files. The GitHub Actions workflow is still pending.
To enable the same checks before each local commit, install [pre-commit](https://pre-commit.com/) and run:

```bash
pre-commit install
pre-commit run --all-files
```

The official Gitleaks hook requires Go. If Gitleaks 8.30.1 is already installed,
you can change the hook `id` in `.pre-commit-config.yaml` to `gitleaks-system`.
