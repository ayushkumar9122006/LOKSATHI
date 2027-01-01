# Security

LOKSATHI handles income, caste, disability and identity details, so please report problems privately.

**To report:** open the repository's **Security** tab and choose **Report a vulnerability**. If that button is missing, open an issue that says only "I have a security report" and the owner will arrange a private way to talk. Do not put the details or anyone's data in a public issue.

Please test only on your own copy with made-up data, never on real citizens' accounts or government websites.

What is protected, and how, is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#security).

**If you run LOKSATHI:** set `DOCUMENT_ENCRYPTION_KEY`, keep `.env` out of git, use HTTPS, limit SSH with `ssh_cidr`, and back up the database and the key.
