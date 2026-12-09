# Security Policy

## Reporting a vulnerability

Do not open a public issue for a vulnerability that could expose local conversations, files, credentials, or arbitrary code execution. Contact the maintainer privately through the security contact listed on the repository profile or GitHub Security Advisories once the repository is published.

Include the affected version, reproduction steps, impact, and any suggested mitigation. Do not include real private conversations or credentials.

## Security model

Branchfold reads local Codex history only after the local plugin is installed and invoked. Saved layout data is validated, size-limited, written atomically, and backed up locally. Users should install the plugin only from a source they trust and review changes before upgrading.
