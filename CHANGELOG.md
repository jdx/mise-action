# Changelog

---

## [5.9.1](https://github.com/jdx/mise-action/compare/v5.9.0...v5.9.1) - 2027-01-02

### Fixed

- Drop OIDC request credentials before running tools ([#825](https://github.com/jdx/mise-action/pull/825))
- Update dependency packslip to v1.13.0 ([#823](https://github.com/jdx/mise-action/pull/823))
- Update dependency packslip to v1.12.2 ([#818](https://github.com/jdx/mise-action/pull/818))

## [5.9.0](https://github.com/jdx/mise-action/compare/v5.8.0..v5.9.0) - 2026-12-31

### 🚀 Features

- **(upgrade)** publish with a GitHub App without a private key (#814) by [@jdx](https://github.com/jdx) in [#814](https://github.com/jdx/mise-action/pull/814)
- install the mise that min_version in mise.toml asks for (#816) by [@jdx](https://github.com/jdx) in [#816](https://github.com/jdx/mise-action/pull/816)

### 🐛 Bug Fixes

- retry mise downloads that get an HTTP 403 (#811) by [@jdx](https://github.com/jdx) in [#811](https://github.com/jdx/mise-action/pull/811)
- keep names in a restored cache from turning off secret masking (#813) by [@jdx](https://github.com/jdx) in [#813](https://github.com/jdx/mise-action/pull/813)

### ⚙️ Miscellaneous Tasks

- **(release)** sign in to Claude without a stored API key (#815) by [@jdx](https://github.com/jdx) in [#815](https://github.com/jdx/mise-action/pull/815)

---
## [5.8.0](https://github.com/jdx/mise-action/compare/v5.7.1..v5.8.0) - 2026-12-28

### 🚀 Features

- **(upgrade)** redo pull requests with merge conflicts after a push (#807) by [@jdx](https://github.com/jdx) in [#807](https://github.com/jdx/mise-action/pull/807)
- **(upgrade)** let the app token write the dependency dashboard issue (#809) by [@jdx](https://github.com/jdx) in [#809](https://github.com/jdx/mise-action/pull/809)

---
## [5.7.1](https://github.com/jdx/mise-action/compare/v5.7.0..v5.7.1) - 2026-12-26

### 🐛 Bug Fixes

- **(upgrade)** give update tools a read token when another token publishes (#799) by [@jdx](https://github.com/jdx) in [#799](https://github.com/jdx/mise-action/pull/799)
- include install flags in the cache key and warn about uncached tools (#804) by [@jdx](https://github.com/jdx) in [#804](https://github.com/jdx/mise-action/pull/804)

### 📚 Documentation

- tell agents to end fix replies with a 👍 request (#796) by [@jdx](https://github.com/jdx) in [#796](https://github.com/jdx/mise-action/pull/796)

### ⚙️ Miscellaneous Tasks

- drop the MISE_CEILING_PATHS workaround from the OSS Scanner workflow (#794) by [@jdx](https://github.com/jdx) in [#794](https://github.com/jdx/mise-action/pull/794)
- let the OSS Scanner's cached run pass offline (#797) by [@jdx](https://github.com/jdx) in [#797](https://github.com/jdx/mise-action/pull/797)
- restore the release label when updating a release PR (#798) by [@jdx](https://github.com/jdx) in [#798](https://github.com/jdx/mise-action/pull/798)

---
## [5.7.0](https://github.com/jdx/mise-action/compare/v5.6.2..v5.7.0) - 2026-12-23

### 🚀 Features

- add an upgrade action for mise upgrade pull requests (#792) by [@jdx](https://github.com/jdx) in [#792](https://github.com/jdx/mise-action/pull/792)

### ⚙️ Miscellaneous Tasks

- replace jactionlint with arbitre (#787) by [@jdx](https://github.com/jdx) in [#787](https://github.com/jdx/mise-action/pull/787)
- use the hk arbitre builtin (#789) by [@jdx](https://github.com/jdx) in [#789](https://github.com/jdx/mise-action/pull/789)
- set minimum_release_age = "0s" for arbitre (#791) by [@jdx](https://github.com/jdx) in [#791](https://github.com/jdx/mise-action/pull/791)

---
## [5.6.2](https://github.com/jdx/mise-action/compare/v5.6.1..v5.6.2) - 2026-12-16

### 🐛 Bug Fixes

- stop the unsigned release index from choosing an unverified or outdated mise (#776) by [@jdx](https://github.com/jdx) in [#776](https://github.com/jdx/mise-action/pull/776)
- check the restored mise bin directory before trusting it (#781) by [@jdx](https://github.com/jdx) in [#781](https://github.com/jdx/mise-action/pull/781)
- verify the mise binary before installing it when sha256 is set (#777) by [@jdx](https://github.com/jdx) in [#777](https://github.com/jdx/mise-action/pull/777)
- limit the size and duration of curl and wget downloads (#780) by [@jdx](https://github.com/jdx) in [#780](https://github.com/jdx/mise-action/pull/780)
- verify packslips with an empty TUF cache and skip unsafe task cache paths (#778) by [@jdx](https://github.com/jdx) in [#778](https://github.com/jdx/mise-action/pull/778)
- mask and validate the exported mise environment before writing it (#779) by [@jdx](https://github.com/jdx) in [#779](https://github.com/jdx/mise-action/pull/779)

### ⚙️ Miscellaneous Tasks

- look the mise_env cache up again when the first restore misses (#782) by [@jdx](https://github.com/jdx) in [#782](https://github.com/jdx/mise-action/pull/782)

---
## [5.6.1](https://github.com/jdx/mise-action/compare/v5.6.0..v5.6.1) - 2026-12-14

### 🐛 Bug Fixes

- do not send the server token to github.com on GitHub Enterprise (#774) by [@jdx](https://github.com/jdx) in [#774](https://github.com/jdx/mise-action/pull/774)

---
## [5.6.0](https://github.com/jdx/mise-action/compare/v5.5.0..v5.6.0) - 2026-12-07

### 🚀 Features

- cache mise task artifacts with cache_tasks (#771) by [@jdx](https://github.com/jdx) in [#771](https://github.com/jdx/mise-action/pull/771)

---
## [5.5.0](https://github.com/jdx/mise-action/compare/v5.4.0..v5.5.0) - 2026-12-01

### 🚀 Features

- add min_version input to replace a cached mise older than a given release (#764) by [@jdx](https://github.com/jdx) in [#764](https://github.com/jdx/mise-action/pull/764)

### 📚 Documentation

- add SECURITY.md (#761) by [@jdx](https://github.com/jdx) in [#761](https://github.com/jdx/mise-action/pull/761)

### ⚙️ Miscellaneous Tasks

- add OSS Scanner build files (#758) by [@jdx](https://github.com/jdx) in [#758](https://github.com/jdx/mise-action/pull/758)
- run the action in the OSS Scanner image with jactionlint run (#760) by [@jdx](https://github.com/jdx) in [#760](https://github.com/jdx/mise-action/pull/760)
- load hk config from hk: modules and bump hk to 2.15.0 (#763) by [@jdx](https://github.com/jdx) in [#763](https://github.com/jdx/mise-action/pull/763)

---
## [5.4.0](https://github.com/jdx/mise-action/compare/v5.3.0..v5.4.0) - 2026-11-28

### 🚀 Features

- **(windows)** use the workspace drive for mise on hosted runners (#756) by [@jdx](https://github.com/jdx) in [#756](https://github.com/jdx/mise-action/pull/756)

### 🐛 Bug Fixes

- always run the verified mise binary (#753) by [@jdx](https://github.com/jdx) in [#753](https://github.com/jdx/mise-action/pull/753)

### ⚙️ Miscellaneous Tasks

- **(entire)** remove trail runners by [@jdx](https://github.com/jdx) in [bf055ba](https://github.com/jdx/mise-action/commit/bf055ba34eaa1103802de468d31eca5758b9a003)
- **(renovate)** ignore github-actions[bot] commits so Renovate keeps rebasing (#757) by [@jdx](https://github.com/jdx) in [#757](https://github.com/jdx/mise-action/pull/757)
- add GitHub Actions workflow lockfile by [@claude](https://github.com/claude) in [c01bfd3](https://github.com/jdx/mise-action/commit/c01bfd34ae6dbd79eca9dbbe092f76b226cc01be)

### New Contributors

* @claude made their first contribution
* @ made their first contribution

---
## [5.3.0](https://github.com/jdx/mise-action/compare/v5.2.10..v5.3.0) - 2026-11-21

### 🚀 Features

- add mise_env input that exports MISE_ENV to later steps (#745) by [@jdx](https://github.com/jdx) in [#745](https://github.com/jdx/mise-action/pull/745)

---
## [5.2.10](https://github.com/jdx/mise-action/compare/v5.2.9..v5.2.10) - 2026-11-18

### 🐛 Bug Fixes

- **(download)** keep curl's --write-out free of newlines (#744) by [@jdx](https://github.com/jdx) in [#744](https://github.com/jdx/mise-action/pull/744)

### ⚙️ Miscellaneous Tasks

- skip dependency and CI fixes when auto-merging release PRs (#741) by [@jdx](https://github.com/jdx) in [#741](https://github.com/jdx/mise-action/pull/741)

---
## [5.2.9](https://github.com/jdx/mise-action/compare/v5.2.8..v5.2.9) - 2026-11-15

### 🐛 Bug Fixes

- **(ci)** pass App client ID to aube-lock (#739) by [@jdx](https://github.com/jdx) in [#739](https://github.com/jdx/mise-action/pull/739)

---
## [5.2.8](https://github.com/jdx/mise-action/compare/v5.2.7..v5.2.8) - 2026-11-12

### 🐛 Bug Fixes

- **(windows)** install mise when MISE_DATA_DIR is on another drive (#732) by [@jdx](https://github.com/jdx) in [#732](https://github.com/jdx/mise-action/pull/732)

---
## [5.2.7](https://github.com/jdx/mise-action/compare/v5.2.6..v5.2.7) - 2026-11-06

### 🐛 Bug Fixes

- retry transient download failures with backoff and report the HTTP status (#722) by [@jdx](https://github.com/jdx) in [#722](https://github.com/jdx/mise-action/pull/722)

---
## [5.2.6](https://github.com/jdx/mise-action/compare/v5.2.5..v5.2.6) - 2026-11-02

### 🐛 Bug Fixes

- exit after run and post so a failed cache restore can't hang the step (#718) by [@jdx](https://github.com/jdx) in [#718](https://github.com/jdx/mise-action/pull/718)

---
## [5.2.5](https://github.com/jdx/mise-action/compare/v5.2.4..v5.2.5) - 2026-10-31

### 🔍 Other Changes

- bump versions (#710) by [@deining](https://github.com/deining) in [#710](https://github.com/jdx/mise-action/pull/710)

---
## [5.2.4](https://github.com/jdx/mise-action/compare/v5.2.3..v5.2.4) - 2026-10-27

### 🐛 Bug Fixes

- **(cache)** reuse signed checksums saved with a cached mise (#708) by [@jdx](https://github.com/jdx) in [#708](https://github.com/jdx/mise-action/pull/708)

---
## [5.2.3](https://github.com/jdx/mise-action/compare/v5.2.2..v5.2.3) - 2026-10-24

### 🐛 Bug Fixes

- **(cache)** hash mise config files without walking the workspace (#703) by [@jdx](https://github.com/jdx) in [#703](https://github.com/jdx/mise-action/pull/703)

---
## [5.2.2](https://github.com/jdx/mise-action/compare/v5.2.1..v5.2.2) - 2026-10-21

### 🐛 Bug Fixes

- hash conf.d config fragments in cache key (#698) by [@rileymichael](https://github.com/rileymichael) in [#698](https://github.com/jdx/mise-action/pull/698)

### New Contributors

* @rileymichael made their first contribution in [#698](https://github.com/jdx/mise-action/pull/698)

---
## [5.2.1](https://github.com/jdx/mise-action/compare/v5.2.0..v5.2.1) - 2026-10-19

### 🐛 Bug Fixes

- require the signed packslip for mise 2026.9.3 and later (#695) by [@jdx](https://github.com/jdx) in [#695](https://github.com/jdx/mise-action/pull/695)

---
## [5.2.0](https://github.com/jdx/mise-action/compare/v5.1.2..v5.2.0) - 2026-10-16

### 🚀 Features

- **(cache)** rebuild the cache every 30 days by default (#689) by [@jdx](https://github.com/jdx) in [#689](https://github.com/jdx/mise-action/pull/689)
- **(cache)** retry throttled cache restores and saves (#692) by [@jdx](https://github.com/jdx) in [#692](https://github.com/jdx/mise-action/pull/692)
- verify the mise binary against its signed packslip (#693) by [@jdx](https://github.com/jdx) in [#693](https://github.com/jdx/mise-action/pull/693)

### 🐛 Bug Fixes

- export the PATH entries mise reports with mise env --paths (#685) by [@jdx](https://github.com/jdx) in [#685](https://github.com/jdx/mise-action/pull/685)

### 🔍 Other Changes

- Use monorepo install when configured (#679) by [@zeitlinger](https://github.com/zeitlinger) in [#679](https://github.com/jdx/mise-action/pull/679)
- Change minimum age for auto-merging release PRs by [@jdx](https://github.com/jdx) in [b511e8d](https://github.com/jdx/mise-action/commit/b511e8dec14aeeaeeac996371d336fcc5d0a6bed)

### 📚 Documentation

- tell release workflows not to use the cache (#682) by [@jdx](https://github.com/jdx) in [#682](https://github.com/jdx/mise-action/pull/682)
- explain caching mise downloads instead of installs (#686) by [@zeitlinger](https://github.com/zeitlinger) in [#686](https://github.com/jdx/mise-action/pull/686)
- use resolved Windows downloads cache path (#690) by [@zeitlinger](https://github.com/zeitlinger) in [#690](https://github.com/jdx/mise-action/pull/690)

### ⚙️ Miscellaneous Tasks

- stop restoring caches in release jobs (#683) by [@jdx](https://github.com/jdx) in [#683](https://github.com/jdx/mise-action/pull/683)
- replace prettier with oxfmt (#694) by [@jdx](https://github.com/jdx) in [#694](https://github.com/jdx/mise-action/pull/694)

---
## [5.1.2](https://github.com/jdx/mise-action/compare/v5.1.1..v5.1.2) - 2026-10-12

### 🐛 Bug Fixes

- continue with the existing mise when auto-update cannot replace it (#665) by [@jdx](https://github.com/jdx) in [#665](https://github.com/jdx/mise-action/pull/665)
- export mise_dir as MISE_DATA_DIR so mise installs tools there (#672) by [@jdx](https://github.com/jdx) in [#672](https://github.com/jdx/mise-action/pull/672)

### 📚 Documentation

- explain MISE_ENABLE_TOOLS in GitHub Actions (#667) by [@zeitlinger](https://github.com/zeitlinger) in [#667](https://github.com/jdx/mise-action/pull/667)
- update the Rust cache section for mise 2026.9.2 (#670) by [@jdx](https://github.com/jdx) in [#670](https://github.com/jdx/mise-action/pull/670)

### ⚙️ Miscellaneous Tasks

- **(ci)** update pr-closer to v1.3.0 by [@jdx](https://github.com/jdx) in [076ebfb](https://github.com/jdx/mise-action/commit/076ebfb79b60ee1ddabb50019a55a03b1dbd1ec9)
- **(ci)** lint workflows with jactionlint (#673) by [@jdx](https://github.com/jdx) in [#673](https://github.com/jdx/mise-action/pull/673)
- **(ci)** switch to jactionlint v2 and drop zizmor (#674) by [@jdx](https://github.com/jdx) in [#674](https://github.com/jdx/mise-action/pull/674)
- update pr-closer policy by [@jdx](https://github.com/jdx) in [88f13e0](https://github.com/jdx/mise-action/commit/88f13e0475d8b553967dd3816a34b6dcd3344c35)
- fix the upload-artifact version comment (#671) by [@jdx](https://github.com/jdx) in [#671](https://github.com/jdx/mise-action/pull/671)

---
## [5.1.1](https://github.com/jdx/mise-action/compare/v5.1.0..v5.1.1) - 2026-10-04

### 🐛 Bug Fixes

- make GitHub token persistence opt-in (#658) by [@jdx](https://github.com/jdx) in [#658](https://github.com/jdx/mise-action/pull/658)

---
## [5.1.0](https://github.com/jdx/mise-action/compare/v5.0.1..v5.1.0) - 2026-10-04

### 🚀 Features

- output active tool versions (#655) by [@jdx](https://github.com/jdx) in [#655](https://github.com/jdx/mise-action/pull/655)
- add opt-in cache_save_post input (#649) by [@jdx](https://github.com/jdx) in [#649](https://github.com/jdx/mise-action/pull/649)
- add plugins input (#656) by [@jdx](https://github.com/jdx) in [#656](https://github.com/jdx/mise-action/pull/656)

### 🐛 Bug Fixes

- **(cache)** keep a cached mise instead of re-downloading when version is unset (#642) by [@jdx](https://github.com/jdx) in [#642](https://github.com/jdx/mise-action/pull/642)
- save cache after inexact cache restore (#646) by [@jdx](https://github.com/jdx) in [#646](https://github.com/jdx/mise-action/pull/646)
- extract mise zip with PowerShell instead of unzip on Windows (#650) by [@jdx](https://github.com/jdx) in [#650](https://github.com/jdx/mise-action/pull/650)
- cache mise binary for caches saved without a version record (#648) by [@jdx](https://github.com/jdx) in [#648](https://github.com/jdx/mise-action/pull/648)

### 📚 Documentation

- explain the Rust cache caveat and workarounds (#651) by [@jdx](https://github.com/jdx) in [#651](https://github.com/jdx/mise-action/pull/651)
- add matrix and external cache guides; warn on shadowed mise_toml (#654) by [@jdx](https://github.com/jdx) in [#654](https://github.com/jdx/mise-action/pull/654)

### ⚙️ Miscellaneous Tasks

- add TypeScript 7 alongside TypeScript 6 (#639) by [@jdx](https://github.com/jdx) in [#639](https://github.com/jdx/mise-action/pull/639)
- make the final job depend on every test job (#643) by [@jdx](https://github.com/jdx) in [#643](https://github.com/jdx/mise-action/pull/643)
- roll every check up into the final job (#645) by [@jdx](https://github.com/jdx) in [#645](https://github.com/jdx/mise-action/pull/645)
- remove unneeded @types/handlebars dependency (#647) by [@jdx](https://github.com/jdx) in [#647](https://github.com/jdx/mise-action/pull/647)

---
## [5.0.1](https://github.com/jdx/mise-action/compare/v5.0.0..v5.0.1) - 2026-09-30

### 🐛 Bug Fixes

- verify cached mise before execution (#637) by [@jdx](https://github.com/jdx) in [#637](https://github.com/jdx/mise-action/pull/637)

---
## [5.0.0](https://github.com/jdx/mise-action/compare/v4.3.0..v5.0.0) - 2026-09-28

### 🚀 Features

- **breaking** default minimum release age to 24 hours (#632) by [@jdx](https://github.com/jdx) in [279d505](https://github.com/jdx/mise-action/commit/279d5058bda2d067bb8ae4ee4662aced8e496382)

### 🐛 Bug Fixes

- fix: authenticate mise self-update to avoid GitHub API rate limits (#619) by [@hegde5](https://github.com/hegde5) in [#619](https://github.com/jdx/mise-action/pull/619)

### ⚙️ Miscellaneous Tasks

- **(entire)** store checkpoints in a private repository by [@jdx](https://github.com/jdx) in [15b2b0f](https://github.com/jdx/mise-action/commit/15b2b0f0ffa0e8844885e126bde40b70921eb370)
- **(entire)** commit codex session hooks by [@jdx](https://github.com/jdx) in [b0eb15f](https://github.com/jdx/mise-action/commit/b0eb15f90170a6222c19c94844cc4eda232738cb)
- **(entire)** commit claude session hooks by [@jdx](https://github.com/jdx) in [6ac0f83](https://github.com/jdx/mise-action/commit/6ac0f83023a6be3397e0b7e6882530dd095bcea5)
- **(entire)** restore lower-cost trail findings by [@jdx](https://github.com/jdx) in [aa79241](https://github.com/jdx/mise-action/commit/aa792413b7229c1e010f817293d81eeb4a14581a)
- remove entire and codex agent hooks by [@jdx](https://github.com/jdx) in [07f40cf](https://github.com/jdx/mise-action/commit/07f40cfcc0594453c27b9bdf0960aad84425b024)
- add entire trail runners (#624) by [@jdx](https://github.com/jdx) in [#624](https://github.com/jdx/mise-action/pull/624)
- remove Entire trail runners (#630) by [@jdx](https://github.com/jdx) in [#630](https://github.com/jdx/mise-action/pull/630)
- float jdx tools and aube on latest without a release-age delay (#631) by [@jdx](https://github.com/jdx) in [#631](https://github.com/jdx/mise-action/pull/631)

### New Contributors

* @hegde5 made their first contribution in [#619](https://github.com/jdx/mise-action/pull/619)

---
## [4.3.0](https://github.com/jdx/mise-action/compare/v4.2.5..v4.3.0) - 2026-08-25

### 🚀 Features

- add minimum release age for mise (#604) by [@jdx](https://github.com/jdx) in [#604](https://github.com/jdx/mise-action/pull/604)

---
## [4.2.5](https://github.com/jdx/mise-action/compare/v4.2.4..v4.2.5) - 2026-08-13

### 🐛 Bug Fixes

- retry mise downloads after transient failures (#597) by [@jdx](https://github.com/jdx) in [#597](https://github.com/jdx/mise-action/pull/597)

---
## [4.2.4](https://github.com/jdx/mise-action/compare/v4.2.3..v4.2.4) - 2026-08-01

### 🐛 Bug Fixes

- locking support detection with force-colored output (#580) by [@scop](https://github.com/scop) in [#580](https://github.com/jdx/mise-action/pull/580)

---
## [4.2.3](https://github.com/jdx/mise-action/compare/v4.2.2..v4.2.3) - 2026-07-24

### 🐛 Bug Fixes

- export mise path entries to subsequent steps (#575) by [@jdx](https://github.com/jdx) in [#575](https://github.com/jdx/mise-action/pull/575)

---
## [4.2.2](https://github.com/jdx/mise-action/compare/v4.2.1..v4.2.2) - 2026-07-24

### 🐛 Bug Fixes

- **(release-plz)** exit when git-cliff produces no version bump (#566) by [@jdx](https://github.com/jdx) in [#566](https://github.com/jdx/mise-action/pull/566)
- ensure `tar` supports Zstd (#569) by [@JackMyers001](https://github.com/JackMyers001) in [#569](https://github.com/jdx/mise-action/pull/569)

### 📚 Documentation

- update default value of `cache_key_prefix` (#570) by [@muzimuzhi](https://github.com/muzimuzhi) in [#570](https://github.com/jdx/mise-action/pull/570)

### New Contributors

* @muzimuzhi made their first contribution in [#570](https://github.com/jdx/mise-action/pull/570)
* @JackMyers001 made their first contribution in [#569](https://github.com/jdx/mise-action/pull/569)

---
## [4.2.1](https://github.com/jdx/mise-action/compare/v4.2.0..v4.2.1) - 2026-07-16

### 🐛 Bug Fixes

- verify mise downloads with signed checksums (#548) by [@jdx](https://github.com/jdx) in [#548](https://github.com/jdx/mise-action/pull/548)
- exclude PATH from environment export (#556) by [@jdx](https://github.com/jdx) in [#556](https://github.com/jdx/mise-action/pull/556)

### 🔍 Other Changes

- Enable Entire for Codex (#529) by [@jdx](https://github.com/jdx) in [#529](https://github.com/jdx/mise-action/pull/529)

### ⚙️ Miscellaneous Tasks

- **(ci)** automate weekly releases (#557) by [@jdx](https://github.com/jdx) in [#557](https://github.com/jdx/mise-action/pull/557)
- **(release)** skip ai reviews for release prs (#549) by [@jdx](https://github.com/jdx) in [#549](https://github.com/jdx/mise-action/pull/549)

---
## [4.2.0](https://github.com/jdx/mise-action/compare/v4.1.0..v4.2.0) - 2026-06-17

### 🚀 Features

- support bootstrap mode (#522) by [@jdx](https://github.com/jdx) in [#522](https://github.com/jdx/mise-action/pull/522)

### 🐛 Bug Fixes

- fall back to wget when curl is unavailable (#521) by [@risu729](https://github.com/risu729) in [#521](https://github.com/jdx/mise-action/pull/521)

### 📚 Documentation

- link rust cache issue (#496) by [@risu729](https://github.com/risu729) in [#496](https://github.com/jdx/mise-action/pull/496)

### ⚙️ Miscellaneous Tasks

- **(ci)** fix zizmor version comments (#506) by [@jdx](https://github.com/jdx) in [#506](https://github.com/jdx/mise-action/pull/506)
- **(ci)** use pr-closer action (#505) by [@jdx](https://github.com/jdx) in [#505](https://github.com/jdx/mise-action/pull/505)

---
## [4.1.0](https://github.com/jdx/mise-action/compare/v4.0.1..v4.1.0) - 2026-06-04

### 🚀 Features

- add wings_enabled input (mise-wings cache integration) (#454) by [@jdx](https://github.com/jdx) in [#454](https://github.com/jdx/mise-action/pull/454)
- lock install when mise.lock is present (#495) by [@zeitlinger](https://github.com/zeitlinger) in [#495](https://github.com/jdx/mise-action/pull/495)

### 🐛 Bug Fixes

- **(ci)** add gh auth setup-git to release-plz.sh (#473) by [@jdx](https://github.com/jdx) in [#473](https://github.com/jdx/mise-action/pull/473)
- **(ci)** pin codeql-action with exact version comment (#481) by [@jdx](https://github.com/jdx) in [#481](https://github.com/jdx/mise-action/pull/481)
- **(ci)** resolve zizmor findings (#503) by [@jdx](https://github.com/jdx) in [#503](https://github.com/jdx/mise-action/pull/503)
- include runner image in cache key to prevent cross-provider collisions (#456) by [@jdx](https://github.com/jdx) in [#456](https://github.com/jdx/mise-action/pull/456)
- install mise-shim.exe on Windows (#476) by [@risu729](https://github.com/risu729) in [#476](https://github.com/jdx/mise-action/pull/476)

### ⚙️ Miscellaneous Tasks

- **(ci)** use !cancelled() instead of always() for final job (#460) by [@jdx](https://github.com/jdx) in [#460](https://github.com/jdx/mise-action/pull/460)
- **(ci)** remove autofix.ci workflow (#470) by [@jdx](https://github.com/jdx) in [#470](https://github.com/jdx/mise-action/pull/470)
- **(ci)** add zizmor workflow for github actions security analysis (#471) by [@jdx](https://github.com/jdx) in [#471](https://github.com/jdx/mise-action/pull/471)
- **(ci)** close failing or conflicted PRs sooner (#480) by [@jdx](https://github.com/jdx) in [#480](https://github.com/jdx/mise-action/pull/480)
- add communique to enhance release notes (#411) by [@jdx](https://github.com/jdx) in [#411](https://github.com/jdx/mise-action/pull/411)
- migrate from ncc (CJS) to rollup (ESM) (#436) by [@jdx](https://github.com/jdx) in [#436](https://github.com/jdx/mise-action/pull/436)
- add final job to aggregate build-test results (#438) by [@jdx](https://github.com/jdx) in [#438](https://github.com/jdx/mise-action/pull/438)
- migrate package manager from npm/pnpm/bun to aube (#455) by [@jdx](https://github.com/jdx) in [#455](https://github.com/jdx/mise-action/pull/455)
- remove pull_request_target workflow (#469) by [@jdx](https://github.com/jdx) in [#469](https://github.com/jdx/mise-action/pull/469)
- update aube tool version (#501) by [@jdx](https://github.com/jdx) in [#501](https://github.com/jdx/mise-action/pull/501)

---
## [4.0.1](https://github.com/jdx/mise-action/compare/v4.0.0..v4.0.1) - 2026-03-22

### 🐛 Bug Fixes

- run npm install in pre-commit hook before build (#410) by [@jdx](https://github.com/jdx) in [#410](https://github.com/jdx/mise-action/pull/410)

### 🚜 Refactor

- extract getCwd() helper to deduplicate working directory resolution (#403) by [@altendky](https://github.com/altendky) in [#403](https://github.com/jdx/mise-action/pull/403)

### 📚 Documentation

- bump versions listed im README.md (#407) by [@deining](https://github.com/deining) in [#407](https://github.com/jdx/mise-action/pull/407)
- bump more versions listed in README.md (#408) by [@deining](https://github.com/deining) in [#408](https://github.com/jdx/mise-action/pull/408)

### ⚙️ Miscellaneous Tasks

- add workflow to auto-close stale PRs (#409) by [@jdx](https://github.com/jdx) in [#409](https://github.com/jdx/mise-action/pull/409)

### New Contributors

* @deining made their first contribution in [#408](https://github.com/jdx/mise-action/pull/408)

---
## [4.0.0](https://github.com/jdx/mise-action/compare/v3.6.3..v4.0.0) - 2026-03-13

### 🚀 Features

- **breaking** Update Node.js version from 20 to 24 (#395) by [@tumerorkun](https://github.com/tumerorkun) in [#395](https://github.com/jdx/mise-action/pull/395)

### New Contributors

* @tumerorkun made their first contribution in [#395](https://github.com/jdx/mise-action/pull/395)

---
## [3.6.3](https://github.com/jdx/mise-action/compare/v3.6.2..v3.6.3) - 2026-03-06

### 🐛 Bug Fixes

- pass cwd to all exec calls in exportMiseEnv() (#390) by [@andrewthauer](https://github.com/andrewthauer) in [#390](https://github.com/jdx/mise-action/pull/390)

### New Contributors

* @andrewthauer made their first contribution in [#390](https://github.com/jdx/mise-action/pull/390)

---
## [3.6.2](https://github.com/jdx/mise-action/compare/v3.6.1..v3.6.2) - 2026-03-02

### 🐛 Bug Fixes

- move file_hash to end of cache key template to prevent prefix matching (#384) by [@altendky](https://github.com/altendky) in [#384](https://github.com/jdx/mise-action/pull/384)

### New Contributors

* @altendky made their first contribution in [#384](https://github.com/jdx/mise-action/pull/384)

---
## [3.6.1](https://github.com/jdx/mise-action/compare/v3.6.0..v3.6.1) - 2026-01-20

### 🔍 Other Changes

- Revert "fix(cache): isolate cache keys per working_directory in monorepos" (#364) by [@jdx](https://github.com/jdx) in [#364](https://github.com/jdx/mise-action/pull/364)

---
## [3.6.0](https://github.com/jdx/mise-action/compare/v3.5.1..v3.6.0) - 2026-01-18

### 🚀 Features

- add option to disable shims in PATH (#340) by [@jdx](https://github.com/jdx) in [#340](https://github.com/jdx/mise-action/pull/340)

### 🐛 Bug Fixes

- **(cache)** isolate cache keys per working_directory in monorepos (#360) by [@chadxz](https://github.com/chadxz) in [#360](https://github.com/jdx/mise-action/pull/360)
- use mise_dir input when specified (#339) by [@jdx](https://github.com/jdx) in [#339](https://github.com/jdx/mise-action/pull/339)
- pass environment variables to mise commands (#341) by [@jdx](https://github.com/jdx) in [#341](https://github.com/jdx/mise-action/pull/341)
- make mise self-update output visible in logs (#355) by [@nikobockerman](https://github.com/nikobockerman) in [#355](https://github.com/jdx/mise-action/pull/355)

### 📚 Documentation

- fix description for `mise_toml` input (#351) by [@quad](https://github.com/quad) in [#351](https://github.com/jdx/mise-action/pull/351)

### New Contributors

* @chadxz made their first contribution in [#360](https://github.com/jdx/mise-action/pull/360)
* @nikobockerman made their first contribution in [#355](https://github.com/jdx/mise-action/pull/355)
* @quad made their first contribution in [#351](https://github.com/jdx/mise-action/pull/351)

---
## [3.5.1](https://github.com/jdx/mise-action/compare/v3.5.0..v3.5.1) - 2025-11-24

### 🔍 Other Changes

- Revert "feat(action): moved save cache to post step" (#329) by [@jdx](https://github.com/jdx) in [#329](https://github.com/jdx/mise-action/pull/329)

---
## [3.5.0](https://github.com/jdx/mise-action/compare/v3.4.1..v3.5.0) - 2025-11-21

### 🚀 Features

- **(action)** moved save cache to post step (#321) by [@aamkye](https://github.com/aamkye) in [#321](https://github.com/jdx/mise-action/pull/321)

### New Contributors

* @aamkye made their first contribution in [#321](https://github.com/jdx/mise-action/pull/321)

---
## [3.4.1](https://github.com/jdx/mise-action/compare/v3.4.0..v3.4.1) - 2025-11-13

### 🐛 Bug Fixes

- avoid github token downstream issue (#317) by [@acesyde](https://github.com/acesyde) in [#317](https://github.com/jdx/mise-action/pull/317)

### New Contributors

* @acesyde made their first contribution in [#317](https://github.com/jdx/mise-action/pull/317)

---
## [3.4.0](https://github.com/jdx/mise-action/compare/v3.3.1..v3.4.0) - 2025-10-31

### 🚀 Features

- use autofix.ci to auto-update dist/ on all PRs by [@jdx](https://github.com/jdx) in [16e9fd5](https://github.com/jdx/mise-action/commit/16e9fd5251189c3d389adb836f243575c134d680)
- use autofix.ci to auto-update dist/ on all PRs (#308) by [@jdx](https://github.com/jdx) in [#308](https://github.com/jdx/mise-action/pull/308)

### 🐛 Bug Fixes

- add missing `await` to `core.group` calls (#305) by [@smorimoto](https://github.com/smorimoto) in [#305](https://github.com/jdx/mise-action/pull/305)
- auto-update dist folder in Renovate PRs via GitHub Actions (#306) by [@jdx](https://github.com/jdx) in [#306](https://github.com/jdx/mise-action/pull/306)
- configure Renovate to ignore github-actions[bot] commits by [@jdx](https://github.com/jdx) in [993e7d0](https://github.com/jdx/mise-action/commit/993e7d0bb6f3422ef833a702b90e2a44909ec651)
- run auto-update-dist workflow on all PRs by [@jdx](https://github.com/jdx) in [6d0fd75](https://github.com/jdx/mise-action/commit/6d0fd75ed51124702e37bfcf6e977da73f64b4e1)

### 📚 Documentation

- update to v3 in README (#290) by [@pdecat](https://github.com/pdecat) in [#290](https://github.com/jdx/mise-action/pull/290)

### ⚙️ Miscellaneous Tasks

- upgrade all workflows to Node 24 by [@jdx](https://github.com/jdx) in [c7b5f37](https://github.com/jdx/mise-action/commit/c7b5f37cadd1a385188a023510a966efa5eed247)
- remove unused workflow by [@jdx](https://github.com/jdx) in [aecb23d](https://github.com/jdx/mise-action/commit/aecb23d92f0e50768578578f309255414a23561d)

### New Contributors

* @smorimoto made their first contribution in [#305](https://github.com/jdx/mise-action/pull/305)
* @pdecat made their first contribution in [#290](https://github.com/jdx/mise-action/pull/290)

---
## [3.3.1](https://github.com/jdx/mise-action/compare/v3.3.0..v3.3.1) - 2025-10-06

### 🐛 Bug Fixes

- trim "v" prefix on update (#287) by [@zeitlinger](https://github.com/zeitlinger) in [#287](https://github.com/jdx/mise-action/pull/287)

---
## [3.3.0](https://github.com/jdx/mise-action/compare/v3.2.0..v3.3.0) - 2025-10-03

### 🚀 Features

- use self-update to modify version if mise is already installed (#277) by [@ImpSy](https://github.com/ImpSy) in [#277](https://github.com/jdx/mise-action/pull/277)

### 🐛 Bug Fixes

- **(cache)** replace `,` in `MISE_ENV` with `-` (#278) by [@risu729](https://github.com/risu729) in [#278](https://github.com/jdx/mise-action/pull/278)
- correct Renovate allowedPostUpgradeCommands configuration by [@jdx](https://github.com/jdx) in [4313941](https://github.com/jdx/mise-action/commit/43139419dcaeb99e24c487d646766d014d0957a2)

### ⚙️ Miscellaneous Tasks

- **(config)** migrate renovate config (#263) by [@renovate[bot]](https://github.com/renovate[bot]) in [#263](https://github.com/jdx/mise-action/pull/263)
- updated deps by [@jdx](https://github.com/jdx) in [5795893](https://github.com/jdx/mise-action/commit/5795893acedc0f2044498a21005c38f12dd5d8d3)

### New Contributors

* @mise-en-dev made their first contribution in [#284](https://github.com/jdx/mise-action/pull/284)
* @ImpSy made their first contribution in [#277](https://github.com/jdx/mise-action/pull/277)

---
## [3.2.0](https://github.com/jdx/mise-action/compare/v3.1.0..v3.2.0) - 2025-08-22

### 🚀 Features

- add environment variable support to cache key templates (#250) by [@pepicrft](https://github.com/pepicrft) in [#250](https://github.com/jdx/mise-action/pull/250)

### 🐛 Bug Fixes

- redact secret values from env (#252) by [@jdx](https://github.com/jdx) in [#252](https://github.com/jdx/mise-action/pull/252)

---
## [3.1.0](https://github.com/jdx/mise-action/compare/v3.0.2..v3.1.0) - 2025-08-19

### 🚀 Features

- add configurable cache key with template variable support (#246) by [@pepicrft](https://github.com/pepicrft) in [#246](https://github.com/jdx/mise-action/pull/246)

---
## [3.0.2](https://github.com/jdx/mise-action/compare/v3.0.1..v3.0.2) - 2025-08-18

### ⚙️ Miscellaneous Tasks

- remove duplicate release-plz logic by [@jdx](https://github.com/jdx) in [7081572](https://github.com/jdx/mise-action/commit/70815728fdd7d32bad0deb6b33576cf791f1dafa)

---
## [3.0.1](https://github.com/jdx/mise-action/compare/v3.0.0..v3.0.1) - 2025-08-18

### 📚 Documentation

- add CLAUDE.md by [@jdx](https://github.com/jdx) in [729161f](https://github.com/jdx/mise-action/commit/729161fe32f196174ff956fbe3ce8743567cb9e1)
- hide release entries in CHANGELOG by [@jdx](https://github.com/jdx) in [96680f6](https://github.com/jdx/mise-action/commit/96680f666f91bbcb5b4d76ff2ac0f465bb941dd0)

### ⚙️ Miscellaneous Tasks

- fix release-plz by [@jdx](https://github.com/jdx) in [3600b64](https://github.com/jdx/mise-action/commit/3600b6410713f6187847c1eb2bde38315e844484)
- updated deps (#244) by [@jdx](https://github.com/jdx) in [#244](https://github.com/jdx/mise-action/pull/244)

---
## [3.0.0](https://github.com/jdx/mise-action/compare/v2.4.4..v3.0.0) - 2025-08-18

### 🚀 Features

- **breaking** export env vars from mise.toml (#241) by [@maelp](https://github.com/maelp) in [#241](https://github.com/jdx/mise-action/pull/241)

### New Contributors

* @maelp made their first contribution in [#241](https://github.com/jdx/mise-action/pull/241)

---
## [2.4.4](https://github.com/jdx/mise-action/compare/v2.4.3..v2.4.4) - 2025-07-27

### 🐛 Bug Fixes

- v2 release tag automation by [@jdx](https://github.com/jdx) in [07fb524](https://github.com/jdx/mise-action/commit/07fb524adc338a756d6ff7fa7a33f0e27bdc4d2d)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [0de6d11](https://github.com/jdx/mise-action/commit/0de6d11b95678b220019adc7929e4d9752b59355)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [75121b9](https://github.com/jdx/mise-action/commit/75121b9a3f21cd3b497f047d71a77d59099ff6b3)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [583fe7b](https://github.com/jdx/mise-action/commit/583fe7be9d688739c95cc32249344e9796f4eebe)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [7fa2a26](https://github.com/jdx/mise-action/commit/7fa2a26c1e3cf1b20bbf42f2d293912e90e71177)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [cf44a56](https://github.com/jdx/mise-action/commit/cf44a563b9a45de221b77d23cbc5621dc7e6b377)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [a35d5fc](https://github.com/jdx/mise-action/commit/a35d5fc6817dcb018e9e7a6613664fde7f5d4aaf)
- v2 release tag automation by [@jdx](https://github.com/jdx) in [c37c932](https://github.com/jdx/mise-action/commit/c37c93293d6b742fc901e1406b8f764f6fb19dac)

### ⚙️ Miscellaneous Tasks

- add release workflow by [@jdx](https://github.com/jdx) in [eccbf00](https://github.com/jdx/mise-action/commit/eccbf00da17ac7d1d18017ead61bc54a442f3a38)
- skip release script if no changes by [@jdx](https://github.com/jdx) in [eba59a9](https://github.com/jdx/mise-action/commit/eba59a9eefc99963516a3ff8be4c372c656f0215)

---
## [2.4.3](https://github.com/jdx/mise-action/compare/v2.4.2..v2.4.3) - 2025-07-27

### 🐛 Bug Fixes

- v2 release tag automation by [@jdx](https://github.com/jdx) in [5c24f96](https://github.com/jdx/mise-action/commit/5c24f96c0ff8577151a76e76344591427bcf28c5)

---
## [2.4.2](https://github.com/jdx/mise-action/compare/v2.4.0..v2.4.2) - 2025-07-24

### 🚀 Features

- allow fetching binary from mise.jdx.dev (#227) by [@jdx](https://github.com/jdx) in [#227](https://github.com/jdx/mise-action/pull/227)

### 🔍 Other Changes

- Fix flag passed to `mise reshim` (#208) by [@andrewdriggs](https://github.com/andrewdriggs) in [#208](https://github.com/jdx/mise-action/pull/208)

### ⚙️ Miscellaneous Tasks

- add semantic-pr-lint (#220) by [@jdx](https://github.com/jdx) in [#220](https://github.com/jdx/mise-action/pull/220)
- added release-plz by [@jdx](https://github.com/jdx) in [bd8ba20](https://github.com/jdx/mise-action/commit/bd8ba20c5611a6ebc508d3c263444c97c5483bd1)
- get postversion to work by [@jdx](https://github.com/jdx) in [954e13d](https://github.com/jdx/mise-action/commit/954e13db3e9329a8373a5d6cfa3718f7bc607149)
- set release token by [@jdx](https://github.com/jdx) in [6d3ca74](https://github.com/jdx/mise-action/commit/6d3ca74ece306fcd7f501bd95086deaf8d0c3552)
- use new release-plz token by [@jdx](https://github.com/jdx) in [1c87378](https://github.com/jdx/mise-action/commit/1c87378f400e5957e22607e2c938eac904a3e233)
- fix check-dist by [@jdx](https://github.com/jdx) in [4dfd63f](https://github.com/jdx/mise-action/commit/4dfd63f0279a3418b93cbbfc4bc132ace1da2481)
- add git add and git status commands to release script by [@jdx](https://github.com/jdx) in [0c56699](https://github.com/jdx/mise-action/commit/0c56699aa697e50cf8d17b7c07976b7c1e550c23)
- update changelog extraction in release script to skip the section break line by [@jdx](https://github.com/jdx) in [714aa25](https://github.com/jdx/mise-action/commit/714aa2569b8097f175d58290710a86eefe2098d0)

### New Contributors

* @github-actions[bot] made their first contribution in [#221](https://github.com/jdx/mise-action/pull/221)

---
## [2.4.0](https://github.com/jdx/mise-action/compare/v2.3.1..v2.4.0) - 2025-07-12

### 🔍 Other Changes

- support checksum (#218) by [@zeitlinger](https://github.com/zeitlinger) in [#218](https://github.com/jdx/mise-action/pull/218)

### ⚙️ Miscellaneous Tasks

- updated deps (#219) by [@jdx](https://github.com/jdx) in [#219](https://github.com/jdx/mise-action/pull/219)

---
## [2.3.1](https://github.com/jdx/mise-action/compare/v2.3.0..v2.3.1) - 2025-06-25

### 🔍 Other Changes

- Revert "add all MISE_ env vars to cache key (#197)" by [@jdx](https://github.com/jdx) in [233d283](https://github.com/jdx/mise-action/commit/233d283dd63662f6e6072a0de98feba374d69616)

---
## [2.3.0](https://github.com/jdx/mise-action/compare/v2.2.3..v2.3.0) - 2025-06-25

### 🚀 Features

- pass github token for mise calls (#205) by [@matemoln](https://github.com/matemoln) in [#205](https://github.com/jdx/mise-action/pull/205)

### 🔍 Other Changes

- Add `reshim` flag to reshim after setup (#202) by [@andrewdriggs](https://github.com/andrewdriggs) in [#202](https://github.com/jdx/mise-action/pull/202)
- add all MISE_ env vars to cache key (#197) by [@zeitlinger](https://github.com/zeitlinger) in [#197](https://github.com/jdx/mise-action/pull/197)

### ⚙️ Miscellaneous Tasks

- node-24 by [@jdx](https://github.com/jdx) in [ec352a8](https://github.com/jdx/mise-action/commit/ec352a89164842ea9cc8b6f67d1829660d9f1f78)
- update deps (#203) by [@jdx](https://github.com/jdx) in [#203](https://github.com/jdx/mise-action/pull/203)
- updated deps by [@jdx](https://github.com/jdx) in [7e5e321](https://github.com/jdx/mise-action/commit/7e5e321e56397b1b54f112ae65ce0c8f1d5dd8ca)

### New Contributors

* @matemoln made their first contribution in [#205](https://github.com/jdx/mise-action/pull/205)
* @zeitlinger made their first contribution in [#197](https://github.com/jdx/mise-action/pull/197)
* @andrewdriggs made their first contribution in [#202](https://github.com/jdx/mise-action/pull/202)

---
## [2.2.3](https://github.com/jdx/mise-action/compare/v2.2.2..v2.2.3) - 2025-05-27

### 🔍 Other Changes

- Add MISE_ENV to cache key if set (#196) by [@prashantv](https://github.com/prashantv) in [#196](https://github.com/jdx/mise-action/pull/196)

### New Contributors

* @prashantv made their first contribution in [#196](https://github.com/jdx/mise-action/pull/196)

---
## [2.2.2](https://github.com/jdx/mise-action/compare/v2.2.1..v2.2.2) - 2025-05-12

### 🔍 Other Changes

- Fix alpine container installation (#189) by [@vic1707](https://github.com/vic1707) in [#189](https://github.com/jdx/mise-action/pull/189)

### 📚 Documentation

- hide version commits in CHANGELOG by [@jdx](https://github.com/jdx) in [570a9c6](https://github.com/jdx/mise-action/commit/570a9c6467a0d2735b79d8a719a75229adc179e6)
- hide version commits in CHANGELOG by [@jdx](https://github.com/jdx) in [d20b46e](https://github.com/jdx/mise-action/commit/d20b46e041ee9e28e7b67d713f4df93a72358b54)

### ⚙️ Miscellaneous Tasks

- updated deps by [@jdx](https://github.com/jdx) in [69bf3f1](https://github.com/jdx/mise-action/commit/69bf3f1a1ff387ad74d841595f9c5f9e4d8816be)

### New Contributors

* @vic1707 made their first contribution in [#189](https://github.com/jdx/mise-action/pull/189)

---
## [2.2.1](https://github.com/jdx/mise-action/compare/v2.2.0..v2.2.1) - 2025-04-23

### 🐛 Bug Fixes

- show message when saving cache by [@jdx](https://github.com/jdx) in [4a07a7c](https://github.com/jdx/mise-action/commit/4a07a7ced07f3f5ba2bcafcfe1954eef43fda3c0)

---
## [2.2.0](https://github.com/jdx/mise-action/compare/v2.1.11..v2.2.0) - 2025-04-23

### 🚀 Features

- run mise ls (#163) by [@scop](https://github.com/scop) in [#163](https://github.com/jdx/mise-action/pull/163)

### 🐛 Bug Fixes

- save cache when build fails by [@jdx](https://github.com/jdx) in [81d53cf](https://github.com/jdx/mise-action/commit/81d53cf96809b887a4903446d5466da5e25ffe37)

### 📚 Documentation

- restore estranged comment for tool_versions (#164) by [@mfilej](https://github.com/mfilej) in [#164](https://github.com/jdx/mise-action/pull/164)

### ⚙️ Miscellaneous Tasks

- updated deps by [@jdx](https://github.com/jdx) in [ff329b7](https://github.com/jdx/mise-action/commit/ff329b72aca0adb59abbbf545f488bac2a11bda9)
- renovate by [@jdx](https://github.com/jdx) in [83232dd](https://github.com/jdx/mise-action/commit/83232dd5706c1ad3d58a22ac8b0e9852c80eb748)

### New Contributors

* @mfilej made their first contribution in [#164](https://github.com/jdx/mise-action/pull/164)
* @scop made their first contribution in [#163](https://github.com/jdx/mise-action/pull/163)

---
## [2.1.11](https://github.com/jdx/mise-action/compare/v2.1.10..v2.1.11) - 2024-12-30

### 🐛 Bug Fixes

- use tar.gz if zstd is not available (#159) by [@jdx](https://github.com/jdx) in [#159](https://github.com/jdx/mise-action/pull/159)

---
## [2.1.10](https://github.com/jdx/mise-action/compare/v2.1.9..v2.1.10) - 2024-12-23

### ⚙️ Miscellaneous Tasks

- use github releases (#154) by [@jdx](https://github.com/jdx) in [#154](https://github.com/jdx/mise-action/pull/154)

---
## [2.1.9](https://github.com/jdx/mise-action/compare/v2.1.8..v2.1.9) - 2024-12-23

### 🚀 Features

- fetch tarball with zst compression (#153) by [@jdx](https://github.com/jdx) in [#153](https://github.com/jdx/mise-action/pull/153)

### ⚙️ Miscellaneous Tasks

- loosen node version by [@jdx](https://github.com/jdx) in [5f7b5f7](https://github.com/jdx/mise-action/commit/5f7b5f779deed7c1cf8a300d07d84f8524941f6e)

---
## [2.1.8](https://github.com/jdx/mise-action/compare/v2.1.7..v2.1.8) - 2024-12-13

### ⚙️ Miscellaneous Tasks

- updated deps by [@jdx](https://github.com/jdx) in [52c535f](https://github.com/jdx/mise-action/commit/52c535ffc8ef0cdf90fd762af1e5e85ebb6933e3)
- updated deps by [@jdx](https://github.com/jdx) in [3601336](https://github.com/jdx/mise-action/commit/3601336acb5ec1d3b05fcf483769cdbebd8197bf)

---
## [2.1.7](https://github.com/jdx/mise-action/compare/v2.1.6..v2.1.7) - 2024-11-18

### 🐛 Bug Fixes

- fix cache_save option (#144) by [@risu729](https://github.com/risu729) in [#144](https://github.com/jdx/mise-action/pull/144)

### ⚙️ Miscellaneous Tasks

- updated deps by [@jdx](https://github.com/jdx) in [6c29640](https://github.com/jdx/mise-action/commit/6c296408362b673546bb400d2ab09f8aabf439b8)
- added pre-commit task by [@jdx](https://github.com/jdx) in [793f8df](https://github.com/jdx/mise-action/commit/793f8df48436e9c0f72668b834ee7847dfdea74b)

---
## [2.1.6](https://github.com/jdx/mise-action/compare/v2.1.5..v2.1.6) - 2024-11-06

### 🐛 Bug Fixes

- use correct glob format for cache key file hash (#139) by [@Syquel](https://github.com/Syquel) in [#139](https://github.com/jdx/mise-action/pull/139)

### New Contributors

* @Syquel made their first contribution in [#139](https://github.com/jdx/mise-action/pull/139)

---
## [2.1.5](https://github.com/jdx/mise-action/compare/v2.1.4..v2.1.5) - 2024-11-04

### 🐛 Bug Fixes

- overwrite MISE_LOG_LEVEL when in debug mode (#138) by [@xremming](https://github.com/xremming) in [#138](https://github.com/jdx/mise-action/pull/138)
- use lockfile for cache key by [@jdx](https://github.com/jdx) in [57eda1a](https://github.com/jdx/mise-action/commit/57eda1a45f7d845430bae3b1767b84cf842802c9)

### 📚 Documentation

- updated README by [@jdx](https://github.com/jdx) in [12823cc](https://github.com/jdx/mise-action/commit/12823cc980f4f0814006dfbc26812972f3029d2a)

### ⚙️ Miscellaneous Tasks

- update deps by [@jdx](https://github.com/jdx) in [239a5da](https://github.com/jdx/mise-action/commit/239a5da37ca9a5534f590a6f92901c199714391f)

---
## [2.1.4](https://github.com/jdx/mise-action/compare/v2.1.3..v2.1.4) - 2024-10-28

### ⚙️ Miscellaneous Tasks

- fetch mise compressed by [@jdx](https://github.com/jdx) in [c20c9eb](https://github.com/jdx/mise-action/commit/c20c9ebb8b821ea3a64ef94f4144321702665fc4)
- fetch mise compressed by [@jdx](https://github.com/jdx) in [86b003e](https://github.com/jdx/mise-action/commit/86b003e69f7ac106f303afe7cf016b87641704d0)
- npm update by [@jdx](https://github.com/jdx) in [534e1f8](https://github.com/jdx/mise-action/commit/534e1f8448d3180fb23336b416d07e78ee67b9b7)

---
## [2.1.3](https://github.com/jdx/mise-action/compare/v2.1.2..v2.1.3) - 2024-10-26

### 🐛 Bug Fixes

- add `install_args` hash to cache key (#136) by [@risu729](https://github.com/risu729) in [#136](https://github.com/jdx/mise-action/pull/136)

---
## [2.1.2](https://github.com/jdx/mise-action/compare/v2.1.1..v2.1.2) - 2024-10-25

### 🚀 Features

- use debug logging when in debug mode (#128) (#129) by [@xremming](https://github.com/xremming) in [#129](https://github.com/jdx/mise-action/pull/129)

### 🐛 Bug Fixes

- cache_save boolean bug (#135) by [@jdx](https://github.com/jdx) in [#135](https://github.com/jdx/mise-action/pull/135)
- renovate artifact updates by [@jdx](https://github.com/jdx) in [e3088a5](https://github.com/jdx/mise-action/commit/e3088a551cec0996df9a8c8865dd72bde3ce9db0)

### New Contributors

* @xremming made their first contribution in [#129](https://github.com/jdx/mise-action/pull/129)

---
## [2.1.1](https://github.com/jdx/mise-action/compare/v2.1.0..v2.1.1) - 2024-10-24

### 🐛 Bug Fixes

- cache mise bin (#134) by [@jdx](https://github.com/jdx) in [#134](https://github.com/jdx/mise-action/pull/134)

### ⚙️ Miscellaneous Tasks

- migrate away from deprecated git-cliff syntax by [@jdx](https://github.com/jdx) in [9395297](https://github.com/jdx/mise-action/commit/9395297141532d18a614dde9f37875907cf2b5a6)

---
## [2.1.0](https://github.com/jdx/mise-action/compare/v2.0.6..v2.1.0) - 2024-09-25

### 🚀 Features

- support windows (#122) by [@jdx](https://github.com/jdx) in [#122](https://github.com/jdx/mise-action/pull/122)

### 🔍 Other Changes

- Update README.md to refer to v2 consistently (#96) by [@ericmatthys](https://github.com/ericmatthys) in [#96](https://github.com/jdx/mise-action/pull/96)

### ⚙️ Miscellaneous Tasks

- automatically rebuild with renovate by [@jdx](https://github.com/jdx) in [227736a](https://github.com/jdx/mise-action/commit/227736a40e984c2e42a85e7a6510cc7e6224e340)
- automatically rebuild with renovate by [@jdx](https://github.com/jdx) in [4400109](https://github.com/jdx/mise-action/commit/4400109e6e725bab3c202b84a14b7610d222c43a)
- husky deprecation by [@jdx](https://github.com/jdx) in [da1c427](https://github.com/jdx/mise-action/commit/da1c427f6eede946da99ca50d5b5e2cdb7803a27)
- eslint@9 by [@jdx](https://github.com/jdx) in [b0dcf03](https://github.com/jdx/mise-action/commit/b0dcf03524c2969a1045920604661c79fa02e881)

### New Contributors

* @ericmatthys made their first contribution in [#96](https://github.com/jdx/mise-action/pull/96)

---
## [2.0.6](https://github.com/jdx/mise-action/compare/v2.0.5..v2.0.6) - 2024-06-01

### 🚀 Features

- added config filenames to hashFiles (#86) by [@risu729](https://github.com/risu729) in [#86](https://github.com/jdx/mise-action/pull/86)

### ⚙️ Miscellaneous Tasks

- rebuild by [@jdx](https://github.com/jdx) in [d0dc8c8](https://github.com/jdx/mise-action/commit/d0dc8c81e39f1b4571ed0668cd7fa6be57534ad2)

### New Contributors

* @risu729 made their first contribution in [#86](https://github.com/jdx/mise-action/pull/86)

---
## [2.0.5](https://github.com/jdx/mise-action/compare/v2.0.4..v2.0.5) - 2024-06-01

### 🚀 Features

- added log level config by [@jdx](https://github.com/jdx) in [b42d5a2](https://github.com/jdx/mise-action/commit/b42d5a2f42c60b8fcda7dbb04e14982328412af8)
- allow passing args to install (#87) by [@jdx](https://github.com/jdx) in [#87](https://github.com/jdx/mise-action/pull/87)

### 🐛 Bug Fixes

- fix: rename "install_dir" config to "working_directory" by [@jdx](https://github.com/jdx) in [4541e25](https://github.com/jdx/mise-action/commit/4541e25ef8810d37ad00a583c84cc582701049c0)
- deprecated install_dir by [@jdx](https://github.com/jdx) in [2e6a26b](https://github.com/jdx/mise-action/commit/2e6a26bb550e828ee46768dd1507028b4e2b8702)

### 📚 Documentation

- changelog by [@jdx](https://github.com/jdx) in [f8de9e3](https://github.com/jdx/mise-action/commit/f8de9e38d34fe5aee1b8430c404c6f9a08379f90)
- updated CHANGELOG.md by [@jdx](https://github.com/jdx) in [0e1d477](https://github.com/jdx/mise-action/commit/0e1d477af13b406bb837581f7d9ae8df5283427c)

### ⚙️ Miscellaneous Tasks

- updated CHANGELOG by [@jdx](https://github.com/jdx) in [1f3aa7e](https://github.com/jdx/mise-action/commit/1f3aa7e01037d3be488c9ebd643d8fb3e1692bc3)

---
## [2.0.4](https://github.com/jdx/mise-action/compare/v2.0.3..v2.0.4) - 2024-04-13

### ⚙️ Miscellaneous Tasks

- **(eslint)** updated eslint@8 by [@jdx](https://github.com/jdx) in [0f558f8](https://github.com/jdx/mise-action/commit/0f558f87e146e155e5bd79c9f134bc09e95090a5)

---
## [2.0.3](https://github.com/jdx/mise-action/compare/v2.0.2..v2.0.3) - 2024-03-30

### 🔍 Other Changes

- recompile by [@jdx](https://github.com/jdx) in [5173b58](https://github.com/jdx/mise-action/commit/5173b58ce80d4fcb06718136d9549d8180441a91)
- npm update by [@jdx](https://github.com/jdx) in [e1f00a0](https://github.com/jdx/mise-action/commit/e1f00a0bf8dfe2cc7167344fde559956e187e92a)

### 📚 Documentation

- added git-cliff (#62) by [@jdx](https://github.com/jdx) in [#62](https://github.com/jdx/mise-action/pull/62)

### ⚙️ Miscellaneous Tasks

- npm update (#61) by [@jdx](https://github.com/jdx) in [#61](https://github.com/jdx/mise-action/pull/61)
- fix version script by [@jdx](https://github.com/jdx) in [736f8d9](https://github.com/jdx/mise-action/commit/736f8d9429367170ef64bbdd0b593f640cf1f55d)

---
## [2.0.2](https://github.com/jdx/mise-action/compare/v2.0.1..v2.0.2) - 2024-01-13

### 🐛 Bug Fixes

- fixed version script by [@jdx](https://github.com/jdx) in [cd1dce8](https://github.com/jdx/mise-action/commit/cd1dce8b8d4a85b2332238dce2e7be4af9875fca)

### 🔍 Other Changes

- **(deps-dev)** bump @typescript-eslint/parser from 6.16.0 to 6.17.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d03717d](https://github.com/jdx/mise-action/commit/d03717df898e8a7d87aea28e7168eedf23d49633)
- Merge pull request #3 from jdx/dependabot/npm_and_yarn/typescript-eslint/parser-6.17.0 by [@jdx](https://github.com/jdx) in [#3](https://github.com/jdx/mise-action/pull/3)
- Merge pull request #5 from jdx/renovate/typescript-eslint-monorepo by [@jdx](https://github.com/jdx) in [#5](https://github.com/jdx/mise-action/pull/5)
- Update README.md by [@jdx](https://github.com/jdx) in [c76d578](https://github.com/jdx/mise-action/commit/c76d578a0bc4229da86ed44dbe5c17663943624e)
- npm up by [@jdx](https://github.com/jdx) in [a0783ef](https://github.com/jdx/mise-action/commit/a0783efaf9b8b656cec80bfff4b1f99de82d3891)
- renovate by [@jdx](https://github.com/jdx) in [de3aaa2](https://github.com/jdx/mise-action/commit/de3aaa27f722fc0897c0124299aa87aedb5fa90e)
- added more config filenames to cache key by [@jdx](https://github.com/jdx) in [5424b1f](https://github.com/jdx/mise-action/commit/5424b1f50b5bd5e9c7f2cfe5d56c523694e2ab9b)
- mise task by [@jdx](https://github.com/jdx) in [c80fa4f](https://github.com/jdx/mise-action/commit/c80fa4f4ef8ad8389663596a388f9f57cba1f9cf)
- mise task by [@jdx](https://github.com/jdx) in [5e6031b](https://github.com/jdx/mise-action/commit/5e6031b380e8dc1e2a1c60f53fd15233762a5056)

### 🧪 Testing

- test against actual mise version by [@jdx](https://github.com/jdx) in [fcc88c7](https://github.com/jdx/mise-action/commit/fcc88c78a467d149833acc23ce05f6a83767ac77)

---
## [2.0.1](https://github.com/jdx/mise-action/compare/v2.0.0..v2.0.1) - 2024-01-04

### 🔍 Other Changes

- **(deps-dev)** bump @typescript-eslint/eslint-plugin by [@dependabot[bot]](https://github.com/dependabot[bot]) in [439c3c6](https://github.com/jdx/mise-action/commit/439c3c660088b09105870a23e33d1ae549250557)
- Merge pull request #2 from jdx/dependabot/npm_and_yarn/typescript-eslint/eslint-plugin-6.17.0 by [@jdx](https://github.com/jdx) in [#2](https://github.com/jdx/mise-action/pull/2)
- remove dependabot by [@jdx](https://github.com/jdx) in [a1a7a37](https://github.com/jdx/mise-action/commit/a1a7a3754501cc8ce7668c6e1bef0d5d29e94d36)
- npm update by [@jdx](https://github.com/jdx) in [5f39af9](https://github.com/jdx/mise-action/commit/5f39af9fe65adde21286731b4c5e462c3b008ac9)

---
## [2.0.0](https://github.com/jdx/mise-action/compare/v1.3.2..v2.0.0) - 2024-01-02

### 🐛 Bug Fixes

- fixed cache-save by [@jdx](https://github.com/jdx) in [691e684](https://github.com/jdx/mise-action/commit/691e684984939740113c1a3ae421e8a58f5b33cb)

### 🔍 Other Changes

- **(deps-dev)** bump eslint-plugin-prettier from 5.0.1 to 5.1.2 (#221) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [696df7b](https://github.com/jdx/mise-action/commit/696df7b0257a48f2da7a0b144682a742c2a839e2)
- **(deps-dev)** bump @typescript-eslint/parser from 6.14.0 to 6.15.0 (#222) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [fff241a](https://github.com/jdx/mise-action/commit/fff241aa80774fb79c0c0a7222696cd06519087d)
- **(deps-dev)** bump prettier-eslint from 16.1.2 to 16.2.0 (#223) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [1f1658e](https://github.com/jdx/mise-action/commit/1f1658e385488ab043447a12ca340f4b27eadcd3)
- **(deps-dev)** bump eslint-plugin-jsonc from 2.11.1 to 2.11.2 (#225) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [99a89b0](https://github.com/jdx/mise-action/commit/99a89b076650d477c840cbf5231902e97efaeeb1)
- **(deps-dev)** bump @typescript-eslint/parser from 6.15.0 to 6.16.0 (#228) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [8328ea8](https://github.com/jdx/mise-action/commit/8328ea8093b47a84106656ae1f6e1ca16efe6754)
- **(deps-dev)** bump @types/node from 20.10.5 to 20.10.6 (#227) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [63a00d5](https://github.com/jdx/mise-action/commit/63a00d59506bfca6e91f5667f3dc63ef95bce63b)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#226) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [8865280](https://github.com/jdx/mise-action/commit/88652804b427647384d2db8430770b663d4a03b1)
- Add renovate.json (#229) by [@renovate[bot]](https://github.com/renovate[bot]) in [2f30971](https://github.com/jdx/mise-action/commit/2f30971a6e56fe6331f28ef0ebb7230e4f239dbf)
- renovate by [@jdx](https://github.com/jdx) in [b2bd646](https://github.com/jdx/mise-action/commit/b2bd646a01a36edfdd8a2214e7e1bd8882c758c7)
- rtx -> mise by [@jdx](https://github.com/jdx) in [2c307d8](https://github.com/jdx/mise-action/commit/2c307d8ed6a8cb36b80481333f35c8dbc70faf49)
- rtx -> mise by [@jdx](https://github.com/jdx) in [ceaf45a](https://github.com/jdx/mise-action/commit/ceaf45aff6c52a96483c31f360a8de22256c9aff)
- Merge pull request #4 from jdx/renovate/eslint-plugin-jest-27.x-lockfile by [@jdx](https://github.com/jdx) in [#4](https://github.com/jdx/mise-action/pull/4)
- rename rtx -> mise by [@jdx](https://github.com/jdx) in [a05bde4](https://github.com/jdx/mise-action/commit/a05bde45a6ad8ed7dc182eb5be10060413fa69fa)

### New Contributors

* @renovate[bot] made their first contribution

---
## [1.3.2](https://github.com/jdx/mise-action/compare/v1.3.1..v1.3.2) - 2023-12-24

### 🔍 Other Changes

- **(deps-dev)** bump eslint from 8.55.0 to 8.56.0 (#217) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7e86a9b](https://github.com/jdx/mise-action/commit/7e86a9bbc13534755269027a002207dada4ff645)
- **(deps-dev)** bump @types/node from 20.10.4 to 20.10.5 (#216) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [867a9c3](https://github.com/jdx/mise-action/commit/867a9c3ff59c3ae0c40cfe2e431b556b72a0dbb6)
- push changes to github by [@jdx](https://github.com/jdx) in [1d64270](https://github.com/jdx/mise-action/commit/1d64270fb5326ff37631ab8130c8e2ae80012f1c)
- Add API to enable the experimental features (#220) by [@pepicrft](https://github.com/pepicrft) in [10161a1](https://github.com/jdx/mise-action/commit/10161a135f813482311399a5fc1bf495d7ea3f4a)

### New Contributors

* @pepicrft made their first contribution

---
## [1.3.1](https://github.com/jdx/mise-action/compare/v1.3.0..v1.3.1) - 2023-12-19

### 🔍 Other Changes

- **(deps)** bump actions/upload-artifact from 3 to 4 (#219) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [485f366](https://github.com/jdx/mise-action/commit/485f366371bec6fd3b72d8e78d8d5e60af475811)
- **(deps)** bump github/codeql-action from 2 to 3 (#218) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [77393f7](https://github.com/jdx/mise-action/commit/77393f73ad0500e669f6bb4a65d137a786899320)
- updated postversion script by [@jdx](https://github.com/jdx) in [015cd77](https://github.com/jdx/mise-action/commit/015cd77f75642e852fef408ca29ae2c9a24316b8)
- updated postversion script by [@jdx](https://github.com/jdx) in [0e7eb33](https://github.com/jdx/mise-action/commit/0e7eb33465b60c603a9537cdcc7eae4f20421c87)

---
## [1.3.0](https://github.com/jdx/mise-action/compare/v1.2.7..v1.3.0) - 2023-12-14

### 🔍 Other Changes

- Added ability to disable automatic action caching. (#212) by [@rplankenhorn](https://github.com/rplankenhorn) in [0e7059c](https://github.com/jdx/mise-action/commit/0e7059cb40b9d11e24de0c7256d8913696ec24d5)
- pinning (#213) by [@jdx](https://github.com/jdx) in [a545a9b](https://github.com/jdx/mise-action/commit/a545a9b90a525848406ce775c92be4002e823ed7)
- added rtx_toml support (#214) by [@jdx](https://github.com/jdx) in [5ac4684](https://github.com/jdx/mise-action/commit/5ac46849accbeea2af455874c27379b56c4c89b6)
- added rtx_dir config (#215) by [@jdx](https://github.com/jdx) in [55e5d18](https://github.com/jdx/mise-action/commit/55e5d18e746f7ad88a10e22c4fb18b87b44b4000)

### New Contributors

* @rplankenhorn made their first contribution

---
## [1.2.7](https://github.com/jdx/mise-action/compare/v1.2.6..v1.2.7) - 2023-12-11

### 🔍 Other Changes

- **(deps-dev)** bump typescript from 5.3.2 to 5.3.3 (#206) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [4ef61fc](https://github.com/jdx/mise-action/commit/4ef61fcaa817a8c1fddd757c07cb9a0055e8801c)
- **(deps-dev)** bump @types/node from 20.10.3 to 20.10.4 (#207) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [0565e22](https://github.com/jdx/mise-action/commit/0565e223a52fac1c225e22a3e00fe4867c146d64)
- **(deps-dev)** bump prettier from 3.1.0 to 3.1.1 (#210) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [ced1f17](https://github.com/jdx/mise-action/commit/ced1f17903800fd55a76b9aa3a8606940fd24adc)
- **(deps-dev)** bump @typescript-eslint/parser from 6.13.1 to 6.13.2 (#209) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c554195](https://github.com/jdx/mise-action/commit/c5541956e77b742aac3ef844818764e10fa8d420)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#208) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f94e70b](https://github.com/jdx/mise-action/commit/f94e70b04bda6359450993534f0f521bfabdd80e)
- Update README.md by [@jdx](https://github.com/jdx) in [8942285](https://github.com/jdx/mise-action/commit/89422858325c0d58969cb3a57b3666d6750370fb)
- Update README.md by [@jdx](https://github.com/jdx) in [9101a60](https://github.com/jdx/mise-action/commit/9101a60cce70875a2eecfdad8078889ede75d2a0)
- Update README.md by [@jdx](https://github.com/jdx) in [a8c1188](https://github.com/jdx/mise-action/commit/a8c11887510f3c37939132a46b8be09353e54e57)
- use new asset host by [@jdx](https://github.com/jdx) in [f0a88fe](https://github.com/jdx/mise-action/commit/f0a88fe39d4438dcd0d1e3f60a1fc83ab401d070)

---
## [1.2.6](https://github.com/jdx/mise-action/compare/v1.2.5..v1.2.6) - 2023-12-07

### 🔍 Other Changes

- **(deps)** bump actions/setup-node from 3 to 4 (#176) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [77cf634](https://github.com/jdx/mise-action/commit/77cf63440f9df050d87a350cf4efeaa2128f5a39)
- **(deps-dev)** bump @types/node from 20.9.2 to 20.10.0 (#196) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [32b5000](https://github.com/jdx/mise-action/commit/32b5000cf4cec69420ff83db5dd7c82482dbc80c)
- **(deps-dev)** bump typescript from 5.2.2 to 5.3.2 (#197) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [aa83b55](https://github.com/jdx/mise-action/commit/aa83b556be89b00046ecf1d36db74513915ab60d)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#198) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e956375](https://github.com/jdx/mise-action/commit/e95637524b3758385c23cd0f42f8c75481e479be)
- **(deps-dev)** bump eslint from 8.54.0 to 8.55.0 (#199) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d95dfe2](https://github.com/jdx/mise-action/commit/d95dfe25db64f131762fe6ec3a70391df414b57a)
- **(deps-dev)** bump @typescript-eslint/parser from 6.12.0 to 6.13.1 (#200) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [76a1e6e](https://github.com/jdx/mise-action/commit/76a1e6e89fd093f5e9605dffa2134b2461e0f18f)
- **(deps-dev)** bump @types/node from 20.10.0 to 20.10.3 (#201) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [dcef0f7](https://github.com/jdx/mise-action/commit/dcef0f7b9f665f2860388e28d32994ed2cdb00ee)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#202) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [67a16b9](https://github.com/jdx/mise-action/commit/67a16b95cac1eb244bd76c940376b965985fd46f)
- Use 1 instead of yes because it can be parsed (#204) by [@FalkWoldmann](https://github.com/FalkWoldmann) in [78e75c3](https://github.com/jdx/mise-action/commit/78e75c3fe1eaddc85343502f9e100cec3e36e784)

### New Contributors

* @FalkWoldmann made their first contribution

---
## [1.2.5](https://github.com/jdx/mise-action/compare/v1.2.4..v1.2.5) - 2023-11-27

### 🔍 Other Changes

- **(deps-dev)** bump eslint from 8.51.0 to 8.52.0 (#175) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [369ab99](https://github.com/jdx/mise-action/commit/369ab996471921c556733f06d6661551dda3d3d5)
- **(deps-dev)** bump eslint-plugin-jest from 27.4.2 to 27.4.3 (#174) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [98309c6](https://github.com/jdx/mise-action/commit/98309c63d825a7cb88d5fcdb4419ed1e85ffcaf6)
- **(deps-dev)** bump @vercel/ncc from 0.38.0 to 0.38.1 (#172) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cbf6df3](https://github.com/jdx/mise-action/commit/cbf6df3e1d8dfb58852cd67e183d556fec36271b)
- **(deps-dev)** bump @types/node from 20.8.6 to 20.8.7 (#173) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9f378f8](https://github.com/jdx/mise-action/commit/9f378f8ada13f6e84cce6b5fc369a56a2a108056)
- **(deps-dev)** bump prettier-eslint from 16.1.1 to 16.1.2 (#181) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b8fad61](https://github.com/jdx/mise-action/commit/b8fad619a1b97e42235f4111c07fdcf8cf7e5ec5)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#183) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d5091b5](https://github.com/jdx/mise-action/commit/d5091b524f60007048b8f44922f5d0e0aebe7f10)
- **(deps-dev)** bump eslint-plugin-jest from 27.4.3 to 27.6.0 (#179) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [72ac791](https://github.com/jdx/mise-action/commit/72ac79117c3cf7e6141b96e3c7fcc6038043efe9)
- **(deps-dev)** bump @types/node from 20.8.7 to 20.8.9 (#180) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [efd2787](https://github.com/jdx/mise-action/commit/efd278701f3a64b962f443df5ada56b5665735dd)
- **(deps-dev)** bump @typescript-eslint/parser from 6.8.0 to 6.9.1 (#182) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f0691ac](https://github.com/jdx/mise-action/commit/f0691ac0b3a6371798ae7d31ae4cea1772c321db)
- **(deps-dev)** bump @types/node from 20.8.9 to 20.8.10 (#184) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [a867bc8](https://github.com/jdx/mise-action/commit/a867bc80eee22d429cce4254861582cf5a39cba1)
- **(deps-dev)** bump eslint from 8.52.0 to 8.53.0 (#185) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [64b9b8e](https://github.com/jdx/mise-action/commit/64b9b8e1faa857dfbaa970af2b28d0a2085b9fba)
- **(deps-dev)** bump prettier from 3.0.3 to 3.1.0 (#187) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [093754c](https://github.com/jdx/mise-action/commit/093754c3edbaa0e6bf96aba966bdf8757efce615)
- **(deps-dev)** bump @types/node from 20.8.10 to 20.9.0 (#190) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b1b381f](https://github.com/jdx/mise-action/commit/b1b381fcd37fd50f0873e127b179cd73e1d3e987)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#188) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [654384b](https://github.com/jdx/mise-action/commit/654384bcdcc1f6b80341bb208e72d1d5107d1c3c)
- **(deps-dev)** bump @typescript-eslint/parser from 6.9.1 to 6.10.0 (#189) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [315da54](https://github.com/jdx/mise-action/commit/315da542b73b47731a98798501f47dab8e52f479)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#191) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [22093ee](https://github.com/jdx/mise-action/commit/22093eef2aa07acf195c2652a4939017c221dda0)
- **(deps-dev)** bump @types/node from 20.9.0 to 20.9.2 (#192) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [16c2f7c](https://github.com/jdx/mise-action/commit/16c2f7cdbf3ba14ef6f82a64d25597ab09542cec)
- **(deps-dev)** bump eslint from 8.53.0 to 8.54.0 (#193) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [90734a5](https://github.com/jdx/mise-action/commit/90734a56374d8ff46da67624b74c44e88edf6a46)
- **(deps-dev)** bump @typescript-eslint/parser from 6.10.0 to 6.12.0 (#195) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [5b2a835](https://github.com/jdx/mise-action/commit/5b2a8359d36c37bc4c5b2996f116429a0786f82e)
- Update dependabot.yml (#186) by [@jdx](https://github.com/jdx) in [ab0973f](https://github.com/jdx/mise-action/commit/ab0973fa0510a38128261658d1f3cffdc6b58e37)

---
## [1.2.4](https://github.com/jdx/mise-action/compare/v1.2.3..v1.2.4) - 2023-10-17

### 🔍 Other Changes

- **(deps)** bump actions/checkout from 3 to 4 (#145) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [0e1fc71](https://github.com/jdx/mise-action/commit/0e1fc71c4a04da1c64ce6b0b9886b07c609e0230)
- **(deps-dev)** bump @typescript-eslint/parser from 6.4.1 to 6.5.0 (#135) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [47b2913](https://github.com/jdx/mise-action/commit/47b2913a98cf7f9d1a2773710afd1cb5495f12a0)
- **(deps-dev)** bump typescript from 5.1.6 to 5.2.2 (#137) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b28101c](https://github.com/jdx/mise-action/commit/b28101cfdb77f292c32c3f6cbf03cf4f6b8be33d)
- **(deps-dev)** bump eslint-plugin-github from 4.9.2 to 4.10.0 (#136) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [232b1de](https://github.com/jdx/mise-action/commit/232b1de5f9b0e1c28cc2970c9bef8f50ec5bed74)
- **(deps-dev)** bump eslint from 8.47.0 to 8.48.0 (#138) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e732db1](https://github.com/jdx/mise-action/commit/e732db163e68c7857d37766afff37ea760ce1f9d)
- **(deps-dev)** bump prettier from 3.0.2 to 3.0.3 (#139) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f745b29](https://github.com/jdx/mise-action/commit/f745b2979aaffcddf9b7ed49ee2ce54333822610)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#147) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cec04db](https://github.com/jdx/mise-action/commit/cec04db2a1b558aa61f87b4c6a1d1415f139fbe7)
- **(deps-dev)** bump @types/node from 20.5.7 to 20.6.2 (#149) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b1584d7](https://github.com/jdx/mise-action/commit/b1584d7cbb958a129c5a1e20b1f69c00855c25e3)
- **(deps-dev)** bump eslint from 8.48.0 to 8.49.0 (#141) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cc112a0](https://github.com/jdx/mise-action/commit/cc112a05d9ee75bff5c94ecac479fcc97c303659)
- **(deps-dev)** bump @typescript-eslint/parser from 6.5.0 to 6.7.0 (#148) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d7e4bbb](https://github.com/jdx/mise-action/commit/d7e4bbbb93a38f2e9d45827c33576680fa3a48db)
- **(deps-dev)** bump @vercel/ncc from 0.36.1 to 0.38.0 (#143) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [87acc75](https://github.com/jdx/mise-action/commit/87acc751cbe2c093f93453999af36438c5fe9e2c)
- **(deps-dev)** bump eslint-plugin-jest from 27.2.3 to 27.4.0 (#150) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cebc814](https://github.com/jdx/mise-action/commit/cebc81403ef8e3ca291f35bc650ab57c4868bbae)
- **(deps-dev)** bump eslint from 8.49.0 to 8.50.0 (#153) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [fd2397d](https://github.com/jdx/mise-action/commit/fd2397d47cf708fc684bea85be3106d8fca3356f)
- **(deps-dev)** bump @typescript-eslint/parser from 6.7.0 to 6.7.2 (#151) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c64724d](https://github.com/jdx/mise-action/commit/c64724daeea62577bdb928d68c8c7756cec5eb25)
- **(deps-dev)** bump jest from 29.6.4 to 29.7.0 (#152) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [3f4134e](https://github.com/jdx/mise-action/commit/3f4134e1976e3f7ec86405558220cfb9c59b2659)
- **(deps-dev)** bump @types/node from 20.6.2 to 20.6.5 (#154) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [2aa69a5](https://github.com/jdx/mise-action/commit/2aa69a5c15d1cacb2212c06c836ead196bc45d29)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#158) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [4fec141](https://github.com/jdx/mise-action/commit/4fec141976d4abed3096ac174746e149a52ebd1d)
- **(deps-dev)** bump @types/node from 20.6.5 to 20.8.0 (#157) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [1b68649](https://github.com/jdx/mise-action/commit/1b68649d097d3b49e58a692732f86c853ac4f3d0)
- **(deps-dev)** bump eslint-plugin-jest from 27.4.0 to 27.4.2 (#156) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [a24760a](https://github.com/jdx/mise-action/commit/a24760a67c7aea5a492b4f47df79d0ee38dc633d)
- **(deps-dev)** bump @typescript-eslint/parser from 6.7.2 to 6.7.4 (#160) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [47146bd](https://github.com/jdx/mise-action/commit/47146bde59257b27278a4ea702e7084266131d25)
- **(deps-dev)** bump @types/node from 20.8.0 to 20.8.3 (#164) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [99c0567](https://github.com/jdx/mise-action/commit/99c0567845b2b9e6b4648314d4a56d7220b80066)
- **(deps-dev)** bump eslint from 8.50.0 to 8.51.0 (#162) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [977de8e](https://github.com/jdx/mise-action/commit/977de8ea6de311e1bcdfa06ba27ab71119a50346)
- **(deps-dev)** bump @typescript-eslint/eslint-plugin (#165) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [bcb7945](https://github.com/jdx/mise-action/commit/bcb794564550b1e4cdfc500d7f62297af6b5cc9b)
- **(deps-dev)** bump eslint-plugin-github from 4.10.0 to 4.10.1 (#163) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [03af634](https://github.com/jdx/mise-action/commit/03af6342dcf59e268db152339f57a80bee5e4551)
- **(deps-dev)** bump eslint-plugin-prettier from 5.0.0 to 5.0.1 (#168) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [98072ec](https://github.com/jdx/mise-action/commit/98072ecf8efd9007cd7d7b5260d5cb2d739d4fe9)
- **(deps-dev)** bump @types/node from 20.8.3 to 20.8.6 (#167) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e8d5e65](https://github.com/jdx/mise-action/commit/e8d5e65ea780a0719f43bcf7c907ad63d7f41252)
- Bump @tsconfig/node16 from 16.1.0 to 16.1.1 (#129) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e331c71](https://github.com/jdx/mise-action/commit/e331c71759b1427294f841fb44aaca76255f123d)
- Bump @typescript-eslint/eslint-plugin from 6.4.0 to 6.4.1 (#132) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [11bc363](https://github.com/jdx/mise-action/commit/11bc36389aa51745b1f51887e0c958c29e102a38)
- Bump @typescript-eslint/parser from 6.4.0 to 6.4.1 (#133) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [05b1c0a](https://github.com/jdx/mise-action/commit/05b1c0aab24393a08835eba60fab92b4c61f8636)
- Bump jest from 29.6.2 to 29.6.4 (#131) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [51cded8](https://github.com/jdx/mise-action/commit/51cded8c4fd7e96fe1279d689e53acbb5ac019ae)
- Bump @types/node from 20.5.1 to 20.5.7 (#130) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [00c423f](https://github.com/jdx/mise-action/commit/00c423fe99b37ea18df05e13a430c9af8bd834a7)
- Add install option to skip rtx install (#146) by [@higebu](https://github.com/higebu) in [50bd58f](https://github.com/jdx/mise-action/commit/50bd58fbe01899a0ca889dcdc0d685ca76ace7a6)
- updated action template base from actions/typescript-action (#170) by [@jdx](https://github.com/jdx) in [d661017](https://github.com/jdx/mise-action/commit/d661017ade2a1af474d3d8c54ba7c13127a400b9)

### New Contributors

* @higebu made their first contribution

---
## [1.2.3](https://github.com/jdx/mise-action/compare/v1.2.2..v1.2.3) - 2023-08-27

### 🔍 Other Changes

- Bump actions/setup-node from 3.7.0 to 3.8.1 (#128) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cbd8e38](https://github.com/jdx/mise-action/commit/cbd8e3899ca9504b23d71281da94c1eee9be822b)
- Bump @typescript-eslint/parser from 6.3.0 to 6.4.0 (#124) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [cb9194a](https://github.com/jdx/mise-action/commit/cb9194a31642c1da7dfc56a35880fd65c112028d)
- Bump @types/node from 20.5.0 to 20.5.1 (#127) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f591719](https://github.com/jdx/mise-action/commit/f5917194d20c1bbeb1c1d1f201c807f13bdfcd3f)
- Bump prettier from 3.0.1 to 3.0.2 (#125) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [189cbcd](https://github.com/jdx/mise-action/commit/189cbcda58152e0ed63ed8599cd746fe2c2ec3bf)
- Bump @typescript-eslint/eslint-plugin from 6.3.0 to 6.4.0 (#126) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9ac5ac6](https://github.com/jdx/mise-action/commit/9ac5ac66bf08c5b9d6b61ecaa17cc10e9024b5e9)
- jdxcode -> jdx by [@jdx](https://github.com/jdx) in [ae88769](https://github.com/jdx/mise-action/commit/ae8876954e70bdaf5d2d0ddeed79029041837a15)

---
## [1.2.2](https://github.com/jdx/mise-action/compare/v1.2.1..v1.2.2) - 2023-08-18

### 🔍 Other Changes

- Bump eslint from 8.46.0 to 8.47.0 (#120) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [54b8b36](https://github.com/jdx/mise-action/commit/54b8b364cb01bd33f488230d1c17c8a750f4b8da)
- Bump @types/node from 20.4.9 to 20.5.0 (#121) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [43ea57b](https://github.com/jdx/mise-action/commit/43ea57b96e2088825f2ce82d34e08867da90c6e3)
- Adding Setting of Necessary Environment Variables Before Running `rtx` (#123) by [@yhakbar](https://github.com/yhakbar) in [10114e7](https://github.com/jdx/mise-action/commit/10114e7e8a5bf9d83ec7dcc925b4eea7efdf39b0)

### New Contributors

* @yhakbar made their first contribution

---
## [1.2.1](https://github.com/jdx/mise-action/compare/v1.2.0..v1.2.1) - 2023-08-09

### 🔍 Other Changes

- Bump @typescript-eslint/parser from 5.60.0 to 5.60.1 (#100) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [5bc8718](https://github.com/jdx/mise-action/commit/5bc8718ee28851f4492120a3d92236da960b9a0f)
- Bump @tsconfig/node16 from 1.0.4 to 16.1.0 (#99) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6b01617](https://github.com/jdx/mise-action/commit/6b0161796ce50c8d91d3075323f0ff38ca0ef408)
- Bump @types/node from 20.3.1 to 20.3.3 (#98) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [613d977](https://github.com/jdx/mise-action/commit/613d977e7d5185525cc9791b6d420d43d382d9a9)
- Bump typescript from 5.1.3 to 5.1.6 (#97) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f8d787a](https://github.com/jdx/mise-action/commit/f8d787ab50f8f2d965adb99d3633dcae07c333b5)
- Bump eslint from 8.43.0 to 8.44.0 (#96) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [1918a59](https://github.com/jdx/mise-action/commit/1918a59f8b5aa290e6f1493ff0b034608c23b485)
- Bump ts-jest from 29.1.0 to 29.1.1 (#101) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [41ff956](https://github.com/jdx/mise-action/commit/41ff956b7df7f0a1f8478784761f5cb52026da77)
- Bump @types/node from 20.3.3 to 20.4.1 (#102) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [53d9eba](https://github.com/jdx/mise-action/commit/53d9eba33e3400ff3a38f24f49b1d6c8b4b96982)
- Bump @typescript-eslint/parser from 5.60.1 to 5.61.0 (#103) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [a67b94f](https://github.com/jdx/mise-action/commit/a67b94faf057644dd7905cf9f0ee80971dfeb9a5)
- Bump jest from 29.5.0 to 29.6.1 (#105) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [40cfc6f](https://github.com/jdx/mise-action/commit/40cfc6f7d588005b95766a0308472f76d57efc6d)
- Bump actions/setup-node from 3.6.0 to 3.7.0 (#106) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6025c25](https://github.com/jdx/mise-action/commit/6025c25617eadf0968073d95037cd6b2e79f10b2)
- Bump @types/node from 20.4.1 to 20.4.2 (#107) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [329000b](https://github.com/jdx/mise-action/commit/329000bc8bc332e5f7b4360c1222588b545f02f0)
- Bump eslint-plugin-jest from 27.2.2 to 27.2.3 (#109) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [303ce0e](https://github.com/jdx/mise-action/commit/303ce0ea68be38c7eee4ee04e7e5500c3f1c6925)
- Bump eslint-plugin-github from 4.8.0 to 4.9.0 (#108) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6690ce2](https://github.com/jdx/mise-action/commit/6690ce2bab473f0969be0bd1647b21002fdee69a)
- Bump @typescript-eslint/parser from 5.61.0 to 5.62.0 (#110) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [76d1698](https://github.com/jdx/mise-action/commit/76d169834113b1f8e848cf30e19d3a0f683bcc3b)
- Bump @types/node from 20.4.2 to 20.4.4 (#113) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [fc9964e](https://github.com/jdx/mise-action/commit/fc9964efa5d645b0fb07673581b19e58fd211518)
- Bump eslint from 8.44.0 to 8.45.0 (#111) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7104d73](https://github.com/jdx/mise-action/commit/7104d7301b6226db727912623591f19df8e9ef6f)
- Bump @types/node from 20.4.4 to 20.4.5 (#114) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [25cdf62](https://github.com/jdx/mise-action/commit/25cdf6233e116696846f6bc57c4fcd998e3d6564)
- Bump jest from 29.6.1 to 29.6.2 (#116) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [ec42169](https://github.com/jdx/mise-action/commit/ec42169cb9d654afcb9749a22f6020bb284280b9)
- Bump eslint from 8.45.0 to 8.46.0 (#115) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [0d62b40](https://github.com/jdx/mise-action/commit/0d62b406c2f7a3160c7ef44e1bac85d6ae39239c)
- Bump @types/node from 20.4.5 to 20.4.8 (#119) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e855557](https://github.com/jdx/mise-action/commit/e8555572fb20defdf831ee48587737de50235ffa)
- updated deps by [@jdx](https://github.com/jdx) in [08424c2](https://github.com/jdx/mise-action/commit/08424c22d8b35637d668e504dc8b3ba8ba20e813)

---
## [1.2.0](https://github.com/jdx/mise-action/compare/v1.1.3..v1.2.0) - 2023-06-26

### 🚀 Features

- add support for saving / restoring rtx cache (#64) by [@HipsterBrown](https://github.com/HipsterBrown) in [801b2f5](https://github.com/jdx/mise-action/commit/801b2f548ddd13a0980fa6b199d1f4fe8e46510c)

### 🔍 Other Changes

- Bump @types/node from 18.15.3 to 18.15.11 (#54) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [5d6d0e2](https://github.com/jdx/mise-action/commit/5d6d0e21621c365adcb33dcdfbb0a5894e5e7ac1)
- Bump ts-jest from 29.0.5 to 29.1.0 (#60) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c413fbb](https://github.com/jdx/mise-action/commit/c413fbb7dd7c30b9cb497fdc488dd448a2c5724c)
- Bump eslint from 8.36.0 to 8.37.0 (#59) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7e9b056](https://github.com/jdx/mise-action/commit/7e9b056c9166663c79c111a82bccc49088f09964)
- Bump @typescript-eslint/parser from 5.56.0 to 5.57.0 (#57) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9f9b949](https://github.com/jdx/mise-action/commit/9f9b949f375307fd94d81cfb9db9756809a58113)
- Bump typescript from 5.0.2 to 5.0.3 (#58) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f0887f9](https://github.com/jdx/mise-action/commit/f0887f93f564dfbea4c42623d3ade9898cda00e0)
- Bump typescript from 5.0.3 to 5.0.4 (#61) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [74b7cc9](https://github.com/jdx/mise-action/commit/74b7cc9063d72b8cd39114a92b5b364b90710813)
- Bump eslint from 8.37.0 to 8.38.0 (#62) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [975548f](https://github.com/jdx/mise-action/commit/975548fc394d8a98614fd4b6ec4d95a7a7c59532)
- Bump @typescript-eslint/parser from 5.57.0 to 5.57.1 (#63) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6596ddd](https://github.com/jdx/mise-action/commit/6596ddda8c9905883edeef02624226633a90b1f8)
- Bump @typescript-eslint/parser from 5.57.1 to 5.58.0 (#65) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d683945](https://github.com/jdx/mise-action/commit/d68394551c5136b52709351ae0adc37b47e9dd2b)
- Bump eslint from 8.38.0 to 8.39.0 (#66) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f7e06f5](https://github.com/jdx/mise-action/commit/f7e06f5768d455485a13f1a90b33f436e78c805e)
- Bump prettier from 2.8.7 to 2.8.8 (#68) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [8d8159a](https://github.com/jdx/mise-action/commit/8d8159a5e9afb49bbb1ba3d98cb25daea4fafde1)
- Bump @typescript-eslint/parser from 5.58.0 to 5.59.0 (#69) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b1d2db2](https://github.com/jdx/mise-action/commit/b1d2db245c21ed2707c0e7cfd0e75e2ecf616be8)
- Bump @types/node from 18.15.11 to 18.16.0 (#67) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [dc46267](https://github.com/jdx/mise-action/commit/dc46267881aa33a70ea73d24c85f50708c461d36)
- Bump @types/node from 18.16.0 to 18.16.3 (#70) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [39c16db](https://github.com/jdx/mise-action/commit/39c16dbafe9d5a6193f8c1fb7941b1362ebe6715)
- Bump @typescript-eslint/parser from 5.59.0 to 5.59.1 (#71) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [3256f3e](https://github.com/jdx/mise-action/commit/3256f3e5e64e5e1db6c632d20a6a7a1d874eb2eb)
- Bump eslint from 8.39.0 to 8.40.0 (#72) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [96bd8b7](https://github.com/jdx/mise-action/commit/96bd8b7dee5cfa684136dea8bcf8230ebb7c790f)
- Bump @types/node from 18.16.3 to 20.1.0 (#74) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6a6012e](https://github.com/jdx/mise-action/commit/6a6012e6f10c5b25d2e29b437c4dece3423ce7fa)
- Bump @typescript-eslint/parser from 5.59.1 to 5.59.2 (#73) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [e1f2024](https://github.com/jdx/mise-action/commit/e1f202414e454f7b804ab5b1d56a66a600b48cde)
- Bump @types/node from 20.1.0 to 20.1.4 (#77) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [5cc3d4c](https://github.com/jdx/mise-action/commit/5cc3d4c8b54d42a53a22f27046915a9437be42b2)
- Bump @tsconfig/node16 from 1.0.3 to 1.0.4 (#75) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [4393fa1](https://github.com/jdx/mise-action/commit/4393fa1b83b006e853cf72454271cf21f00291ff)
- Bump @typescript-eslint/parser from 5.59.2 to 5.59.5 (#76) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f273319](https://github.com/jdx/mise-action/commit/f2733198b2f2c00937e13374b2774b0430a56a56)
- Bump eslint from 8.40.0 to 8.41.0 (#80) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [3eb063b](https://github.com/jdx/mise-action/commit/3eb063b2e2db3c4e684ef86b5a5bf748b18f0da9)
- Bump @typescript-eslint/parser from 5.59.5 to 5.59.6 (#79) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [40f3d34](https://github.com/jdx/mise-action/commit/40f3d3475dbf735d3ae04ae2b7bc8b0d02204baa)
- Bump @types/node from 20.1.4 to 20.2.3 (#81) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9f966a6](https://github.com/jdx/mise-action/commit/9f966a63f1d417e12a7baf2386ed489df106136b)
- Bump @types/node from 20.2.3 to 20.2.5 (#82) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c361647](https://github.com/jdx/mise-action/commit/c3616472a7e10a5f04736fd69bd77b72326a4e26)
- Bump @typescript-eslint/parser from 5.59.6 to 5.59.7 (#83) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9eb1076](https://github.com/jdx/mise-action/commit/9eb10764f29c1b4157fbccd09614b13314441da3)
- Bump typescript from 5.0.4 to 5.1.3 (#84) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [a9f4b5f](https://github.com/jdx/mise-action/commit/a9f4b5f676a236383abe4604aea43eafda11d2cb)
- Bump @typescript-eslint/parser from 5.59.7 to 5.59.8 (#87) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [37ceaf9](https://github.com/jdx/mise-action/commit/37ceaf9857c0edce8baf8681fa24895ffa94ef54)
- Bump eslint-plugin-github from 4.7.0 to 4.8.0 (#85) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [ef3a960](https://github.com/jdx/mise-action/commit/ef3a9604bf4e77666eed62fcd405dec372834f80)
- Bump eslint from 8.41.0 to 8.42.0 (#86) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [084b8d3](https://github.com/jdx/mise-action/commit/084b8d3f24290f3ab184c6870fc5607e7b1c472c)
- Bump @types/node from 20.2.5 to 20.3.0 (#88) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [632ff05](https://github.com/jdx/mise-action/commit/632ff0552728b71f1d65be2b9f2626ac933e50d0)
- Bump @typescript-eslint/parser from 5.59.8 to 5.59.9 (#89) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [b0303ac](https://github.com/jdx/mise-action/commit/b0303ac6d788218b7430a2dc54dec9176b779151)
- Bump eslint from 8.42.0 to 8.43.0 (#91) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7bf3625](https://github.com/jdx/mise-action/commit/7bf36253c14a4558b6ec96b86691e914d6b0c562)
- Bump @types/node from 20.3.0 to 20.3.1 (#92) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [9feb18c](https://github.com/jdx/mise-action/commit/9feb18cf66285e8b3e17ce7d8c981b8f468ab8d6)
- Bump eslint-plugin-jest from 27.2.1 to 27.2.2 (#93) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7dd3677](https://github.com/jdx/mise-action/commit/7dd36776fbe878e2b7abd253cf4202513b9de5ae)
- Bump @typescript-eslint/parser from 5.59.9 to 5.59.11 (#94) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6c7e69b](https://github.com/jdx/mise-action/commit/6c7e69bb53cc70157bf77d309a8de65a13141108)
- Bump @typescript-eslint/parser from 5.59.11 to 5.60.0 (#95) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [4cb3209](https://github.com/jdx/mise-action/commit/4cb3209095d4b33059aad13cac627a2004f4bce6)

### ⚙️ Miscellaneous Tasks

- added workflow_dispatch by [@jdx](https://github.com/jdx) in [f079348](https://github.com/jdx/mise-action/commit/f079348b9399724a512771e696e838c95dda8fee)

### New Contributors

* @HipsterBrown made their first contribution

---
## [1.1.3](https://github.com/jdx/mise-action/compare/v1.1.2..v1.1.3) - 2023-03-28

### 🔍 Other Changes

- Bump eslint-plugin-github from 4.6.1 to 4.7.0 (#52) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [13d0c9d](https://github.com/jdx/mise-action/commit/13d0c9d5b7e3097159f53e1b5e3552e85058dd0f)
- Bump @typescript-eslint/parser from 5.55.0 to 5.56.0 (#50) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [4772c0c](https://github.com/jdx/mise-action/commit/4772c0cc86f647b5fc3c8af6d89527a10a787fef)
- Bump prettier from 2.8.5 to 2.8.7 (#49) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [af19b40](https://github.com/jdx/mise-action/commit/af19b40e29b617ae3a177b21b912b0eb020a42be)
- ensure `rtx install` is always run by [@jdx](https://github.com/jdx) in [6e7a18f](https://github.com/jdx/mise-action/commit/6e7a18f59b7463d4b532efb2125c420914c92020)

---
## [1.1.2](https://github.com/jdx/mise-action/compare/v1.1.0..v1.1.2) - 2023-03-25

### 🔍 Other Changes

- Bump @typescript-eslint/parser from 5.52.0 to 5.53.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [91b911a](https://github.com/jdx/mise-action/commit/91b911ae1cf00944dbe93bc63e9c951473bb43f4)
- Merge pull request #31 from jdxcode/dependabot/npm_and_yarn/typescript-eslint/parser-5.53.0 by [@jdx](https://github.com/jdx) in [6781502](https://github.com/jdx/mise-action/commit/6781502391aedbf01423fe3acbf0966b8e0cbb9e)
- Bump eslint from 8.34.0 to 8.35.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [80b0916](https://github.com/jdx/mise-action/commit/80b091668cc2bfe5cd8958848fc4a06c8ce74d93)
- Merge pull request #33 from jdxcode/dependabot/npm_and_yarn/eslint-8.35.0 by [@jdx](https://github.com/jdx) in [fbde509](https://github.com/jdx/mise-action/commit/fbde5095e08ca99e7f692892aa540c1bcb5a60f2)
- Bump @typescript-eslint/parser from 5.53.0 to 5.54.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [fcdc4f1](https://github.com/jdx/mise-action/commit/fcdc4f1ebf2dc9393336c4c520c66b6b81fc5856)
- Merge pull request #35 from jdxcode/dependabot/npm_and_yarn/typescript-eslint/parser-5.54.0 by [@jdx](https://github.com/jdx) in [0f4be39](https://github.com/jdx/mise-action/commit/0f4be3927238c27064aae1d518ae1f586bec3042)
- Bump @types/node from 18.14.0 to 18.14.6 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6ceb321](https://github.com/jdx/mise-action/commit/6ceb3218c97906cd335f1872a762c6c84242fc4a)
- Merge pull request #34 from jdxcode/dependabot/npm_and_yarn/types/node-18.14.6 by [@jdx](https://github.com/jdx) in [aec7905](https://github.com/jdx/mise-action/commit/aec7905dc83cf86e64228729bc45862ea4c3c076)
- Clobber rtx binary if it already exists (#36) by [@mark-thm](https://github.com/mark-thm) in [c8026e2](https://github.com/jdx/mise-action/commit/c8026e294c36de62d50e4b0375cbac4d762bfc15)
- Bump @types/node from 18.14.6 to 18.15.1 (#37) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [0051557](https://github.com/jdx/mise-action/commit/00515574a33c758902c6d230c0b637afd58b3f5c)
- Bump eslint from 8.35.0 to 8.36.0 (#38) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [961863c](https://github.com/jdx/mise-action/commit/961863c724e4c85f42320c43344901819c34df50)
- Bump @typescript-eslint/parser from 5.54.0 to 5.54.1 (#39) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [99a2e29](https://github.com/jdx/mise-action/commit/99a2e2983bd31f708843c3bf37a0a440b5cb411c)
- Bump jest from 29.4.3 to 29.5.0 (#40) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c102a9d](https://github.com/jdx/mise-action/commit/c102a9d129600465cdd3afd87825a3d095426ee6)
- Bump prettier from 2.8.4 to 2.8.5 (#41) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [3056529](https://github.com/jdx/mise-action/commit/3056529b414193e3e622b6b77192fc20064b2aef)
- Bump typescript from 4.9.5 to 5.0.2 (#44) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [a5671ed](https://github.com/jdx/mise-action/commit/a5671edece1decdbb12778b4c70dae30d616b094)
- Bump @types/node from 18.15.1 to 18.15.3 (#43) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c7083dd](https://github.com/jdx/mise-action/commit/c7083ddf290e574fc785a1782bdbb6bf341db33a)
- Bump @typescript-eslint/parser from 5.54.1 to 5.55.0 (#42) by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6b2eb66](https://github.com/jdx/mise-action/commit/6b2eb66125608ae2adc7092f9f479d71f5cf549c)
- only install tools if tool-versions is set (#45) by [@jdx](https://github.com/jdx) in [d3b6ed3](https://github.com/jdx/mise-action/commit/d3b6ed3fdfa1674359ccb1b1caed1cd688e56673)
- use more modern node/ts (#46) by [@jdx](https://github.com/jdx) in [ed9c9d2](https://github.com/jdx/mise-action/commit/ed9c9d25e07497033bb43d9c2401c754f31dc3b8)
- fetch runtime from rtx.pub (#48) by [@jdx](https://github.com/jdx) in [feb5cb0](https://github.com/jdx/mise-action/commit/feb5cb02b09156f36f6abaa1b59b9aad8459445b)

### New Contributors

* @mark-thm made their first contribution

---
## [1.1.0](https://github.com/jdx/mise-action/compare/v1.0.1..v1.1.0) - 2023-02-22

### 🔍 Other Changes

- Add macos test because of it looks flaky by [@kachick](https://github.com/kachick) in [90cd64f](https://github.com/jdx/mise-action/commit/90cd64f0288702b6f1c7626589705649d6c7c38b)
- Require to specify GITHUB_TOKEN for considering API limit by [@kachick](https://github.com/kachick) in [0410c15](https://github.com/jdx/mise-action/commit/0410c15177f25075a9145edc6f8297ed861b32ca)
- Merge pull request #30 from kachick/pr-gh-api-late-limit by [@jdx](https://github.com/jdx) in [a00a4c3](https://github.com/jdx/mise-action/commit/a00a4c35aa97db97800a362c8d71f7fc2150b3f4)

### New Contributors

* @kachick made their first contribution

---
## [1.0.1] - 2023-02-22

### 🔍 Other Changes

- Initial commit by [@jdx](https://github.com/jdx) in [35f6329](https://github.com/jdx/mise-action/commit/35f6329d75ae377b93043bcdf8922846bb0b3358)
- init by [@jdx](https://github.com/jdx) in [67b1e31](https://github.com/jdx/mise-action/commit/67b1e31166d0de01b6fc48f1da9b422698a756bc)
- updated lockfile by [@jdx](https://github.com/jdx) in [3651748](https://github.com/jdx/mise-action/commit/36517483d275616417325243edd169a1dbd933e2)
- dist by [@jdx](https://github.com/jdx) in [168c20f](https://github.com/jdx/mise-action/commit/168c20f963c82cca27995c6f92d398fd6a6a519b)
- dist by [@jdx](https://github.com/jdx) in [6ff22b7](https://github.com/jdx/mise-action/commit/6ff22b7507bb6f0c49275f09507cbc3e9a54e305)
- updated dependencies by [@jdx](https://github.com/jdx) in [6f2d0f7](https://github.com/jdx/mise-action/commit/6f2d0f78f6e09398ee25d421dc9859b495ec89de)
- Bump actions/setup-node from 3.5.1 to 3.6.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [7ab8bef](https://github.com/jdx/mise-action/commit/7ab8bef93c54f2496e4cac376f9306428e2129a7)
- Merge pull request #4 from jdxcode/dependabot/github_actions/actions/setup-node-3.6.0 by [@jdx](https://github.com/jdx) in [0f78756](https://github.com/jdx/mise-action/commit/0f787568e7adc82bc8f7da4887fd26cb266204e9)
- Bump github/codeql-action from 1 to 2 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [c2a7041](https://github.com/jdx/mise-action/commit/c2a7041f6f648c353390a1a8fa610135cb38900f)
- Merge pull request #2 from jdxcode/dependabot/github_actions/github/codeql-action-2 by [@jdx](https://github.com/jdx) in [dae3ae4](https://github.com/jdx/mise-action/commit/dae3ae4b13851fba480a72d11cb177aab9a980a2)
- Bump actions/upload-artifact from 2 to 3 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [34a739d](https://github.com/jdx/mise-action/commit/34a739d5226287d5d6cb73d80a6f1028711cd3ee)
- Merge pull request #3 from jdxcode/dependabot/github_actions/actions/upload-artifact-3 by [@jdx](https://github.com/jdx) in [c144a09](https://github.com/jdx/mise-action/commit/c144a09c2ae183cdc3a0b54e0b0711fdb617d797)
- Update dependabot.yml by [@jdx](https://github.com/jdx) in [f34194b](https://github.com/jdx/mise-action/commit/f34194b63c69089c119df09d280b0a11d9983fb3)
- Update test.yml by [@jdx](https://github.com/jdx) in [33848d1](https://github.com/jdx/mise-action/commit/33848d117dbcd57b5a690376026d9dcce47d0633)
- taiki by [@jdx](https://github.com/jdx) in [c769086](https://github.com/jdx/mise-action/commit/c7690869155079efe5dc4e6b1c01ecdd659a40b4)
- rtx --version by [@jdx](https://github.com/jdx) in [717b2e3](https://github.com/jdx/mise-action/commit/717b2e3f59f3afe5cbe5f5068624926075c913bc)
- Bump actions/checkout from 2 to 3 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6e05d31](https://github.com/jdx/mise-action/commit/6e05d31e6ce96db803c06a46db75b097dde1cb40)
- Merge pull request #1 from jdxcode/dependabot/github_actions/actions/checkout-3 by [@jdx](https://github.com/jdx) in [7ddf9f2](https://github.com/jdx/mise-action/commit/7ddf9f21eb2a370fe8606dfe5f26af642be8f552)
- Bump eslint from 8.31.0 to 8.32.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [5f6abe7](https://github.com/jdx/mise-action/commit/5f6abe76299f967e7d07d6e911e6194799e96813)
- Merge pull request #10 from jdxcode/dependabot/npm_and_yarn/eslint-8.32.0 by [@jdx](https://github.com/jdx) in [3c82da9](https://github.com/jdx/mise-action/commit/3c82da90c3cccf80dd79ed17c25890755151ff9d)
- Bump eslint from 8.32.0 to 8.34.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [3212d3e](https://github.com/jdx/mise-action/commit/3212d3e32eba3783c384b6b6e337da231f135f75)
- Merge pull request #19 from jdxcode/dependabot/npm_and_yarn/eslint-8.34.0 by [@jdx](https://github.com/jdx) in [c641e25](https://github.com/jdx/mise-action/commit/c641e25db1d0758a34cbab940f710b2511efa9e8)
- Bump jest from 29.3.1 to 29.4.2 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [2a46a49](https://github.com/jdx/mise-action/commit/2a46a495593f5ddb48cd47fdf91e5f3b8389c1d7)
- Merge pull request #22 from jdxcode/dependabot/npm_and_yarn/jest-29.4.2 by [@jdx](https://github.com/jdx) in [418dcfd](https://github.com/jdx/mise-action/commit/418dcfdec0005d7cd3ff1b10cf56ba3902118726)
- Bump @typescript-eslint/parser from 5.48.1 to 5.51.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [d24a74d](https://github.com/jdx/mise-action/commit/d24a74d5679c7667ddda24baab49c431d34c2e1a)
- Merge pull request #21 from jdxcode/dependabot/npm_and_yarn/typescript-eslint/parser-5.51.0 by [@jdx](https://github.com/jdx) in [52d9c24](https://github.com/jdx/mise-action/commit/52d9c24e0648a7aa7cc91af8036842bb120f989a)
- Bump jest from 29.4.2 to 29.4.3 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [896a645](https://github.com/jdx/mise-action/commit/896a645d574d14593342f792a2e7010125cf4f19)
- Merge pull request #25 from jdxcode/dependabot/npm_and_yarn/jest-29.4.3 by [@jdx](https://github.com/jdx) in [58d2ac0](https://github.com/jdx/mise-action/commit/58d2ac09e9214b4735057a7dc92586db8033e9fc)
- Bump @typescript-eslint/parser from 5.51.0 to 5.52.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [25093bb](https://github.com/jdx/mise-action/commit/25093bb3fce54d4817f1aeeb634f090a8c409681)
- Merge pull request #23 from jdxcode/dependabot/npm_and_yarn/typescript-eslint/parser-5.52.0 by [@jdx](https://github.com/jdx) in [b4db9b1](https://github.com/jdx/mise-action/commit/b4db9b1e0ec303680820e92421ecba1df3e886e4)
- Bump @vercel/ncc from 0.36.0 to 0.36.1 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [ea5729a](https://github.com/jdx/mise-action/commit/ea5729a89d0fa19edece9bbea0c1478cbcaa27f2)
- Merge pull request #15 from jdxcode/dependabot/npm_and_yarn/vercel/ncc-0.36.1 by [@jdx](https://github.com/jdx) in [0796ee2](https://github.com/jdx/mise-action/commit/0796ee277eceb973833ab090aae27bdf78c873fb)
- Bump @types/node from 18.11.18 to 18.14.0 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [f5cb3e2](https://github.com/jdx/mise-action/commit/f5cb3e2c6851c7d8c56a3c4ab2a69fee98b15dcf)
- Merge pull request #24 from jdxcode/dependabot/npm_and_yarn/types/node-18.14.0 by [@jdx](https://github.com/jdx) in [224700f](https://github.com/jdx/mise-action/commit/224700f9bb1e4753a86f893e14ffdcae1836ee97)
- Bump typescript from 4.9.4 to 4.9.5 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [25569f5](https://github.com/jdx/mise-action/commit/25569f5b8a766dd4eb6fa82771c839aab269c7a6)
- Merge pull request #26 from jdxcode/dependabot/npm_and_yarn/typescript-4.9.5 by [@jdx](https://github.com/jdx) in [ee30a65](https://github.com/jdx/mise-action/commit/ee30a653c87a8c3e70d9accd997c1230c9d7d1b5)
- Merge pull request #11 from jdxcode/test-node by [@jdx](https://github.com/jdx) in [e399107](https://github.com/jdx/mise-action/commit/e399107a936c8346b87b6d8bf8829e79cf9d9ac8)
- Bump eslint-plugin-github from 4.6.0 to 4.6.1 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [80805c5](https://github.com/jdx/mise-action/commit/80805c5b55d17027b8edd17da7a9eaf4259dd118)
- Merge pull request #27 from jdxcode/dependabot/npm_and_yarn/eslint-plugin-github-4.6.1 by [@jdx](https://github.com/jdx) in [7f6867e](https://github.com/jdx/mise-action/commit/7f6867e96fe63296554db48f0d49567c3693bc35)
- Bump prettier from 2.8.3 to 2.8.4 by [@dependabot[bot]](https://github.com/dependabot[bot]) in [6e685c5](https://github.com/jdx/mise-action/commit/6e685c54363d3fc7318b0b3566468c3b0ac140b5)
- Merge pull request #28 from jdxcode/dependabot/npm_and_yarn/prettier-2.8.4 by [@jdx](https://github.com/jdx) in [5b190a2](https://github.com/jdx/mise-action/commit/5b190a2617eb13440d4c302ca6a415af80725a28)
- download rtx by [@jdx](https://github.com/jdx) in [fc40a5c](https://github.com/jdx/mise-action/commit/fc40a5c3a268fd0f6e52adcdd87f5705e7ac9318)
- updated CODEOWNERS by [@jdx](https://github.com/jdx) in [82c444f](https://github.com/jdx/mise-action/commit/82c444f99b83c0ef416ee954966e44e9510de34c)
- Merge pull request #29 from jdxcode/init by [@jdx](https://github.com/jdx) in [0e3d116](https://github.com/jdx/mise-action/commit/0e3d11620340476c8c35dd8dea6a2a624402d692)
- Update action.yml by [@jdx](https://github.com/jdx) in [386756b](https://github.com/jdx/mise-action/commit/386756bf18dce8410d93b1bf1bbd56fd1a1d8189)
- branding by [@jdx](https://github.com/jdx) in [7a0340b](https://github.com/jdx/mise-action/commit/7a0340b0dcb81db12be0911a83f31c7e8ed68bf4)
- change action name by [@jdx](https://github.com/jdx) in [4661100](https://github.com/jdx/mise-action/commit/466110084b4cad534740a94e19799bd4bed13798)

### 📚 Documentation

- docs by [@jdx](https://github.com/jdx) in [ed2ee92](https://github.com/jdx/mise-action/commit/ed2ee922aa50706524306d82161376b0c0ca78ef)

### 🧪 Testing

- test node in workflow by [@jdx](https://github.com/jdx) in [51061c6](https://github.com/jdx/mise-action/commit/51061c69d3ef4f6d083aa901e1ed50b859443cb9)

### New Contributors

* @jdx made their first contribution
* @dependabot[bot] made their first contribution

<!-- generated by git-cliff -->
