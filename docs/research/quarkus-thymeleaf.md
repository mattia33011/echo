# Can Quarkus render Thymeleaf templates safely?

Research for [issue 4](https://github.com/mattia33011/echo/issues/4). State of the sources: 24 December 2026.

## Short answer

- **Rendering: yes.** There is no Quarkus extension for Thymeleaf. The plain library works in a Quarkus 4.0.2.1 application, in JVM mode without extra setup and in a native image with manual configuration.
- **Safe with untrusted templates: not out of the box.** Thymeleaf treats templates as application code and does not offer a sandbox. In our test, a default setup let a template read the Quarkus configuration.
- **It can be made much safer.** Thymeleaf lets Echo replace the part that evaluates `${...}`. After one correction, a small allowlist there blocked every code-access attempt we tried.
- **Resource exhaustion needs a separate control.** Neither Thymeleaf nor OGNL limits time or memory, so a hard limit has to come from a process that can be killed.
- **Syntax:** without Spring the language is OGNL, not SpEL. Today's templates work, except that `@{/reset}` needs a small link builder.
- **Editor feedback:** both modes, error positions and missing values can be reported, with gaps.

## How this was checked

Claims link to their source. Those marked **[tested]** come from a throwaway project, not kept in the repository: Quarkus 4.0.2.1, Thymeleaf 3.1.8.RELEASE, OGNL 3.4.18, GraalVM CE 25.0.5.1 on macOS arm64. It ran the same templates in JVM mode and as a native executable. Payloads were harmless: a constant, a static method, a made-up configuration value.

## Findings

### 1. Which integration exists

- **No extension.** The [Quarkus extension catalogue](https://code.quarkus.io/api/extensions) has 681 entries and none mentions Thymeleaf. A search of the [Quarkiverse organisation](https://github.com/quarkiverse) found no such repository either.
- **The plain library is maintained.** [3.1.8.RELEASE](https://github.com/thymeleaf/thymeleaf/releases/tag/thymeleaf-3.1.8.RELEASE) came out on 22 December 2026, the fifth release this year. Only the latest minor version is [generally supported](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/SECURITY.md#supported-versions).
- **It works with current Quarkus.** The [current stream](https://code.quarkus.io/api/streams) is 4.0 (4.0.2.1, Java 21 or 25). LTS streams are 3.40, 3.33 and 3.27. Only 4.0.2.1 was **[tested]**.
- **Integration is small:** one dependency (`org.thymeleaf:thymeleaf`) and one `TemplateEngine` created by the application. Quarkus does not manage its version, so Echo must track updates itself.
- **Qute is not a replacement.** It is the engine Quarkus ships, but it has [its own syntax](https://quarkus.io/guides/qute-reference) (`{item.name}`), so it cannot run Thymeleaf templates.

### 2. JVM mode and native image

**JVM mode** works with no extra configuration **[tested]**.

**Native image** works, but only after these steps, each found through a failure **[tested]**:

| Failure | Fix used |
| --- | --- |
| Build fails: Thymeleaf's optional Jackson 2 serializer cannot be loaded | Add `com.fasterxml.jackson.core:jackson-databind` and initialise `org.thymeleaf.standard.serializer` at run time |
| `#strings`, `#temporals`, `#lists`, `${s.count}` and methods on `String` fail at run time | Register those classes with [`@RegisterForReflection`](https://quarkus.io/guides/writing-native-applications-tips#registering-for-reflection) |
| Build then fails on a `Random` inside `StringUtils` | Initialise `org.thymeleaf.util.StringUtils` at run time |

- After that, every ordinary template gave the same output as in JVM mode. The executable was 53 MB and started in under 0.1 s, against about 0.5 s on the JVM (single runs, not a benchmark).
- The remaining differences were static access and classpath files, which fail in native mode because nothing registered them. That is a side effect, not a security control.
- The [GraalVM metadata repository](https://github.com/oracle/graalvm-reachability-metadata/tree/fb64d20ee41d3d31b8296c928423adddbf493d32/metadata/org.thymeleaf/thymeleaf) covers Thymeleaf up to 3.1.5, and [OGNL](https://github.com/oracle/graalvm-reachability-metadata/blob/fb64d20ee41d3d31b8296c928423adddbf493d32/metadata/ognl/ognl/index.json) only up to 3.3.4. Thymeleaf now [requires OGNL 3.4.x](https://www.thymeleaf.org/doc/tutorials/3.1/usingthymeleaf.html#variables). We did not use this metadata.

### 3. Expression language without Spring

Without Spring, `${...}` is [OGNL](https://www.thymeleaf.org/doc/tutorials/3.1/usingthymeleaf.html#variables); with Spring it is SpEL. The Thymeleaf syntax around it is shared.

**Today's syntax [tested]:** `${user.firstname}`, `[(...)]`, `[[...]]`, `th:each` and `th:if` work unchanged.

`@{/reset}` fails by default. The standard link builder [requires a web context](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/lib/thymeleaf/src/main/java/org/thymeleaf/linkbuilder/StandardLinkBuilder.java) for links that start with `/`. Overriding its `computeContextPath` method with a base URL fixed it. Messages need absolute links anyway.

**Differences**, same template and data on both engines **[tested]**, with Spring 6.2.1:

| Template | OGNL (Echo) | SpEL (Spring) |
| --- | --- | --- |
| `${user.nope}`, key missing in a map | empty | error |
| `${nope}` | empty | empty |
| `${nope.name}` | error | error |
| `${user?.firstname}` | works | works |
| `${user.nick ?: 'd'}`, operator inside the braces | error | works |
| `${user.nick} ?: 'd'`, operator outside | works | works |
| `${x == 'b'}`, **one-letter** text | **error** | works |
| `${items.![name]}`, `${items.?[price > 5]}` | error | works |
| `${items.{name}}`, `${items.{? #this.price > 5}}` | works | error |
| `${name matches 'A.*'}` | error | works |
| `${T(java.lang.Math).max(1,2)}` | error | works |
| `${@java.lang.Math@max(1,2)}` | works | error |
| `${items.size}` on a list | works | error |

- Utility objects such as `#strings`, `#lists`, `#numbers` and `#temporals` are [the same in both](https://www.thymeleaf.org/doc/tutorials/3.1/thymeleafspring.html). Spring beans (`${@bean}`) and form helpers have no equivalent.
- In both engines `${user.size}` returned the number of keys in the map. On OGNL it did so even when the data had `size = "XL"`. Data keys named `size` are a trap.
- The first row matters most: a template that renders in Echo can still fail in a company's Spring application.

### 4. What a hostile template can do

**Thymeleaf does not claim to be safe here.** Its [security policy](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/SECURITY.md) says:

- An attacker who can change templates is out of scope: "templates are part of the application's code".
- Its restrictions are "defense-in-depth, not a primary security boundary", and the class denylist is "not an exhaustive filter".

[OGNL's policy](https://github.com/orphan-oss/ognl/blob/8be2d2c0fe19d8666524080a19d78c835db517b3/SECURITY.md) likewise says that applications evaluating untrusted expressions must restrict access themselves.

**The record supports this.** The project published [19 advisories](https://github.com/thymeleaf/thymeleaf/security/advisories) in 2026, 14 of them affecting the core library. Several are bypasses of these restrictions, for example [CVE-2026-41901](https://github.com/thymeleaf/thymeleaf/security/advisories/GHSA-c9ph-gxww-7744), and [one specific to OGNL](https://github.com/thymeleaf/thymeleaf/security/advisories/GHSA-72mg-r9f7-3xq2) fixed on 22 December.

#### Code and secrets

Thymeleaf has a strict "restricted mode", but it covers [only some places](https://www.thymeleaf.org/doc/tutorials/3.1/usingthymeleaf.html#restricted-mode-contexts-in-which-it-applies): `th:utext`, `[(...)]`, TEXT mode, preprocessing and a few more. `th:text` and `[[...]]` in HTML are not covered.

Results on the JVM with default settings **[tested]**:

| Expression | `th:text` | `th:utext` and TEXT mode |
| --- | --- | --- |
| Static field or method of an application class | **runs** | blocked |
| `new` on an application class | **runs** | blocked |
| **Quarkus configuration value** through `ConfigProvider` | **returned** | blocked |
| `java.lang.System`, `java.lang.Runtime`, `java.io.File` | blocked | blocked |
| `Class.forName` | blocked | blocked |

The configuration case is the serious one: that is where a database password or a sign-in client secret would normally sit. The [denylist](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/lib/thymeleaf/src/main/java/org/thymeleaf/util/ExpressionUtils.java) names many Spring packages, but not `io.quarkus`, `io.vertx`, `io.smallrye` or `org.eclipse.microprofile`.

#### Files

`th:insert="~{name}"` asks the configured template resolvers for `name`. Thymeleaf ships resolvers for [files, URLs and the classpath](https://github.com/thymeleaf/thymeleaf/tree/thymeleaf-3.1.8.RELEASE/lib/thymeleaf/src/main/java/org/thymeleaf/templateresolver). **[tested]**:

- With a classpath resolver, a template printed `application.properties`.
- With only `StringTemplateResolver`, `~{file:///etc/hosts}` came out as that literal text.

#### Exhaustion

- OGNL [does not limit](https://github.com/orphan-oss/ognl/blob/8be2d2c0fe19d8666524080a19d78c835db517b3/SECURITY.md) "the time or memory an expression consumes". We found no time limit in Thymeleaf's core source.
- Small templates can grow fast **[tested, with small bounds]**: two nested loops over `#numbers.sequence(1,100)` gave 10,000 items; ten nested `th:with="x=${x} + ${x}"` turned 458 characters into 1,024 copies; a fragment can insert itself.
- We did not run an actual exhaustion attack.

#### Script in the output

A template can contain `<script>`, and `th:utext` prints data unescaped **[tested]**. This is normal for Thymeleaf, but the preview shows it in another user's browser.

#### Controls

| Control | Stops | Status |
| --- | --- | --- |
| Allowlist evaluator, set with [`StandardDialect.setVariableExpressionEvaluator`](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/lib/thymeleaf/src/main/java/org/thymeleaf/standard/StandardDialect.java) | Static access, `new`, method calls, `#ctx` | **[tested]**, including through `__...__` and `*{...}` |
| Only `StringTemplateResolver` | Reading files, URLs, classpath | **[tested]** |
| Data made only of maps, lists, text, numbers, booleans and dates | Reaching application objects | Design rule |
| A `Writer` that fails above a size | Large output | **[tested]**; does not stop work that prints nothing |
| Separate process or container with memory, CPU and time limits, no secrets and no network | Exhaustion, and damage from an unknown bypass | Not tested |
| Preview in a sandboxed `iframe` | Script in the output | Not tested |
| Fast Thymeleaf updates | Known bypasses | Process |

- The first version of our allowlist still allowed `${user.firstname.class.name}`. Rejecting the `class` property and computed property names closed that case. A real one needs its own hostile test suite.
- OGNL 3.4.18 has a similar hook, `NodeGuard`. Thymeleaf 3.1.8 does not use it.
- A timeout inside the application is not enough: Java has no safe way to kill a running thread. [`Thread.stop`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Thread.html#stop()) only throws an exception.

### 5. What the editor can be told

**HTML and TEXT modes** both work **[tested]**. The mode is set on the resolver. In TEXT mode, blocks use [`[# th:each="..."] ... [/]`](https://www.thymeleaf.org/doc/tutorials/3.1/usingthymeleaf.html#textual-syntax), and every expression runs in restricted mode.

**Error positions [tested]:** [`TemplateProcessingException`](https://github.com/thymeleaf/thymeleaf/blob/thymeleaf-3.1.8.RELEASE/lib/thymeleaf/src/main/java/org/thymeleaf/exceptions/TemplateProcessingException.java) has `getLine()` and `getCol()`.

- In HTML they point to the start of the attribute or inline expression, not to the mistake inside it.
- In TEXT mode the outer exception had no position. For blocked expressions the position was in the message of a cause, so Echo should search the whole chain. An unclosed `[# ...]` block and a syntax error inside `${...}` showed no position in the outer or root error.
- Rendering stops at the first error.
- HTML is not validated: an unclosed `<p>` passed, and the typo `th:txt` silently became a `txt` attribute. Echo needs its own checks for these.

**Missing values [tested]:** Thymeleaf prints nothing and reports nothing. The replacement evaluator can record each expression that returns `null`, with the line and column of the enclosing element. It cannot tell "missing" from "present but null" without also checking the data.

## Consequences for Echo

1. **Use the plain library**, and own its version. A new Thymeleaf release should reach installations quickly.
2. **Never use the default `TemplateEngine` for user templates.** Even an editor in a trusted company could read the server's secrets.
3. **The same evaluator serves safety and feedback:** it blocks, and it records missing values.
4. **Echo must define its supported syntax.** Templates used later in Spring applications should stay in the part common to OGNL and SpEL. This belongs in the editor help and in validation.
5. **Links need a base URL setting**, per installation or per render request.
6. **The public sandbox has no server rendering today**, so it is not exposed. If it ever renders on the server, anonymous visitors become template authors and process isolation becomes necessary.

### Options for running user templates

| Option | Gives | Costs |
| --- | --- | --- |
| **A. Trust the editors.** Default OGNL, latest version, string resolver only | Full Thymeleaf syntax | Any editor account can read secrets and stop the server |
| **B. Allowlist inside the application** | Blocks code and file access; missing values; simple to install | A heavy template can still stop the server; fewer expressions |
| **C. B plus a separate rendering process** with hard limits and no secrets | Also contains exhaustion and unknown bypasses | One more part to build, install and monitor |

**Recommendation:** C as the target, with B as the first step if rendering is first open only to signed-in editors. A does not fit, because Thymeleaf itself declines to protect this case.

**JVM or native:** start with JVM mode. Native works, but every newly allowed utility needs registration and a native test. It mainly helps if the renderer becomes a process started on demand.

## Open points

**For the owner**

- Which option, and whether editors count as trusted.
- Whether utilities such as `#strings`, `#numbers` and `#temporals` are allowed. Each allowed method needs a review; `#numbers.sequence`, for example, can create huge lists.
- Whether Echo should warn about OGNL-only syntax, or offer a "Spring compatible" check.

**Not verified**

- Native builds on Linux, in a container, or with Mandrel; Quarkus LTS streams.
- Process isolation, its latency and its memory use.
- Whether the allowlist is complete. It passed a handful of attempts, not a security review.
- Behaviour under many parallel renders.
- Fragments across templates, needed for [reusable components](https://github.com/mattia33011/echo/issues/1). They would need a resolver that serves only Echo's own templates.
