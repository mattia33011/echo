# What Echo can know about how mail clients render a message

Research for [issue 6](https://github.com/mattia33011/echo/issues/6). Sources checked on 2026-12-24.

## Short answer

- **Use two sources.** [Can I email](https://www.caniemail.com) covers all three clients and is MIT-licensed, so Echo may bundle it. Google's own [Gmail CSS page](https://developers.google.com/workspace/gmail/design/css), updated in November 2026, is more precise for Gmail.
- **Gmail** can be simulated well: Google documents what it removes. Its dark colours and exact clipping size are not documented.
- **Apple Mail** can be simulated closely in a WebKit browser, less exactly in others.
- **Classic Outlook** cannot be simulated faithfully: it uses Word's engine, not a browser's. Echo can show an approximation and warnings.
- Classic Outlook stays relevant: Microsoft now promises support until at least 2035.
- **Real screenshots** exist only as paid outside services. An optional connection using each company's own account is technically possible; the terms need checking.
- "Clean" can only mean "no known problem found", never "looks right everywhere".

## 1. Data sets of supported HTML and CSS

### Can I email

| Question | Finding |
|---|---|
| License | MIT, for the whole repository. Copies must keep the copyright and license notice. ([LICENSE](https://github.com/hteumeuleu/caniemail/blob/master/LICENSE)) |
| Format | One JSON file, about 657 KB, at [`/api/data.json`](https://www.caniemail.com/api/data.json). No key was needed, and it was served with `access-control-allow-origin: *`. No published uptime or stability promise was found. |
| Coverage | 308 features: 215 CSS, 77 HTML, 14 image formats, 2 other. Almost all have a result for Gmail (web, iOS, Android), Apple Mail (macOS, iOS) and Outlook for Windows. (Counted in the [JSON](https://www.caniemail.com/api/data.json).) |
| Values | `y` yes, `n` no, `a` partial, `u` untested, plus numbered notes in prose. ([contributing guide](https://github.com/hteumeuleu/caniemail/blob/master/CONTRIBUTING.md)) |
| Upkeep | Alive: last data change on 2026-09-16 ([commits](https://github.com/hteumeuleu/caniemail/commits/master)). Tests and updates are manual, and the author says keeping content current takes more and more time ([sixth birthday post](https://github.com/hteumeuleu/caniemail/blob/master/_posts/2025-09-09-sixth-birthday.md)). |

Limits, counted in the same JSON:

- **Many results are old.** Only 46 of 308 features have a `last_test_date` in 2024 or later. For Gmail on the web, 194 of 308 latest results date from 2019 to 2021.
- **Outlook for Windows** results mostly stop at version 2019 (242 of 308). 55 stop at 2021 and 7 at 2024.
- **Apple Mail on macOS** results often stop at version 12.4 (112) or 13 (52).
- **"Partial" needs a human reading.** The condition is in a prose note. For example, [padding](https://www.caniemail.com/features/css-padding/) in Outlook works only on table cells. Echo must turn the notes it cares about into rules by hand.
- **"Yes" is per feature, not per layout.** [`display:flex`](https://www.caniemail.com/features/css-display-flex/) is "yes" for Gmail on the web, but Google says Gmail removes `flex`, `justify-content`, `align-items` and `gap` ([Google](https://developers.google.com/workspace/gmail/design/css)). A flex layout can therefore still break.

There is also an MIT-licensed npm package, [`caniemail`](https://www.npmjs.com/package/caniemail), which is a separate project. It was not evaluated.

### Google's Gmail page

[CSS support in HTML emails](https://developers.google.com/workspace/gmail/design/css) lists every CSS property and media query that Gmail keeps. It was last updated on 2026-11-24. The text is under CC BY 4.0 and the code samples under Apache 2.0, so Echo may reuse the list with attribution. It is a web page, not a data file: Echo would copy the list by hand and check it for changes.

### Microsoft's Word page

[Word 2007 HTML and CSS Rendering Capabilities in Outlook 2007](https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2007/aa338201(v=office.12)) is the only full reference found. It covers Outlook 2007 and sits in Microsoft's archive of previous versions. It also contradicts itself: `display` is in both the supported and unsupported lists. Use it as background, not as data.

More current, but partial: [Dynamics 365 email rendering issues](https://learn.microsoft.com/en-us/troubleshoot/dynamics-365/customer-insights/journeys/email/email-troubleshoot-rendering), updated on 2026-10-22, describes current classic Outlook problems.

### Apple

No Apple list of supported HTML and CSS in Mail was found. Apple documents the dark mode behaviour (section 2). For the rest, Can I email is the source.

## 2. What a browser can reproduce

### Removed styles

**Gmail: yes, by applying Google's rules to the HTML before showing it.** All from [Google's page](https://developers.google.com/workspace/gmail/design/css):

- `<style>` counts only in `<head>`. The total limit is 16,384 characters: the block that passes it, and all later ones, are dropped.
- One CSS syntax error drops the whole block. Newer syntax such as `:is()`, or `(width >= 500px)` in a media query, counts as an error.
- `<link>`, `@import` and `@font-face` are removed.
- Properties outside the list are removed, for example `position`, `box-shadow`, `transform` and CSS variables. So are negative margins.
- Only the `:hover` pseudo-class is kept, and not on iOS.
- For **non-Google accounts in the Gmail mobile app**, all `<style>` blocks and media queries are removed; only inline styles remain. This is worth its own preview option.
- Replies and forwards also lose `<style>` blocks.

**Apple Mail:** little to remove. In Can I email, 288 of 308 features are "yes" on macOS and 283 on iOS ([JSON](https://www.caniemail.com/api/data.json)).

**Classic Outlook:** Echo can remove what is known to be unsupported, but the layout left over is still drawn by a browser, not by Word (section 3).

### Font fallback

**Partly.**

- Can I email reports web fonts as supported in Apple Mail and unsupported in Gmail. Classic Outlook ignores remote fonts, and versions 2007 to 2016 may fall back to Times New Roman instead of the next font in the list ([`@font-face`](https://www.caniemail.com/features/css-at-font-face/)).
- Echo can therefore remove web fonts and show the next font in the list. For Outlook it can show Times New Roman where that bug applies.
- The result depends on fonts installed on the **viewer's** computer, not the recipient's.
- Echo cannot fill the gap by shipping system fonts. Microsoft does not allow [Windows fonts to be hosted as web fonts](https://learn.microsoft.com/en-us/typography/fonts/font-faq). Apple's [San Francisco license](https://developer.apple.com/fonts/) forbids embedding the font in software or using it for website content.

### Dark mode

| Client | Documented behaviour | In a browser |
|---|---|---|
| Gmail on the web | The message stays on a light background by default. `prefers-color-scheme` is removed. ([Google](https://developers.google.com/workspace/gmail/design/css)) | Yes |
| Gmail apps | Light backgrounds are darkened and dark text lightened. Google Accounts can opt out with `<meta name="color-scheme" content="light only">`. ([Google](https://developers.google.com/workspace/gmail/design/css)) | The opt-out, yes. The colours, only a rough guess: no formula is published. |
| Apple Mail | Messages with remote images stay light unless they declare `color-scheme`. Then their own dark styles apply. Simple messages are darkened automatically. ([Apple, WWDC 2019](https://developer.apple.com/videos/play/wwdc2019/511/), [WebKit](https://webkit.org/blog/8840/dark-mode-support-in-webkit/)) The Mac user can also [turn dark message backgrounds off](https://support.apple.com/guide/mail/change-viewing-settings-cpmlprefview/mac). | Yes for messages with their own dark styles. Automatic darkening, only a rough guess. |
| Classic Outlook | The black theme gives the message window a dark background, and the user can switch it back. ([Microsoft](https://support.microsoft.com/en-us/outlook/mail/dark-mode-in-outlook)) `prefers-color-scheme` is not supported ([Can I email](https://www.caniemail.com/features/css-at-media-prefers-color-scheme/)). | No: how colours change is not documented. |

Apple's statements are from 2019. No newer Apple statement was found, so test them on a current Mac and iPhone.

### Clipping by size

- Google confirms that Gmail clips messages and advises keeping them compact, but **gives no number** ([Google](https://developers.google.com/workspace/gmail/design/css)).
- The usual figure of 102 KB is community knowledge. The [public investigation](https://github.com/hteumeuleu/email-bugs/issues/41) says nobody knows its origin and that results vary around 100 KB. It also links clipping to special characters, and a [10 KB message](https://github.com/hteumeuleu/email-bugs/issues/113) has been reported as clipped.
- "View entire message" drops `<style>` blocks and keeps only inline styles ([Google](https://developers.google.com/workspace/gmail/design/css)). Echo can simulate that view exactly as documented.
- Echo can measure the final HTML in bytes and warn. The size must be that of the **rendered** message with data, not the template. The company's sending system may add tracking links and pixels afterwards, so leave a margin.

## 3. What cannot be reproduced: classic Outlook

Microsoft confirms in 2026 that classic Outlook "uses a Word-based HTML processing engine". It [documents these effects](https://learn.microsoft.com/en-us/troubleshoot/dynamics-365/customer-insights/journeys/email/email-troubleshoot-rendering):

- Limited support for margins and padding.
- Larger line height than web clients; values such as `line-height: 1.5` are not supported.
- Thin white lines between sections.
- Tables that grow when an image or a long word is too wide.
- No CSS background images; they need VML, Microsoft's old drawing markup.

A browser has no Word layout engine, so spacing, line breaks and table widths will differ even after unsupported CSS is removed. This conclusion is ours, from the documented differences.

**Running real Word on a server is not a way out.** Microsoft [does not recommend or support](https://support.microsoft.com/en-us/visio/considerations-for-server-side-automation-of-office) unattended server automation of Office, and warns that its license does not cover serving users without their own Office license.

**How long it matters:**

- On 2026-12-16 Microsoft extended support for classic Outlook "from 2029 to at least 2035" and dropped the automatic switch planned for March 2027. The notice is MC1594989, read here through a [public mirror](https://mc.merill.net/message/MC1594989) because the original needs an admin login.
- Microsoft's [public page](https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/get-started/guide-product-availability), last updated on 2026-12-04, still says 2029. The notice says public pages will change from January 2027.
- New Outlook is different: it is [based on WebView2 and Outlook on the web](https://learn.microsoft.com/en-us/microsoft-365-apps/outlook/overview-new-outlook-windows), so it uses a browser engine. The design should always say "classic Outlook", never just "Outlook".

## 4. Services that take real screenshots

Prices in US dollars, on the vendors' pages on 2026-12-24.

| Service | Price model | API |
|---|---|---|
| [Mailgun Inspect](https://www.mailgun.com/pricing/inspect/), replacing [Email on Acid](https://www.emailonacid.com/pricing/) since June 2026 | $99 a month for 1,000 previews, $199 for 2,000, then $0.15 each. | Included in all plans |
| [Litmus](https://www.litmus.com/pricing) | No public price: the pricing address leads to a contact form. | [Case by case](https://docs.litmus.com/), on request |
| [Mailosaur](https://mailosaur.com/pricing) | Email preview plan from $75 a month, billed yearly, with 250 to 2,000 previews a month. | [Yes](https://mailosaur.com/docs/email-previews/automate-previews), including a Java example; not in the free trial |
| [Courier](https://www.courier.com/platform/email-preview) | From $25 a month for 200 previews. | On every plan, according to the vendor |

One screenshot in one client normally counts as one preview. Checking three clients in light and dark mode would use six, so 1,000 previews are about 166 checks.

**Could a self-hosted Echo use them?**

- **Technically yes:** the Echo server calls the service with a key that the company enters. [Mailosaur's client list](https://mailosaur.com/docs/email-previews/supported-clients) includes Gmail, Apple Mail and classic Outlook 2021.
- **Terms:** Mailosaur's [terms](https://mailosaur.com/legal/terms-of-service) limit use to the customer's internal business and forbid making the service available to third parties. A company using its own account inside its own Echo seems to fit; one shared Echo account for everyone does not. This is a reading, not legal advice.
- **Privacy:** the message leaves the company. Send sample data only, and make the feature opt-in.
- **Public sandbox:** not suitable. It would expose a paid account to anonymous visitors.

## 5. Per client: real, simulated or warning only

- **Real:** Echo can state it as a fact, from the HTML and documented rules.
- **Simulated:** Echo can show it, labelled as an approximation.
- **Warning only:** Echo can point at the risk but not show the result.

### Gmail

| Aspect | Level |
|---|---|
| Removed CSS, `<style>` limit, syntax errors | Real, by Google's rules |
| Non-Google account in the mobile app (inline styles only) | Real for the removed CSS; simulated for the look |
| "View entire message" without `<style>` | Real for the removed CSS; simulated for the look |
| General layout | Simulated |
| Font fallback | Simulated; depends on the viewer's fonts |
| Dark mode on the web | Simulated: light message |
| Dark mode in the apps | Warning only, or a rough simulation clearly labelled |
| Clipping | Warning only; the size is real, the threshold is not official |

### Apple Mail

| Aspect | Level |
|---|---|
| General layout, web fonts | Simulated; closest in Safari or another WebKit browser |
| Dark mode with the message's own dark styles | Simulated |
| Missing `color-scheme` declaration | Real |
| Automatic darkening of simple messages | Warning only |
| System fonts | Simulated; right only on an Apple device |

### Classic Outlook

| Aspect | Level |
|---|---|
| Use of unsupported HTML and CSS | Real as a finding, though the data mostly covers versions up to 2019 |
| Missing background images, square corners, no web fonts | Simulated |
| Padding, margins, widths | Rough simulation plus warning |
| Line height, white lines, table growth, line breaks | Warning only |
| VML drawings | Warning only: Echo can detect them, but current browsers do not draw them |
| Dark mode | Warning only |

## 6. Consequences for Echo

1. **Label the previews.** Gmail and Apple Mail: "simulated". Classic Outlook: "approximate", with its warnings next to it.
2. **Bundle the data** at build time with its license notice, and show its date. Installations then work without internet access, and an upstream change cannot alter results unnoticed.
3. **Write a small rule set.** Google's list for Gmail, Can I email for the rest, and hand-written rules for the "partial" notes that matter. Where the sources disagree on Gmail, Google wins.
4. **Check the rendered message**, not only the template: size and content depend on the data. The stage 1 sandbox has no real rendering, so its result is provisional.
5. **Everything except screenshots can run in the browser**, so the sandbox can have the checks.

### Options for the owner

**A. What do "clean", "to check" and "blocked" mean?**

| Option | Effect |
|---|---|
| A1. Any unsupported feature blocks | Too strict: rounded corners alone would block a message because of Outlook. |
| **A2. Block only on documented, serious failures (recommended)** | *Blocked*: for example, Gmail drops the styles because of a syntax error or the 16,384 limit. *To check*: unsupported features, size near 100 KB, classic Outlook risks. *Clean*: no known problem found. |
| A3. Never block | Simplest, but the design's third state disappears. |

Either way, "blocked" needs a definition: does it stop saving, exporting or the API, or only show a mark?

**B. How is Apple Mail shown?**

| Option | Effect |
|---|---|
| **B1. The viewer's own browser (recommended first)** | No extra parts. Less exact outside Safari. |
| B2. A WebKit browser on the server, later | [Playwright](https://playwright.dev/java/docs/browsers) offers WebKit for Java and Linux. Closer to Apple Mail, but heavier to install, and still not Apple Mail itself. |

**C. Are real screenshots offered?**

| Option | Effect |
|---|---|
| C1. No | Simplest. Classic Outlook stays approximate. |
| **C2. Optional, with the company's own account, after stage 3 (recommended)** | The only real answer for Outlook. Keep the connection replaceable: vendors and prices are changing. |
| C3. Provided by Echo | Costs for the project, and likely conflicts with vendor terms. |

## 7. Open points and what was not verified

- **Gmail's clipping threshold** and how it counts bytes: no official source found.
- **Dark mode colour changes** in Gmail apps, Apple Mail and classic Outlook: no published formula.
- **Current Apple Mail dark mode:** the Apple sources are from 2019.
- **The 2035 date:** read on a mirror, not in Microsoft's admin center. Check the public page in January 2027.
- **Outlook 2021, 2024 and Microsoft 365:** most Can I email results stop at 2019. Whether newer versions behave the same was not verified.
- **Nothing was tested in real clients**, and no screenshot service was tried.
- **Vendor terms:** only Mailosaur's were read directly for this use. Mailgun's [terms](https://www.mailgun.com/legal/terms/) were seen only through an automated summary, which found an "internal use" limit and nothing on embedding. Litmus's were not read, and Courier's were only searched by keyword. Ask the chosen vendor in writing.
- **Mailgun and Email on Acid prices** were read through an automated page reader, because their sites refuse direct downloads.
- **Testi@**, another screenshot service, showed no readable price without its web app, so it is not in the table.
