# Administration guide

`MyAssistant-Admin-Guide.pdf` is the English administration guide of the `projects` app: deployment, central workbook, one workbook per project, rights through Drive shares, members, « Repair access », schema upgrades, backups and restore, Google Tasks triggers, Google consent, troubleshooting.

The source is `admin-guide.html`. To regenerate the PDF after editing it (needs Playwright with Chromium):

```sh
node docs/admin-guide/render.cjs "$PWD/docs/admin-guide/admin-guide.html" "$PWD/docs/admin-guide/MyAssistant-Admin-Guide.pdf"
```

It was written from the code as of 2026-11-11 (project workbook schema version 11): update it when deployment, rights, administration or backups change.
