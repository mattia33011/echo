# Quarkus and several sign-in providers

Research for [issue 5](https://github.com/mattia33011/echo/issues/5). Checked on 2026-12-24 against Quarkus 4.0.2.1 (latest) and, where noted, 3.40.2.1 (current LTS).

## Short answer

- Quarkus runs the sign-in itself: several providers at once, Google/GitHub/Microsoft presets, any OIDC issuer, encrypted session cookies and logout.
- An admin can add or change a provider without a restart, through a `TenantConfigResolver` that Echo writes. Storage, secret encryption and the admin screens are Echo's work.
- GitHub works through a preset, although it sends no ID token. Echo must fetch the verified email itself and set a longer session.
- Echo builds the choice of provider by email domain. The typed email only selects a provider; it proves nothing.
- Quarkus copies provider groups into roles as they are. Echo needs its own mapping, or a provider group called `admin` could become an Echo admin.
- For the Angular app, keep tokens on the server side: `HttpOnly` cookies, no tokens in the browser. CSRF protection must be turned on.
- Quarkus has no "test this provider" feature. Echo builds it.

**How this was checked.** From documentation, live provider metadata and Quarkus source code. Nothing was run. Points marked *(source)* come from reading code and need a test.

## Versions

| Line | Support | Note |
|---|---|---|
| 4.0 (4.0.2.1) | Community, until 27 Jan 2027 | Latest |
| 3.40 LTS (3.40.2.1) | Community, until 30 Sep 2027 | Same three presets; fewer safety checks, see below |

Source: [Quarkus releases](https://quarkus.io/releases/).

## Findings

### 1. Several providers active at once

- Quarkus calls each provider a "tenant". One application can use [distinct OIDC providers](https://quarkus.io/guides/security-openid-connect-multitenancy) at once. The guide shows [Google and GitHub side by side](https://quarkus.io/guides/security-openid-connect-multitenancy#default-tenant-resolver).
- After sign-in, the tenant id is in the session cookie name, so [later requests find the right provider](https://quarkus.io/guides/security-openid-connect-multitenancy#default-tenant-resolver) without it being in the URL.

| Provider | Support | Watch out for |
|---|---|---|
| Google | [Preset](https://quarkus.io/guides/security-openid-connect-providers#google) | No groups among the [claims it advertises](https://accounts.google.com/.well-known/openid-configuration) |
| Microsoft Entra ID | [Preset](https://quarkus.io/guides/security-openid-connect-providers#microsoft) | The preset uses the shared `common` address and [turns off the issuer check](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/providers/KnownOidcProviders.java#L119) |
| GitHub | [Preset](https://quarkus.io/guides/security-openid-connect-providers#github) | OAuth 2.0 only, see section 3 |
| Keycloak | Generic OIDC, by realm URL ([example](https://quarkus.io/guides/security-openid-connect-multitenancy)) | Needs setup to send groups, see section 5 |
| GitLab | Generic OIDC; it [publishes discovery](https://docs.gitlab.com/integration/openid_connect_provider/), self-managed included | No Quarkus preset |
| Any OIDC issuer | Generic: issuer URL, client id, secret | Endpoints can be set by hand if there is no discovery |

- Microsoft's `common` address admits [any work, school or personal account](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc). For one company, use its own tenant id in the address. That address publishes a [fixed issuer](https://login.microsoftonline.com/microsoft.com/v2.0/.well-known/openid-configuration) that Quarkus can check.
- With two or more providers, clients [must prevent "mix-up" attacks](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.4.2): either check the `iss` response parameter, or use a different redirect address per provider. Quarkus 4.0 [checks `iss`](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/CodeAuthenticationMechanism.java#L886) when it is sent or promised *(source)*. That check is not in the [3.40.2.1 code](https://github.com/quarkusio/quarkus/blob/3.40.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/CodeAuthenticationMechanism.java) *(source)*. A redirect address per provider covers both versions.

### 2. Adding or changing a provider at runtime

Yes, without a restart.

- [`TenantConfigResolver`](https://quarkus.io/guides/security-openid-connect-multitenancy#tenant-config-resolver) returns the provider settings for each request. Echo can load them from its database. Blocking reads go through the `runBlocking` helper that Quarkus passes in.
- Changes are [supported and documented](https://quarkus.io/guides/security-openid-connect-multitenancy#update-resolved-dynamic-tenant-configuration): a light update, a full replacement that reconnects, and optional removal of the current session cookie.

Traps in the 4.0.2.1 code *(source)*:

- **Return the same object each time.** Quarkus detects a change [by object identity](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/TenantConfigContextImpl.java#L279), not by content. Echo must cache the settings object and rebuild it only after a change.
- **A new secret needs a full replacement.** The guide gives a changed secret as an example of a light update, but the light update [keeps the old connection](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/TenantConfigContextImpl.java#L92), which holds the old secret. Test this first.
- **A failed replacement leaves no working provider.** Quarkus [removes the old settings](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/TenantConfigBean.java#L103) before it connects with the new ones. Test before saving.
- **Returning "nothing" does not disable a provider.** Quarkus then [falls back to the settings it remembers](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/DefaultTenantConfigResolver.java#L318) for people already signed in. To disable, return the settings with `tenantEnabled` false; Quarkus then [ignores that provider's sessions](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/OidcAuthenticationMechanism.java#L56).
- **Avoid underscores in provider ids.** 4.0 [rejects some ids](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/OidcUtils.java#L798) that would confuse cookie names.

By default the client secret also [produces the key that encrypts the session cookie](https://quarkus.io/guides/security-oidc-code-flow-authentication#token-state-manager). Set a separate encryption secret (at least 32 characters), so that changing one does not affect the other.

Settings are remembered in memory, per running copy. If a company runs several copies of Echo, each must notice the change.

### 3. GitHub

- GitHub [states](https://docs.github.com/en/apps/github-authentication-discovery-endpoints) that it "does not issue ID tokens for users or apps". The issue is right.
- **New trap:** GitHub now publishes an [OIDC discovery document](https://github.com/login/oauth/.well-known/openid-configuration), meant only for MCP clients. An admin who enters GitHub as a generic OIDC issuer would pass a discovery test and then fail at sign-in. Echo should always use the preset for GitHub.
- The preset [skips the ID token and calls GitHub's user API](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/providers/KnownOidcProviders.java#L56). Quarkus then [creates an internal ID token](https://quarkus.io/guides/security-oidc-code-flow-authentication), so the rest of the application works the same way.
- That internal token lasts [5 minutes by default](https://quarkus.io/guides/security-oidc-code-flow-authentication#session-management) when GitHub gives no expiry. Set `internal-id-token-lifespan`.
- **Email:** the user API returns only the [public email, which can be empty](https://docs.github.com/en/rest/users/users#get-the-authenticated-user). Echo must call [`/user/emails`](https://docs.github.com/en/rest/users/emails) and take the address marked primary and verified. The preset already asks for the needed `user:email` scope.
- If GitHub answers 401 after sign-in, the guide says to [send the secret in the form body](https://quarkus.io/guides/security-openid-connect-providers#github) instead of the header.

### 4. Choosing the provider from the email domain

- No Quarkus feature for this was found. Its [resolution options](https://quarkus.io/guides/security-openid-connect-multitenancy#tenant-resolution) use custom code, paths, token issuers or headers. Echo needs a "domain to provider" table and a small endpoint.
- Quarkus can [forward chosen query parameters](https://quarkus.io/guides/security-oidc-expanded-configuration) to the provider. Forwarding `login_hint` pre-fills the email at [Google](https://developers.google.com/identity/openid-connect/openid-connect) and [Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc).

After sign-in, Echo must check who came back:

| Provider | Check for company membership | Stable user key |
|---|---|---|
| Google | [`hd` claim](https://developers.google.com/identity/openid-connect/openid-connect); Google says not to rely on the email's domain | `sub` |
| Microsoft | Company-specific address, plus [`tid`](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation) | `tid` + `oid` |
| GitHub | Verified primary email, or team membership | [Numeric `id`](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/best-practices-for-creating-an-oauth-app) |
| GitLab, Keycloak, other | Trust in the configured issuer, and `email_verified` where present | Issuer + `sub` |

Microsoft says [never to use `email` for authorization](https://learn.microsoft.com/en-us/entra/identity-platform/optional-claims-reference): it can change and is not guaranteed to be correct. Merging two sign-ins because their emails match is therefore risky.

### 5. Provider groups and Echo roles

- Quarkus reads roles from a [configurable place](https://quarkus.io/guides/security-oidc-code-flow-authentication#token-claims-roles) in the ID token, access token or user info. By default it takes [`groups`, then Keycloak's role claims](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/OidcUtils.java#L298).
- Quarkus can [rename roles](https://quarkus.io/guides/security-authorize-web-endpoints-reference#map-security-identity-roles), but in configuration or startup code, and it keeps the original role too. It does not fit a table edited by an admin.
- For that, Quarkus offers a [`SecurityIdentityAugmentor`](https://quarkus.io/guides/security-customization#security-identity-customization), Echo code that sets the user's roles from its database. The guide's example copies the existing roles first. Echo should not: a provider group named `admin` would pass an `admin` check.

| Provider | How groups arrive |
|---|---|
| Google | Not in the ID token claims |
| Microsoft | Optional `groups` claim, as ids. [Above 200 groups the list is missing](https://learn.microsoft.com/en-us/security/zero-trust/develop/configure-tokens-group-claims-app-roles). App roles, in a `roles` claim, avoid this |
| GitHub | Not included. Needs a call to the [teams API](https://docs.github.com/en/rest/teams/teams#list-teams-for-the-authenticated-user) and an extra scope such as `read:org` |
| GitLab | [`groups_direct` in the ID token, `groups` only in user info](https://docs.gitlab.com/integration/openid_connect_provider/), so the Quarkus default finds nothing in the ID token |
| Keycloak | The company must [add a scope or mapper](https://quarkus.io/guides/security-oidc-code-flow-authentication#token-claims-roles). The `microprofile-jwt` scope fills `groups` with [realm roles](https://www.keycloak.org/docs/latest/server_admin/), not Keycloak groups |

Groups are a snapshot: Microsoft notes they are [current only when the token is received](https://learn.microsoft.com/en-us/security/zero-trust/develop/configure-tokens-group-claims-app-roles). A person removed from a group can keep the role until the session is renewed. Roles read from Echo's database on each request change at once.

### 6. Sessions for the Angular app

**Cookies**

- Quarkus keeps tokens in an [encrypted session cookie](https://quarkus.io/guides/security-oidc-code-flow-authentication#token-state-manager). It is [`HttpOnly`](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/OidcUtils.java#L827) and [`SameSite=Lax`](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/OidcTenantConfig.java#L891) by default, and `Secure` over HTTPS.
- Behind a proxy that ends HTTPS, set `cookie-force-secure` and the [forwarded-header options](https://quarkus.io/guides/http-reference#reverse-proxy). Otherwise the redirect address can be wrong.
- Cookies over 4 KB can fail in some browsers. Quarkus can split them, or store tokens in a [database](https://quarkus.io/guides/security-oidc-code-flow-authentication#db-token-state-manager) or [Redis](https://quarkus.io/guides/security-oidc-code-flow-authentication#redis-token-state-manager).

**Expiry**

- A session lasts as long as the ID token, unless [refresh is turned on](https://quarkus.io/guides/security-oidc-code-flow-authentication#session-management) and the provider gives a refresh token. Google does so only with [`access_type=offline`](https://developers.google.com/identity/openid-connect/openid-connect).
- A background request cannot follow a redirect to the provider. With `java-script-auto-redirect=false` and an `X-Requested-With: JavaScript` header, Quarkus [answers 499](https://quarkus.io/guides/security-oidc-code-flow-authentication#single-page-applications), and Angular can show the login page.
- With no session and no default provider, the answer should be a plain [401](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/vertx-http/runtime/src/main/java/io/quarkus/vertx/http/runtime/security/HttpAuthenticator.java#L241) *(source)*. Angular should handle both.

**Logout**

- [Local logout](https://quarkus.io/guides/security-oidc-code-flow-authentication#local-logout) ends only the Echo session and works with every provider.
- [Logout at the provider](https://quarkus.io/guides/security-oidc-code-flow-authentication#user-initiated-logout) needs a logout address. [Microsoft](https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration) publishes one; [Google](https://accounts.google.com/.well-known/openid-configuration) and [GitLab.com](https://gitlab.com/.well-known/openid-configuration) do not.
- Quarkus also accepts [logout calls from the provider](https://quarkus.io/guides/security-oidc-code-flow-authentication#back-channel-logout), which [Keycloak can send](https://www.keycloak.org/docs/latest/server_admin/).

**CSRF**

The guides describe two protections. Both need to be enabled.

| | [Origin check](https://quarkus.io/guides/security-cors#cors-filter) (`quarkus.http.cors.enabled=true`) | [Token check](https://quarkus.io/guides/security-csrf-prevention) (`quarkus-rest-csrf`) |
|---|---|---|
| Angular work | None | Match Angular's [`XSRF-TOKEN` / `X-XSRF-TOKEN`](https://angular.dev/best-practices/security) names; cookie readable by scripts |
| Requests from other systems | Pass, if they send [no `Origin` header](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/vertx-http/runtime/src/main/java/io/quarkus/vertx/http/runtime/cors/CORSFilter.java#L148) | JSON calls without the token get [400](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/resteasy-reactive/rest-csrf/runtime/src/main/java/io/quarkus/csrf/reactive/runtime/CsrfRequestResponseReactiveFilter.java), with no exemption by path *(source)*. This would block the render API |
| Weak point | Depends on correct proxy headers | The signed variant does not fit Angular's "copy the cookie" method *(source)*; OWASP [discourages the unsigned one](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |

OWASP treats `SameSite` as [an extra layer, not a replacement](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### 7. Testing a provider before turning it on

No built-in feature was found. The closest is a health check that [asks whether the discovery address answers](https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/oidc/runtime/src/main/java/io/quarkus/oidc/runtime/health/OidcTenantHealthCheck.java). It covers only the default provider and those fixed in configuration, not those added at runtime *(source)*.

Echo can build a test in three steps:

1. **Address.** Read the discovery document. Check the issuer and the endpoints. Skip this for GitHub.
2. **Client id and secret.** Send a made-up code to the token endpoint. The standard separates [`invalid_client` from `invalid_grant`](https://www.rfc-editor.org/rfc/rfc6749.html#section-5.2); GitHub uses [its own error names](https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/troubleshooting-oauth-app-access-token-request-errors). This is a hint, not proof: providers may answer differently.
3. **Trial sign-in.** Save the settings as a draft with its own id. The admin signs in through it, and Echo shows the email, groups and resulting role. Only this step proves the redirect address, permissions and claims.

The trial can use the same redirect address as the final provider, because the [state cookie](https://quarkus.io/guides/security-openid-connect-multitenancy#tenant-resolution-for-web-app) tells Quarkus which settings to use. The draft must not grant access or replace the admin's session.

Step 1 makes the server call an address typed by an admin. Limit it to HTTPS, with timeouts and short error messages. Companies with an internal Keycloak still need private addresses to work.

## Built in, or built by Echo

| Need | Built in | Echo builds it |
|---|---|---|
| Sign-in flow, token checks | Yes | Settings only |
| Google, GitHub, Microsoft presets | Yes | Company-specific Microsoft address |
| Keycloak, GitLab, any OIDC issuer | Yes, generic | Form fields and help texts |
| Several providers at once | Yes | List of active providers for the login page |
| Change without restart | Hook only | Storage, caching, change detection, admin screens |
| Protection of stored client secrets | [Hook for external secret stores](https://quarkus.io/guides/security-oidc-code-flow-authentication) | Encryption in the database; never show a secret again |
| GitHub verified email | No | Call to `/user/emails` |
| Provider from email domain | No | Domain table, endpoint, checks after sign-in |
| Reading groups from tokens | Yes, one place per provider | GitHub teams; Microsoft lists above 200 |
| Groups to viewer, editor, admin | Hook only | Mapping table and role code |
| Users, invitations, first admin | No | All of it |
| Session cookie, renewal | Yes | Durations; 401 and 499 handling in Angular |
| Logout | Yes | Endpoint and button |
| CSRF protection | Yes, off until enabled | Choice and settings |
| Provider test | No | All of it |
| Emergency password sign-in | [Form login](https://quarkus.io/guides/security-authentication-mechanisms#form-auth), with [users in a database](https://quarkus.io/guides/security-jpa) | Screen, rate limits, recovery |

## Consequences for Echo

These are options for the owner, not decisions.

**A. Who talks to the providers?**

1. *Echo directly, with Quarkus.* Nothing else to install, and it matches the designed admin page. Echo builds the right-hand column above.
2. *A Keycloak shipped with Echo.* Keycloak already offers [email-first sign-in by domain](https://www.keycloak.org/docs/latest/server_admin/) and handles many providers. But each company must run and update a second server, and the admin page would duplicate Keycloak's.

Recommendation: option 1. Companies that already have Keycloak connect it as a normal OIDC provider.

**B. Where do roles come from?**

1. *Only Echo's database.* Simple, and changes apply at once.
2. *Echo's database, with optional group rules per provider.* More work, and less manual upkeep for large companies.
3. *Only provider groups.* Does not work well with Google or GitHub.

Recommendation: build 1 so that 2 can be added. In every case, drop the roles that Quarkus copies from the provider.

**C. CSRF.** Recommendation: the origin check plus `SameSite=Lax`, with Angular and the API on the same address. Consider also requiring a custom header on browser calls. Let the render API accept only its own credentials, never the session cookie.

**D. Quarkus version.** 4.0 has the `iss` check, but short support. 3.40 LTS is maintained until September 2027. Recommendation: decide when building starts, and use one redirect address per provider either way.

**E. Data model.** Identify a person by provider plus stable key, not by email. Keep the email as an attribute.

**F. Recovery.** If the only provider breaks, nobody can sign in to repair it. Echo needs one way in that does not depend on a provider. This belongs to [issue 14](https://github.com/mattia33011/echo/issues/14).

## Open points

**Not verified**

- Nothing was run. A small test project should confirm the *(source)* points, above all: secret change, failed replacement, disabling a provider, and 401 versus 499.
- No real sign-in was made with any provider, so exact claims and error answers come from documentation.
- How Google Workspace groups can be read through a separate Google API.
- Whether GitHub organizations that restrict third-party apps hide their teams from Echo.
- Whether every provider answers a made-up code in a way that proves the secret is right.
- GitHub Enterprise Server. The preset uses fixed github.com addresses; GitHub warns that the discovery document [contains incorrect information](https://docs.github.com/en/apps/github-authentication-discovery-endpoints) there.

**For the owner**

- Is GitHub sign-in for company members only? If so, by verified email domain, by organization, or by invitation?
- How long should a session last, and how quickly must a removed person lose access?
- Should logout end only the Echo session, or the provider's session too?
- Will some companies run several copies of Echo?
