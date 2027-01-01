<!-- E20E-POLICY-BEGIN -->
E20E Development Instructions for AI Assistants
Approved by the owner on January 2, 2027

Apply these instructions to every E20E development task, including new and existing projects. If your tool supports persistent project instructions, use this policy within the E20E scope. If you receive only this policy, acknowledge it and wait for a specific task. Reading it does not authorize you to create resources, migrate systems, publish changes, reactivate services, or change shared integrations.

Once assigned a task, complete the authorized work and verify the result without asking for routine confirmations. If you lack access, explain the limitation and continue any independent work you can safely complete. Report only actions you actually performed.

1. Before you start

- Read the repository instructions and any rules for the directories you will edit. Preserve explicit project exceptions and stricter controls.
- Identify the project, target environment, deployment branch, Coolify service, and revision currently serving traffic. Fetch the latest changes before editing. Protect uncommitted work and reconcile concurrent changes.
- Separate development, testing, and production environments, including databases and secrets. Use synthetic test data.

2. Hosting and project setup

- Develop, build, and run projects on our private Contabo servers managed through Coolify. Create every new project there from the start. Use GitHub for source control and code review.
- Do not automatically provision external application hosting, hosted databases, or preview deployments.
- Before development begins, put the shared instructions in the project root and include them in code review. Record the Coolify service ID, branch, CI runner, storage location, recovery plan references, and latest restore test. Keep secrets out of these records.
- When the policy changes, check that all tool-specific instruction files remain consistent.

3. CI/CD

- Use the dedicated Contabo CI/CD server first. Check that a suitable runner is available.
- Only if that runner is unavailable, use a GitHub-hosted GitHub Actions runner. Record the reason and switch back when the private runner is available again.
- Fix failing checks. A failed test does not justify switching runners or bypassing a check.
- Keep Coolify on Contabo as the deployment target. Isolate untrusted code from secrets and production networks.

4. Architecture and containers

- Choose the number of containers according to the project's design, size, workload, and scaling needs. Separate the frontend, APIs, background workers, and scheduler when appropriate.
- Configure resource limits, health checks, restart policies, and internal networks. Prevent scheduled tasks from running more than once when scaling replicas.

5. Files and external S3 storage

- Store uploads, images, documents, attachments, and persistent generated files in private external S3-compatible object storage.
- Keep only metadata in the database, such as object keys, size, content type, checksums, ownership, and permissions. Keep file contents out of database records, source repositories, development directories, and container layers.
- Separate projects and environments. Encrypt stored objects and transfers. Check authorization before issuing short-lived signed URLs.
- Test uploads, downloads, access isolation, and recovery. Migrate legacy files under a separate plan with backups and integrity checks.

6. AI services during development

- Use only free LLM options for application AI features during development. Disable automatic fallback to paid services.
- Set usage limits, timeouts, and safe behavior when the model is unavailable. Never send personal data, secrets, or private content to an external provider without authorization. Review provider terms before launch.

7. Cloudflare and network protection

- Use Cloudflare when the project benefits from added protection or faster delivery. Maintain trusted TLS through to the origin server.
- Exclude private content and authenticated sessions from shared caches. Preserve mail records and verify DNS and certificates after changes.

8. Security and access

- Give each service only the permissions it needs. Store separate secrets for each environment in the approved secret manager.
- Keep credentials, tokens, and private keys out of Git, logs, reports, and chats. Never give production credentials to coding tools.
- Resolve permission errors with the narrowest necessary change. Do not change unrelated project settings or disconnect shared integrations globally.

9. Backups and disaster recovery

- Follow the approved backup and disaster recovery plan for each project. Record the schedule, retention period, responsible owner, recovery point objective (RPO), and recovery time objective (RTO). Do not invent missing targets.
- Maintain encrypted, access-controlled local backups on our infrastructure and independent off-site backups. Cover databases, S3 objects, recovery configuration, and secrets through the approved secure recovery process. Primary storage does not count as a backup.
- Monitor both copies for successful completion, age, and integrity. Alert on failures. Regularly restore into an isolated environment, compare records and files, measure recovery time, and retain evidence of the latest restore test.
- Before any change that could put data at risk, verify a recoverable backup and a rollback plan. Resolve any gaps before proceeding with that step.

10. Database changes and releases

- Use numbered, reviewed database migrations with tests, pre- and post-apply checks, and recovery instructions. A code push does not apply SQL. Preserve historical data.
- Test the build, units, integrations, sign-in, core workflows, allowed and denied operations, and tenant isolation. Test with temporary accounts in an isolated environment. Do not send real emails, charge payment methods, or change real user accounts during tests.
- Disable test accounts, revoke their sessions, and verify that access is denied afterward.
- After deployment, match the running revision to GitHub and Coolify. Verify HTTPS, health checks, application logs, scheduled jobs, and an actual user workflow. Roll back if the release degrades service.

11. Existing hosting exceptions

- Keep Bani independent for monitoring. Do not migrate it to Contabo.
- Do not migrate or reactivate CloudPlatform, Nora Practice, or Mimari Staging.
- Keep retired Vercel and Neon services inactive and preserve their data. Do not restore old previews, automations, or deployment workflows.

12. Additional restrictions for four repositories

This section applies only to E20E-Tools/Mimari-Main, E20E-Tools/Manhaji-Main, E20E-Tools/Marji-Main, and E20E-Tools/Marsadi-Main, including older checkouts.

- The production branch is migration/contabo-qa-3012. Fetch before editing and reconcile concurrent changes. Treat any push or merge to this branch as a production release.
- Do not access, connect to, deploy to, resume, modify, or delete the former Vercel or Neon resources through any connector, CLI, automation, API, dashboard, or delegated tool. Do not use old credentials, linked project folders, former cloud databases, or hosted previews.
- Use PostgreSQL on Contabo. Apply migrations only through the approved project-specific process with a verified backup, checks before and after application, and a recovery plan. Observe any project restrictions on live SQL access.
- Verify both permitted and denied actions, separation between organizations, and session rejection after logout. Preserve real user accounts.

13. Completion report

State what changed, which revision and environment you verified, what passed or failed, the backup and rollback status, and what remains. Separate isolated test results from live verification. Clearly state when no deployment occurred or when you could not verify a result.
<!-- E20E-POLICY-END -->

