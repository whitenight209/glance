# Glance under /portal with OpenID Connect

Set server.base-url to /portal in config/glance.yml. Register a confidential client named
glance with authorization code, S256 PKCE, refresh tokens and openid, email and profile scopes.
Register exactly PUBLIC_ORIGIN/portal/oauth2/callback. Set PUBLIC_ORIGIN without a trailing slash,
OIDC_ISSUER exactly as in discovery, CADDY_NETWORK and TRUSTED_PROXY_CIDR in .env.
Use the IP of the forwarding Caddy container with /32 for a single IPv4 address.

Place OAUTH2_PROXY_CLIENT_SECRET and OAUTH2_PROXY_COOKIE_SECRET in oidc.env. Use an independent
32-byte base64url cookie key. Keep both files private.
Restrict this client to an authorized group in the identity
provider before starting the proxy. It accepts all verified email domains for that client.
Run docker compose up -d --build in this directory.
Only publish the authentication proxy. Route the full /portal/ path to it from the HTTPS site.

```caddyfile
redir /portal /portal/ 308
handle /portal/* {
    reverse_proxy glance-oidc:4180
}
```

Check that /portal/ redirects to the expected issuer and that direct access to Glance is closed.

## Portal dashboard

Copy portal.yml to config/glance.yml. The inner Caddy routes dashboard requests to a Node
service on the private Compose network. It uses the OIDC UserInfo endpoint and never returns
tokens to the page. The issuer must end with a slash. The logout link clears the proxy cookie
and opens Rauthy's logout page. Each other application manages its own sessions.

Create a private news.env containing NAVER_CLIENT_ID and NAVER_CLIENT_SECRET for the
Naver Developers Search API. Empty values leave search links available. After editing, run
`docker compose up -d dashboard`. Results are cached for ten minutes per topic.

The event collector runs under a Docker-capable host account. The supplied systemd units
target the Colima server VM and /opt/shared/services/glance. Adjust User and paths on other
hosts. Install both units and enable glance-events.timer. Only timestamps and predefined
event names are written to report/events.json. Do not mount the Docker socket or raw logs in
the portal. In-page alerts are active on Home and Infrastructure while the page is open.
Service status checks probe HTTP endpoints each minute and keep transitions in memory.
