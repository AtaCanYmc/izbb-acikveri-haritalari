# Changelog

## [1.3.0](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/compare/izbb-acikveri-haritalari-v1.2.0...izbb-acikveri-haritalari-v1.3.0) (2026-12-17)


### Features

* **maps:** implement P1 multi-criteria filtering, geospatial analysis, CKAN discovery, coverage & E2E ([25dd7c1](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/25dd7c10de4fdd891c49ccd285dd69d7c381bd6c))
* **maps:** implement v1.2.0 P0 SDK v2.4.0 adapter, Zod validation, freshness UI, and render optimizations ([1360bc2](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/1360bc2a094f49dc9847108c9e9d0b53b8fc638e))
* **maps:** implement v2.1.0 P0 Data Health Panel and unified MapEngine contract ([54634e6](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/54634e6aead951abc9119a08d11ccc82620b93b4))
* **platform:** implement P2 offline packs, PWA status, district comparison, multi-stop routing, realtime transit, MapLibre vector view & security hardening ([ac068e3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/ac068e34210488758bbb392192551a3036192934))


### Bug Fixes

* **deps:** override css-what &gt;=8.1.0 and glob &gt;=15.0.5 and upgrade Makefile ([058f91d](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/058f91dbbc07da793204638961767c703c1222b7))


### Documentation

* **diagrams:** replace Mermaid architecture diagram with theme-aware Light/Dark SVGs ([fe2b8e1](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/fe2b8e170d0abcf245ca207adc8e568313207ccc))
* update roadmap with v1.2.0 milestones and izmir-open-data-js v2.4.0 migration details ([399fd41](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/399fd4108baa7876429a21053131b5afadfa7cb4))
* update roadmap with v2.1.0-v3.0.0 Urban Intelligence milestones and sync README ([344b455](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/344b455bc6a667d3ae0105c8e5f7fa148dac29c0))


### Code Refactoring

* **config:** centralize map and category counts from mapRegistry across UI, SEO, and Vite build ([8961494](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/8961494a0688954d74099680d9751568890a4b60))

## [1.2.0](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/compare/izbb-acikveri-haritalari-v1.1.0...izbb-acikveri-haritalari-v1.2.0) (2026-12-17)


### Features

* add configuration files for editor, git attributes, and markdown linting ([3bd2d66](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/3bd2d663af437d43c46854d50fe115cbdb2d4a66))
* add environment example and update .gitignore for .env files ([a0f06fb](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/a0f06fb2734919905a84fb912db371f77fdb5087))
* add environment example and update .gitignore for .env files ([23d36de](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/23d36de3836bd82f88e8253c02063ea7ab7d7e74))
* add sitemap.xml ([c4bc3ac](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/c4bc3ac96d26e7079b5af07f236399cc26dcc2b3))
* add special markes, change color palette ([615c13d](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/615c13d59b3e08d24e2ef133a9351699c8726a48))
* enhance UI components and improve accessibility across the application ([1a303cd](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/1a303cd06cdbe2652ac10c24cfdcf3f25fdc6c66))
* improve data loaders ([5e817c3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/5e817c3fc8a263678a94f4f96189007b61e7018b))
* **maps:** fallback to free OpenStreetMap tiles when CARTO API key is absent ([2702099](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/27020999ea447ea6f4360141b34a46d8c0130ccc))
* **maps:** implement v1.1.0 performance, offline cache, accessibility, and transit routing ([9043376](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/904337626c6ea894221c76efb9f3f2acf0493094))
* refactor seo ([b434591](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/b4345917cd65af96b4599a7c0197b92d4029d82e))
* **search:** elevate instant search results and add Turkish accent normalization ([feacfa6](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/feacfa643aec77abd406030a95d5be05fba1117a))
* **seo:** complete SEO overhaul with Schema.org JSON-LD, sitemap, llms.txt and rich metadata ([df9b9dc](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/df9b9dcbb087f52cb42cafd1a61161de530a89b0))
* **ui:** rebuild home and map UI with IzBB vector illustrations, category graphics and premium card system ([885a7f1](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/885a7f1147cfdb8dece3c66b83f3e981f914f039))
* update LICENSE.md ([099e256](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/099e25681f9ef9b6ad546ca88e0301d221cd98c8))


### Bug Fixes

* add utility function to validate Google Maps URLs in SelectedPointCard ([ee051da](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/ee051dae9f5f8958ae40165ffca115b96b0727e1))
* **assets:** resolve static paths with Vite BASE_URL to prevent 404s ([49bf1ed](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/49bf1ed38c6cf921eaba18f7398e9245e716e286))
* **deps:** override minimatch to &gt;=11.0.8 and run audit fix ([2bc604c](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/2bc604c9a40b3dc4b72a8ad958457cd517b7d4dd))
* harden security, hooks, UI, and CI workflows from code review scan ([c6077bb](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/c6077bbfab948e6a212a302e064bb1bdf197eb01))
* **html:** replace JSX comment syntax with standard HTML comments in index.html ([13b1108](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/13b1108fd45dd5b9321f12ef7976c9844f0e9b18))
* update URLs and site references to new domain izmirharitalari.atacanymc.com.tr ([1d513f0](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/1d513f0a3d8bc735e3e10bceb511feb48618d6b6))


### Security Fixes

* prevent DOM XSS in map popups and exports, sanitize URLs, fix tabnabbing and update dependencies ([f2bfb32](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/f2bfb32aee0e594fe3a8da181f99b4fbee045cad))


### Documentation

* refresh README with premium vector badge logo and update favicon ([7e93946](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/7e939465d20c5b702a21ecbf038ddc62eda14054))
* update README.md ([61b2591](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/61b259141200e7eb46666c4e09892975d9e17937))
* update README.md ([e7cd5e3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/e7cd5e3c64237534a53f2457f5259a95e143f406))
* update roadmap with v1.2.0-v2.0.0 milestones and platform vision ([849870e](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/849870e261a308cfb0dfb1ef7399333272123fa5))
* update roadmap, contributing, and README for clarity and accuracy ([5495515](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/549551569bd84d7f4627e0306082c26c4ba2cb59))


### Code Refactoring

* change favicon.svg ([b9085b3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/b9085b384873cb8cb70f625e3d9c454445a0d332))

## [1.1.0](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/compare/izmir-nobetci-eczane-haritasi-v1.0.1...izmir-nobetci-eczane-haritasi-v1.1.0) (2026-11-22)


### Features

* **maps:** implement v1.1.0 performance, offline cache, accessibility, and transit routing ([9043376](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/904337626c6ea894221c76efb9f3f2acf0493094))


### Documentation

* update roadmap, contributing, and README for clarity and accuracy ([5495515](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/549551569bd84d7f4627e0306082c26c4ba2cb59))

## [1.0.1](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/compare/izmir-nobetci-eczane-haritasi-v1.0.0...izmir-nobetci-eczane-haritasi-v1.0.1) (2026-11-22)


### Bug Fixes

* add utility function to validate Google Maps URLs in SelectedPointCard ([ee051da](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/ee051dae9f5f8958ae40165ffca115b96b0727e1))
* harden security, hooks, UI, and CI workflows from code review scan ([c6077bb](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/c6077bbfab948e6a212a302e064bb1bdf197eb01))
* update URLs and site references to new domain izmirharitalari.atacanymc.com.tr ([1d513f0](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/1d513f0a3d8bc735e3e10bceb511feb48618d6b6))

## 1.0.0 (2026-11-18)


### Features

* add configuration files for editor, git attributes, and markdown linting ([3bd2d66](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/3bd2d663af437d43c46854d50fe115cbdb2d4a66))
* add environment example and update .gitignore for .env files ([a0f06fb](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/a0f06fb2734919905a84fb912db371f77fdb5087))
* add environment example and update .gitignore for .env files ([23d36de](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/23d36de3836bd82f88e8253c02063ea7ab7d7e74))
* add sitemap.xml ([c4bc3ac](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/c4bc3ac96d26e7079b5af07f236399cc26dcc2b3))
* add special markes, change color palette ([615c13d](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/615c13d59b3e08d24e2ef133a9351699c8726a48))
* enhance UI components and improve accessibility across the application ([1a303cd](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/1a303cd06cdbe2652ac10c24cfdcf3f25fdc6c66))
* improve data loaders ([5e817c3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/5e817c3fc8a263678a94f4f96189007b61e7018b))
* **maps:** fallback to free OpenStreetMap tiles when CARTO API key is absent ([2702099](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/27020999ea447ea6f4360141b34a46d8c0130ccc))
* refactor seo ([b434591](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/b4345917cd65af96b4599a7c0197b92d4029d82e))
* **search:** elevate instant search results and add Turkish accent normalization ([feacfa6](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/feacfa643aec77abd406030a95d5be05fba1117a))
* **seo:** complete SEO overhaul with Schema.org JSON-LD, sitemap, llms.txt and rich metadata ([df9b9dc](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/df9b9dcbb087f52cb42cafd1a61161de530a89b0))
* **ui:** rebuild home and map UI with IzBB vector illustrations, category graphics and premium card system ([885a7f1](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/885a7f1147cfdb8dece3c66b83f3e981f914f039))
* update LICENSE.md ([099e256](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/099e25681f9ef9b6ad546ca88e0301d221cd98c8))


### Bug Fixes

* **assets:** resolve static paths with Vite BASE_URL to prevent 404s ([49bf1ed](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/49bf1ed38c6cf921eaba18f7398e9245e716e286))
* **html:** replace JSX comment syntax with standard HTML comments in index.html ([13b1108](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/13b1108fd45dd5b9321f12ef7976c9844f0e9b18))


### Security Fixes

* prevent DOM XSS in map popups and exports, sanitize URLs, fix tabnabbing and update dependencies ([f2bfb32](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/f2bfb32aee0e594fe3a8da181f99b4fbee045cad))


### Documentation

* refresh README with premium vector badge logo and update favicon ([7e93946](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/7e939465d20c5b702a21ecbf038ddc62eda14054))
* update README.md ([61b2591](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/61b259141200e7eb46666c4e09892975d9e17937))
* update README.md ([e7cd5e3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/e7cd5e3c64237534a53f2457f5259a95e143f406))


### Code Refactoring

* change favicon.svg ([b9085b3](https://github.com/AtaCanYmc/izbb-acikveri-haritalari/commit/b9085b384873cb8cb70f625e3d9c454445a0d332))
