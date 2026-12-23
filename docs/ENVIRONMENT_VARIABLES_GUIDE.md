# Environment Variables Guide - v1.0 RC1

## API Variables

| Variable               | Required | Purpose                                                       |
| ---------------------- | -------- | ------------------------------------------------------------- |
| `NODE_ENV`             | Yes      | `production`, `development` or `test`.                        |
| `PORT`                 | Yes      | API listening port.                                           |
| `DATABASE_URL`         | Yes      | PostgreSQL connection string. Use the pooled URL on Neon.     |
| `DIRECT_URL`           | Yes      | Direct (unpooled) PostgreSQL URL, used by migrations.         |
| `JWT_ACCESS_SECRET`    | Yes      | Access-token signing secret. Use a strong unique secret.      |
| `JWT_REFRESH_SECRET`   | Yes      | Refresh-token signing secret. Must differ from access secret. |
| `JWT_ACCESS_TTL`       | Yes      | Access token lifetime, default `15m`.                         |
| `JWT_REFRESH_TTL`      | Yes      | Refresh token lifetime, default `7d`.                         |
| `COOKIE_NAME`          | Yes      | Refresh-token cookie name.                                    |
| `COOKIE_SECURE`        | Yes      | Set `true` for HTTPS production.                              |
| `COOKIE_SAME_SITE`     | Yes      | Use `none` for cross-origin HTTPS web/API deployments.        |
| `PASSWORD_MIN_LENGTH`  | Yes      | Minimum password length.                                      |
| `CLIENT_URL`           | Yes      | Exact frontend origin allowed by CORS.                        |
| `RATE_LIMIT_WINDOW_MS` | Yes      | Rate-limit window.                                            |
| `RATE_LIMIT_MAX`       | Yes      | Request limit per window.                                     |
| `DEFAULT_CURRENCY`     | Yes      | `SLE`, `USD`, or `SSP`. `SLE` is the Sierra Leonean leone.   |
| `BACKUP_DIR`           | Yes      | Filesystem path used by backup scripts.                       |
| `LOG_LEVEL`            | Yes      | Structured log level hint.                                    |
| `RELEASE_VERSION`      | Yes      | Release identifier returned by diagnostics.                   |

## Web Variables

| Variable       | Required | Purpose                                  |
| -------------- | -------- | ---------------------------------------- |
| `VITE_API_URL` | Yes      | Public API base URL ending in `/api/v1`. |

## Secret Handling

Never commit production `.env` files. Rotate JWT secrets before production pilot if they were shared during testing.
