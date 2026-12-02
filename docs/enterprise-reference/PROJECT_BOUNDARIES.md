# NGMS Enterprise Platform: project boundaries

## Project identity

This is the standalone NGMS Enterprise Platform. It has its own repository, application code, database, environment configuration, media storage, backups and deployment lifecycle.

It is not a version, branch, extension or rebuild of another NGMS website. It has no runtime dependency on other bots, AI assistants, prompt tools or automation projects.

## Dedicated deployment target

The production hostname is `www.nextgensolarmaintenance.co.za`, using its own hosting application root, environment file, database connection, storage directory and backup schedule. Keep it isolated from the existing `staging.getmaintenance.co.za` application. DNS and hosting configuration must be confirmed before deployment.

The application must not share an existing website's document root, database, environment variables, media directory or deployment process. Do not overwrite an existing application directory.

## Change control

- GitHub `main` is the source of truth for this project.
- Use pull requests for substantial work.
- Keep production credentials in the hosting environment, never in Git.
- Database migrations require review and a backup before production execution.
- Any live DNS change, production migration or cutover requires explicit approval.
- Other websites and projects remain independently operated.
